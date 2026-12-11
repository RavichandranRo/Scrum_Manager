require('dotenv').config();
const fetch = require("node-fetch");

global.fetch = fetch;
global.Headers = fetch.Headers;
global.Request = fetch.Request;
global.Response = fetch.Response;
const FormData = require("form-data");

global.FormData = FormData;

const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const nodemailer = require('nodemailer');

const { OpenAI } = require("openai");
const ENABLE_GEMINI = false; // Keep Gemini disabled as per original config

const GROQ_MODEL =
  "llama-3.1-8b-instant"; // Using a fast and capable model from Groq

// Created on first use: the OpenAI client throws when the key is missing,
// which would otherwise stop the whole server (and every non-AI endpoint) from starting.
let groqClient;
const groq = {
  chat: {
    completions: {
      create: (params) => {
        if (!process.env.GROQ_API_KEY) throw new Error('GROQ_API_KEY is not set');
        groqClient ??= new OpenAI({
          apiKey: process.env.GROQ_API_KEY,
          baseURL: "https://api.groq.com/openai/v1"
        });
        return groqClient.chat.completions.create(params);
      }
    }
  }
};

const { GoogleGenerativeAI } =
  require('@google/generative-ai');

const { open } = require('sqlite');

// Shared AI call: Gemini first when enabled, Groq otherwise or on failure.
// `json` asks both providers for a JSON object response.
async function generateText({ system, user, temperature = 0.5, maxTokens, json = false, label = 'AI' }) {
  if (ENABLE_GEMINI && process.env.GEMINI_API_KEY) {
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({
        model: "gemini-2.0-flash",
        ...(json ? { generationConfig: { responseMimeType: "application/json" } } : {})
      });
      const result = await model.generateContent(system ? [system, user] : user);
      return result.response.text();
    } catch (geminiError) {
      console.log(`Gemini failed for ${label}, falling back to Groq.`, geminiError.message);
    }
  }
  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: user }
    ],
    temperature,
    ...(maxTokens ? { max_tokens: maxTokens } : {}),
    ...(json ? { response_format: { type: 'json_object' } } : {})
  });
  return completion.choices[0].message.content;
}

