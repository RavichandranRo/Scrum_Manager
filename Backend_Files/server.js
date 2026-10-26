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

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

const { GoogleGenerativeAI } =
  require('@google/generative-ai');

const { open } = require('sqlite');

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
const dbFile = path.join(__dirname, "scrum_data.db");

console.log(dbFile);

let db;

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

  // Table for global system data (Scrum Master, Logs, Users)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS system_config (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  console.log("? SQLite Database initialized.");
}

setupDatabase();

// --- SYSTEM DATA ENDPOINTS ---

// GET: Fetch global system settings (SM, Audit Logs, Users)
app.get('/api/system-data', async (req, res) => {
  try {
    const row = await db.get('SELECT value FROM system_config WHERE key = "global_state"');
    if (row) {
      res.json(JSON.parse(row.value));
    } else {
      res.json({}); // Return empty if no data exists yet
    }
  } catch (err) {
    console.error("System Data Get Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// POST: Save global system settings (Fixed the 404 error)
app.post('/api/system-data', async (req, res) => {
  try {
    const data = JSON.stringify(req.body);
    await db.run(
      'INSERT OR REPLACE INTO system_config (key, value) VALUES ("global_state", ?)',
      [data]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("System Data Post Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// --- DAILY STATUS ENDPOINTS ---

app.get('/api/daily-status', async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM daily_status ORDER BY date DESC, updatedAt DESC');
    const formattedRows = rows.map(row => ({
      ...row,
      yesterdayWork: JSON.parse(row.yesterdayWork || '[]'),
      todayPlan: JSON.parse(row.todayPlan || '[]'),
      todayActuals: JSON.parse(row.todayActuals || '[]'),
      approved: row.approved === 1
    }));
    
    res.json(formattedRows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Database error" });
  }
});

// POST: Add or Update status
app.post('/api/daily-status', async (req, res) => {
  const { id, userId, userName, team, date, status, yesterdayWork, todayPlan, todayActuals, approved } = req.body;
  
  try {
    // We use INSERT OR REPLACE so it handles both new entries and updates seamlessly
    await db.run(`
      INSERT OR REPLACE INTO daily_status 
      (id, userId, userName, team, date, status, yesterdayWork, todayPlan, todayActuals, approved, updatedAt) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`, 
      [
        id, userId, userName, team, date, status || null, 
        JSON.stringify(yesterdayWork || []), 
        JSON.stringify(todayPlan || []), 
        JSON.stringify(todayActuals || []),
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
      },

      tls: {
        rejectUnauthorized: false
      }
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

        if (!ENABLE_GEMINI) {
          throw new Error("Gemini disabled");
        }

        console.log("Trying Gemini...");

        const genAI = new GoogleGenerativeAI(
          process.env.GEMINI_API_KEY
        );

        const model = genAI.getGenerativeModel({
          model: "gemini-2.0-flash"
        });

        const result =
          await model.generateContent(prompt);

        finalHtml =
          result.response.text()
            .replace(/```html/gi, '')
            .replace(/```/g, '')
            .trim();

        console.log("Gemini success.");

      } catch (geminiError) {

        console.log("Using Groq AI...");
        console.log(geminiError.message);

        try {

          const completion =
            await groq.chat.completions.create({

              model: GROQ_MODEL,

              messages: [
                {
                  role: "user",
                  content: prompt
                }
              ],

              temperature: 0.5,
              max_tokens: 3000
            });

          finalHtml =
            completion.choices[0].message.content
              .replace(/```html/gi, '')
              .replace(/```/g, '')
              .trim();

          console.log("Groq success.");

        } catch (groqError) {

          console.log("Groq failed.");
          console.log(groqError.message);

          finalHtml = html;
        }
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

    let aiText = "";

    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      // Enforce application/json mime type for reliable parsing from Gemini
      const model = genAI.getGenerativeModel({ 
        model: "gemini-2.0-flash",
        generationConfig: { responseMimeType: "application/json" }
      });
      const result = await model.generateContent(prompt);
      aiText = result.response.text();
    } catch (geminiError) {
      console.log("Gemini failed for carryover, falling back to Groq.", geminiError.message);
      const completion = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        response_format: { type: 'json_object' }, // Groq native JSON enforcement
        temperature: 0.1
      });
      aiText = completion.choices[0].message.content;
    }

    aiText = aiText.replace(/```json/gi, '').replace(/```/g, '').trim();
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
    
    let insights = "";

    try {
      if (!ENABLE_GEMINI) throw new Error("Gemini disabled");
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const result = await model.generateContent([systemPrompt, userPrompt]);
      insights = result.response.text();
    } catch (geminiError) {
      console.log("Gemini failed for insights, falling back to Groq.", geminiError.message);
      const completion = await groq.chat.completions.create({
        model: GROQ_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.5
      });
      insights = completion.choices[0].message.content;
    }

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

        let suggestions = "";
        try {
            if (!ENABLE_GEMINI) throw new Error("Gemini disabled");
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
            const result = await model.generateContent([systemPrompt, userPrompt]);
            suggestions = result.response.text();
        } catch (geminiError) {
            console.log("Gemini failed for blocker-help, falling back to Groq.", geminiError.message);
            const completion = await groq.chat.completions.create({
                model: GROQ_MODEL,
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
                temperature: 0.6,
            });
            suggestions = completion.choices[0].message.content;
        }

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

        let formattedText = "";
        try {
            if (!ENABLE_GEMINI) throw new Error("Gemini disabled");
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
            const result = await model.generateContent([systemPrompt, userPrompt]);
            formattedText = result.response.text();
        } catch (geminiError) {
            console.log("Gemini failed for teams post, falling back to Groq.", geminiError.message);
            const completion = await groq.chat.completions.create({
                model: GROQ_MODEL,
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
                temperature: 0.5,
            });
            formattedText = completion.choices[0].message.content;
        }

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

        let insights = "";
        try {
            if (!ENABLE_GEMINI) throw new Error("Gemini disabled");
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
            const result = await model.generateContent([systemPrompt, userPrompt]);
            insights = result.response.text();
        } catch (geminiError) {
            console.log("Gemini failed for monthly insights, falling back to Groq.", geminiError.message);
            const completion = await groq.chat.completions.create({
                model: GROQ_MODEL,
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
                temperature: 0.6,
            });
            insights = completion.choices[0].message.content;
        }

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

        let analysis = "";
        try {
            if (!ENABLE_GEMINI) throw new Error("Gemini disabled");
            const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
            const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
            const result = await model.generateContent([systemPrompt, userPrompt]);
            analysis = result.response.text();
        } catch (geminiError) {
            console.log("Gemini failed for log analysis, falling back to Groq.", geminiError.message);
            const completion = await groq.chat.completions.create({
                model: GROQ_MODEL,
                messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
                temperature: 0.3
            });
            analysis = completion.choices[0].message.content;
        }

        res.json({ analysis: analysis.trim() });
    } catch (error) {
        console.error('AI Log Analysis Error:', error);
        res.status(500).json({ error: 'Failed to analyze logs', details: error.message });
    }
});

app.listen(3001, () => console.log('? Backend running on http://localhost:3001'));