const stripCodeFences = (text) => text.replace(/```(html|json)?/gi, '').trim();

const app = express();
app.use(cors()); // Allows your React app to talk to this server
app.use(express.json({
  limit: '50mb'
}));

app.use(express.urlencoded({
  limit: '50mb',
  extended: true
}));

const path = require('path');
const dbFile = process.env.DB_FILE || path.join(__dirname, "scrum_data.db");
const PORT = Number(process.env.PORT) || 3001;

// Keys the old frontend used to nest a second full copy of system data under.
// Stripped on read and write so the stored state holds one copy only.
const LEGACY_NESTED_KEYS = ['scrum_system_data_backup', 'scrum_newhire_system_data_backup', 'streetman_system_data'];
const MAX_AUDIT_LOGS = Number(process.env.MAX_AUDIT_LOGS) || 5000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

console.log(dbFile);

let db;

// All writes to system_config go through this queue, so two requests that each
// read-modify-write the global state cannot interleave and drop each other's change.
let systemWriteQueue = Promise.resolve();
const withSystemLock = (fn) => {
  const run = systemWriteQueue.then(fn, fn);
  systemWriteQueue = run.catch(() => {});
  return run;
};

const stripLegacyKeys = (state) => {
  if (!state || typeof state !== 'object' || Array.isArray(state)) return {};
  const nested = LEGACY_NESTED_KEYS.map(k => state[k]).find(v => v && typeof v === 'object');
  const merged = nested ? { ...nested, ...state } : { ...state };
  LEGACY_NESTED_KEYS.forEach(k => delete merged[k]);
  return merged;
};

const readSystemState = async () => {
  const row = await db.get("SELECT value FROM system_config WHERE key = 'global_state'");
  if (!row) return {};
  try {
    return stripLegacyKeys(JSON.parse(row.value));
  } catch {
    return {};
  }
};

const writeSystemState = (state) => db.run(
  "INSERT OR REPLACE INTO system_config (key, value) VALUES ('global_state', ?)",
  [JSON.stringify(state)]
);

// --- INITIALIZE SQLITE DATABASE ---
async function setupDatabase() {
  db = await open({
    filename: dbFile,
    driver: sqlite3.Database
  });

  // Table for daily status reports
  await db.exec(`
    CREATE TABLE IF NOT EXISTS daily_status (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      userName TEXT NOT NULL,
      team TEXT,
      date TEXT NOT NULL,
      status TEXT,
      yesterdayWork TEXT DEFAULT '[]',
      todayPlan TEXT DEFAULT '[]',
      todayActuals TEXT DEFAULT '[]',
      approved INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migration: nextDayPlan was sent by the client but had no column, so it was dropped.
  const columns = await db.all("PRAGMA table_info(daily_status)");
  if (!columns.some(c => c.name === 'nextDayPlan')) {
    await db.exec("ALTER TABLE daily_status ADD COLUMN nextDayPlan TEXT");
  }

  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_daily_status_date ON daily_status(date);
    CREATE INDEX IF NOT EXISTS idx_daily_status_user_date ON daily_status(userId, date);
  `);

  // Table for global system data (Scrum Master, Logs, Users)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS system_config (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  console.log("? SQLite Database initialized.");
}

// --- HEALTH ---

app.get('/api/health', async (req, res) => {
  try {
    await db.get('SELECT 1');
    res.json({ ok: true, time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

// --- SYSTEM DATA ENDPOINTS ---

// GET: Fetch global system settings (SM, Audit Logs, Users)
app.get('/api/system-data', async (req, res) => {
  try {
    res.json(await readSystemState());
  } catch (err) {
    console.error("System Data Get Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST: Merge the given top-level keys into the global settings. Keys the body
// leaves out are kept, so a client that only changed `teams` cannot overwrite
// `users` or `auditLogs` with its own stale copy.
app.post('/api/system-data', async (req, res) => {
  const patch = stripLegacyKeys(req.body);
  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ error: 'Body must be a non-empty object' });
  }
  try {
    await withSystemLock(async () => {
      const current = await readSystemState();
      await writeSystemState({ ...current, ...patch });
    });
    res.json({ success: true });
  } catch (err) {
    console.error("System Data Post Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST: Append audit entries without replacing the log. Newest first, capped.
app.post('/api/audit-logs', async (req, res) => {
  const entries = (Array.isArray(req.body) ? req.body : [req.body])
    .filter(e => e && typeof e === 'object' && e.id && e.action);
  if (entries.length === 0) {
    return res.status(400).json({ error: 'Expected an audit entry with id and action' });
  }
  try {
    const auditLogs = await withSystemLock(async () => {
      const current = await readSystemState();
      const existing = Array.isArray(current.auditLogs) ? current.auditLogs : [];
      const seen = new Set(existing.map(e => e.id));
      const fresh = entries.filter(e => !seen.has(e.id));
      const next = [...fresh, ...existing].slice(0, MAX_AUDIT_LOGS);
      await writeSystemState({ ...current, auditLogs: next });
      return next;
    });
    res.json({ success: true, count: auditLogs.length });
  } catch (err) {
    console.error("Audit Log Post Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// --- DAILY STATUS ENDPOINTS ---

const parseJsonArray = (value) => {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// GET: all statuses, newest first. Optional ?from=YYYY-MM-DD&to=YYYY-MM-DD.
app.get('/api/daily-status', async (req, res) => {
  const { from, to } = req.query;
  if ((from && !DATE_RE.test(from)) || (to && !DATE_RE.test(to))) {
    return res.status(400).json({ error: 'from/to must be YYYY-MM-DD' });
  }
  try {
    const where = [];
    const params = [];
    if (from) { where.push('date >= ?'); params.push(from); }
    if (to) { where.push('date <= ?'); params.push(to); }
    const rows = await db.all(
      `SELECT * FROM daily_status ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY date DESC, updatedAt DESC, id`,
      params
    );
    const formattedRows = rows.map(row => {
      const formatted = {
        ...row,
        yesterdayWork: parseJsonArray(row.yesterdayWork),
        todayPlan: parseJsonArray(row.todayPlan),
        todayActuals: parseJsonArray(row.todayActuals),
        approved: row.approved === 1
      };
      if (row.nextDayPlan == null) delete formatted.nextDayPlan;
      else formatted.nextDayPlan = parseJsonArray(row.nextDayPlan);
      return formatted;
    });

    res.json(formattedRows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

const validateStatus = (body) => {
  if (!body || typeof body !== 'object') return 'Body must be an object';
  for (const field of ['id', 'userId', 'userName', 'date']) {
    if (body[field] == null || String(body[field]).trim() === '') return `${field} is required`;
  }
  if (!DATE_RE.test(body.date)) return 'date must be YYYY-MM-DD';
  for (const field of ['yesterdayWork', 'todayPlan', 'todayActuals', 'nextDayPlan']) {
    if (body[field] != null && !Array.isArray(body[field])) return `${field} must be an array`;
  }
  return null;
};

// POST: Add or update a status. An update keeps the row's original createdAt.
app.post('/api/daily-status', async (req, res) => {
  const validationError = validateStatus(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  const { id, userId, userName, team, date, status, yesterdayWork, todayPlan, todayActuals, nextDayPlan, approved } = req.body;

  try {
    await db.run(`
      INSERT INTO daily_status
      (id, userId, userName, team, date, status, yesterdayWork, todayPlan, todayActuals, nextDayPlan, approved, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        userId = excluded.userId,
        userName = excluded.userName,
        team = excluded.team,
        date = excluded.date,
        status = excluded.status,
        yesterdayWork = excluded.yesterdayWork,
        todayPlan = excluded.todayPlan,
        todayActuals = excluded.todayActuals,
        nextDayPlan = excluded.nextDayPlan,
        approved = excluded.approved,
        updatedAt = CURRENT_TIMESTAMP`,
      [
        String(id), String(userId), userName, team || null, date, status || null,
        JSON.stringify(yesterdayWork || []),
        JSON.stringify(todayPlan || []),
        JSON.stringify(todayActuals || []),
        Array.isArray(nextDayPlan) ? JSON.stringify(nextDayPlan) : null,
        approved ? 1 : 0
      ]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

app.post('/api/send-email', async (req, res) => {
  try {

    const {
      to,
      subject,
      html,
      useAI,
      rawData,
      scrumMaster,
      userEmail,
      appPassword
    } = req.body;

    // Optimize payload for AI
    const optimizedData =
      (rawData || []).map(item => ({
        userName: item.userName,
        yesterdayWork: (item.yesterdayWork || []).slice(0, 3),
        todayPlan: (item.todayPlan || []).slice(0, 3),
        blockers: item.status || "None"
      }));

    const transporter = nodemailer.createTransport({
      host: 'smtp.office365.com',
      port: 587,
      secure: false,

      auth: {
        user: userEmail,
        pass: appPassword
      }
      // TLS certificates are verified (the default). Turning that off would let
      // anyone on the network path read the mailbox password during STARTTLS.
    });

    let finalHtml = html;

    if (useAI && rawData) {

      console.log("AI enhancement requested.");

      const prompt = `
You are a world-class HTML email designer.

Generate a BEAUTIFUL professional Scrum status email.

STRICT REQUIREMENTS:

- Output ONLY HTML
- NO markdown
- Outlook compatible
- Responsive design
- Use INLINE CSS ONLY
- Modern colorful corporate theme
- Blue gradient header
- White cards
- Soft gray background
- Fluent UI style
- Rounded corners
- Elegant shadows
- Professional typography
- Alternate row colors
- Highlight blockers in RED
- Highlight completed tasks in GREEN
- REMOVE Team column completely

TOP GREETING:
"Good Evening Team,"

BOTTOM FOOTER:
"Thanks & Regards,
Scrum Automation System"

SCRUM MASTER:
${scrumMaster}

TABLE COLUMNS:
- Employee Name
- Yesterday Work
- Today's Plan
- Blockers

JSON DATA:
${JSON.stringify(optimizedData, null, 2)}
`;

      try {
        finalHtml = stripCodeFences(
          await generateText({ user: prompt, temperature: 0.5, maxTokens: 3000, label: 'email' })
        );
      } catch (aiError) {
        console.log("AI email formatting failed, sending the original HTML.", aiError.message);
        finalHtml = html;
      }
    }

    console.log(`Sending email to: ${to}`);

    await transporter.sendMail({

      from:
        `"ScrumMan Automation" <${userEmail}>`,

      to,
      subject,
      html: finalHtml
    });

    res.status(200).send("Email sent successfully");

  } catch (error) {

    console.error(
      "Error in /api/send-email:",
      error
    );

    res.status(500).send(
      `Failed to send email: ${error.message}`
    );
  }
});
  // --- AI ENDPOINTS (Carryover & Insights) ---

app.post('/api/ai/carryover', async (req, res) => {
  try {
    const { yesterdayActuals = [], todayPlan = [] } = req.body;

    const prompt = `
You are an AI Scrum Assistant. Your job is to analyze the user's tasks from the previous day and identify which tasks need to be carried over to today.
A task should be carried over if its status is "In Progress", "Blocked", or if it was in the plan but not completed.
You MUST output ONLY valid JSON in this exact format: { "tasks": [ {"task": "Task description", "project": "Project Name"} ] }

Yesterday's Actuals:
${JSON.stringify(yesterdayActuals, null, 2)}

Previous Plan (Tasks that were planned):
${JSON.stringify(todayPlan, null, 2)}

Extract the incomplete tasks. Return only JSON.`;

    const aiText = stripCodeFences(
      await generateText({ user: prompt, temperature: 0.1, json: true, label: 'carryover' })
    );
    const parsedData = JSON.parse(aiText);
    
    res.json(parsedData);
  } catch (error) {
    console.error('AI Carryover Error:', error);
    res.status(500).json({ error: 'Failed to process AI carryover', details: error.message });
  }
});

app.post('/api/ai/insights', async (req, res) => {
  try {
    const { weekData = [], summary = {} } = req.body;
    
    const systemPrompt = `You are an expert AI Scrum Master. Analyze the provided weekly scrum data and summary metrics.
Generate a concise, professional, and actionable insight report for the team.
Focus on:
1. Overall velocity and completion rates based on the average planned vs actual hours.
2. Bottlenecks or recurring blockers (look at the top blockers).
3. Provide 2-3 actionable recommendations for the next sprint.

Format the output cleanly using Markdown. Be encouraging but highly analytical. Do not output JSON.`;

    const userPrompt = `
Weekly Summary Metrics:
${JSON.stringify(summary, null, 2)}

Raw Weekly Data:
${JSON.stringify(weekData, null, 2)}

Please provide your insights.`;
    
    const insights = await generateText({ system: systemPrompt, user: userPrompt, temperature: 0.5, label: 'insights' });

    res.json({ insights: insights.trim() });
  } catch (error) {
    console.error('AI Insights Error:', error);
    res.status(500).json({ error: 'Failed to generate AI insights', details: error.message });
  }
});

app.post('/api/ai/blocker-help', async (req, res) => {
    try {
        const { task, blockerReason, project } = req.body;

        const systemPrompt = `You are a senior software engineer and an expert AI assistant. Your goal is to help a developer who is blocked on a task.
Analyze the task description, the project context, and the blocker reason.
Provide a concise, actionable list of 3-5 concrete suggestions to resolve the blocker.
The suggestions can include:
- Specific debugging commands to run.
- Code snippets to try.
- Links to relevant documentation (if applicable).
- People or teams to contact.
- Alternative approaches to consider.

You MUST format your response as a clean HTML unordered list (<ul> and <li> tags). Do not include any other text, markdown, or code fences.`;

        const userPrompt = `
Task: "${task}"
Project: "${project || 'General'}"
Blocker: "${blockerReason}"

Provide your suggestions as an HTML list.`;

        const suggestions = await generateText({ system: systemPrompt, user: userPrompt, temperature: 0.6, label: 'blocker-help' });

        res.json({ suggestions: suggestions.trim() });
    } catch (error) {
        console.error('AI Blocker Help Error:', error);
        res.status(500).json({ error: 'Failed to get AI suggestions', details: error.message });
    }
});

app.post('/api/ai/format-teams-post', async (req, res) => {
    try {
        const { data, type } = req.body;

        const systemPrompt = `You are a helpful assistant that formats scrum updates for Microsoft Teams.
You MUST use Teams-compatible markdown.
- Use **bold** for names.
- Use lists for tasks.
- Start with a friendly, professional greeting.
- Keep it concise and easy to read.`;

        const userPrompt = `Please take the following raw scrum data for ${type === 'start' ? "today's plan" : "today's summary"} and format it into a message for a Teams channel.

Data:
${JSON.stringify(data, null, 2)}`;

        const formattedText = await generateText({ system: systemPrompt, user: userPrompt, temperature: 0.5, label: 'teams post' });

        res.json({ formattedText: formattedText.trim() });
    } catch (error) {
        console.error('AI Teams Post Error:', error);
        res.status(500).json({ error: 'Failed to format Teams post', details: error.message });
    }
});

app.post('/api/ai/monthly-insights', async (req, res) => {
    try {
        const { month, summary, hoursByMember, hoursByProject } = req.body;

        const systemPrompt = `You are an expert AI Scrum Master providing a monthly performance review.
Analyze the provided monthly scrum report data. Generate a concise, professional, and actionable insight report for team leadership.
Focus on:
1. Overall team productivity and consistency (working days vs. leave).
2. Identify top performers and members who might be struggling based on total hours.
3. Analyze project allocation. Is one project consuming all the time?
4. Provide 2-3 actionable recommendations for the next month.
Format the output cleanly using Markdown.`;

        const userPrompt = `Data for month ${month}:
Summary: ${JSON.stringify(summary, null, 2)}
Hours by Team Member: ${JSON.stringify(hoursByMember, null, 2)}
Hours by Project: ${JSON.stringify(hoursByProject, null, 2)}

Please provide your monthly analysis.`;

        const insights = await generateText({ system: systemPrompt, user: userPrompt, temperature: 0.6, label: 'monthly insights' });

        res.json({ insights: insights.trim() });
    } catch (error) {
        console.error('AI Monthly Insights Error:', error);
        res.status(500).json({ error: 'Failed to generate monthly insights', details: error.message });
    }
});

app.post('/api/ai/analyze-logs', async (req, res) => {
    try {
        const { logs } = req.body;
        const systemPrompt = `You are a security and productivity analyst. Analyze these audit logs. Summarize key activities and identify anomalies like multiple failed logins, unusual activity times, or rapid changes by admins. Be concise and use markdown.`;
        const userPrompt = `Logs: ${JSON.stringify(logs, null, 2)}`;

        const analysis = await generateText({ system: systemPrompt, user: userPrompt, temperature: 0.3, label: 'log analysis' });

        res.json({ analysis: analysis.trim() });
    } catch (error) {
        console.error('AI Log Analysis Error:', error);
        res.status(500).json({ error: 'Failed to analyze logs', details: error.message });
    }
});

// Start listening only once the database is ready, so early requests never hit
// an undefined `db`. Exported for tests, which start their own instance.
const start = async (port = PORT) => {
  await setupDatabase();
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`? Backend running on http://localhost:${server.address().port}`);
      resolve(server);
    });
  });
};

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start backend:', err);
    process.exit(1);
  });
}

module.exports = { app, start, stripLegacyKeys };

