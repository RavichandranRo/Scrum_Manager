import { JIRA_PATTERN, AVATAR_PALETTE } from './constants';

export const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try { return crypto.randomUUID(); } catch (e) { }
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9);
};

export const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  }).replace(/ /g, '-');
};

export const getTodayString = () => new Date().toISOString().split('T')[0];

export const getPreviousDateString = (dateStr) => {
  const date = new Date(dateStr);
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
};

export const checkTimeWindows = (targetDateStr) => {
  const now = new Date();
  const hours = now.getHours();

  return {
    isDayStartOpen: hours < 23, // Day start open until 11:00 PM
    isDayEndOpen: hours >= 17 && hours < 23 // Day end open from 5:00 PM to 11:00 PM
  };
};

export const parseDurationToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const value = String(timeStr).trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(value)) return Math.round(parseFloat(value) * 60);

  const hoursMatch = value.match(/(\d+(\.\d+)?)\s*h/);
  const minsMatch = value.match(/(\d+(\.\d+)?)\s*m/);
  let totalMinutes = 0;
  if (hoursMatch) totalMinutes += parseFloat(hoursMatch[1]) * 60;
  if (minsMatch) totalMinutes += parseFloat(minsMatch[1]);
  return Math.round(totalMinutes);
};

export const toExcelColumn = (index) => {
  let column = '';
  while (index > 0) {
    const remainder = (index - 1) % 26;
    column = String.fromCharCode(65 + remainder) + column;
    index = Math.floor((index - 1) / 26);
  }
  return column;
};

export const durationToHours = (timeStr) => parseDurationToMinutes(timeStr) / 60;

export const formatMinutesToDuration = (minutes) => {
  if (minutes === 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

export const parseTaskListFromText = (text) => {
  const rawLines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (rawLines.length <= 1) return rawLines;
  const items = rawLines.reduce((acc, line) => {
    const cleaned = line.replace(/^([\u2022\-\*\d+\.]+)\s*/, '').trim();
    if (cleaned) acc.push(cleaned);
    return acc;
  }, []);
  return items.length > 0 ? items : rawLines;
};

export const extractJiraId = (text) => {
  if (!text) return '';
  const match = text.match(JIRA_PATTERN);
  return match ? match[0] : '';
};

export const getISTString = (dateValue = new Date()) => {
  return new Date(dateValue).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
};

export const getWeekStartDate = (dateStr) => {
  const date = new Date(dateStr);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  return date.toISOString().split('T')[0];
};

// Copies plain text. navigator.clipboard only exists on secure pages (HTTPS or
// localhost). On a plain-http address, or a page with an untrusted certificate,
// it can be undefined or refuse, so fall back to a hidden textarea + execCommand('copy').
// Resolves true if the text was copied.
export const copyText = async (text) => {
  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or document not focused: try the fallback.
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  const previousFocus = document.activeElement;
  textarea.select();
  textarea.setSelectionRange(0, text.length);
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  previousFocus?.focus?.();
  return copied;
};

// Escapes user-entered text before it goes into HTML. The email preview is
// rendered with dangerouslySetInnerHTML, so an unescaped task like
// "<img src=x onerror=...>" would run script in the Scrum Master's browser.
export const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export const buildOutlookEmailHtml = (selectedDate, currentSM, dailyData) => {
  const generatedOn = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  }) + ' IST';

  let htmlTable = `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 900px; margin: 0 auto; font-family: Segoe UI, Arial, sans-serif; color: #333333; border-collapse: collapse;">
      <!-- Header -->
      <tr>
        <td bgcolor="#115e59" class="email-header" style="background:#115e59; background-color:#115e59; padding:28px 24px 24px 24px; text-align:center; mso-line-height-rule:exactly;">
          <h1 style="margin:0; color:#ffffff !important; font-size:26px; font-weight:700; letter-spacing:0.3px; font-family:Segoe UI,Arial,sans-serif;"><font color="#ffffff">
            🚀 StreetMan Daily Scrum Report
          </font></h1>
          <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:14px auto 0 auto;">
            <tr>
              <td bgcolor="#0b4a45" class="email-header" style="background:#0b4a45; background-color:#0b4a45; border:1px solid #1a746b; border-radius:20px; padding:6px 16px;">
                <span style="color:#cbd5e1 !important; font-size:13px; font-family:Segoe UI,Arial,sans-serif;"><font color="#cbd5e1">${formatDate(selectedDate)}&nbsp;&nbsp;•&nbsp;&nbsp;SM: ${escapeHtml(currentSM?.name || 'N/A')}</font></span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <!-- Accent bar -->
      <tr>
        <td bgcolor="#0d9488" style="background-color:#0d9488; height:4px; line-height:4px; font-size:0;">&nbsp;</td>
      </tr>

      <!-- Body -->
      <tr>
        <td bgcolor="#ffffff" style="background-color: #ffffff; padding: 20px 24px;">
          <p style="margin: 0 0 16px 0; color: #334155; font-size: 15px;">Hi Team,</p>
          <p style="margin: 0 0 20px 0; color: #334155; font-size: 15px;">Please find the scrum status summary below.</p>

          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden;">
            <thead>
              <tr>
                <th bgcolor="#115e59" style="background-color:#115e59; color:#ffffff !important; padding:12px; text-align:left; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; border:1px solid #115e59; font-family:Segoe UI,Arial,sans-serif;">Team Member</th>
                <th bgcolor="#115e59" style="background-color:#115e59; color:#ffffff !important; padding:12px; text-align:left; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; border:1px solid #115e59; font-family:Segoe UI,Arial,sans-serif;">Yesterday's Work</th>
                <th bgcolor="#115e59" style="background-color:#115e59; color:#ffffff !important; padding:12px; text-align:left; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; border:1px solid #115e59; font-family:Segoe UI,Arial,sans-serif;">Today's Plan</th>
              </tr>
            </thead>
            <tbody>`;

  dailyData.forEach((row, idx) => {
    const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
    const borderColor = '1px solid #e2e8f0';

    if (row.status === 'LEAVE') {
      htmlTable += `<tr>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; font-weight: 600; color: #115e59;">${escapeHtml(row.userName)}</td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; text-align: center;" colspan="2">
          <span style="display:inline-block; background-color:#fef3c7; color:#92400e !important; font-weight:600; font-size:12px; padding:5px 14px; border-radius:12px; border:1px solid #fde68a;">🏖️ ON LEAVE</span>
        </td>
      </tr>`;
    } else if (
      (!row.yesterdayWork || row.yesterdayWork.length === 0) &&
      (!row.todayPlan || row.todayPlan.length === 0)
    ) {
      htmlTable += `<tr>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; font-weight: 600; color: #115e59;">${escapeHtml(row.userName)}</td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; text-align: center;" colspan="2">
          <span style="display:inline-block; background-color:#fee2e2; color:#991b1b !important; font-weight:600; font-size:12px; padding:5px 14px; border-radius:12px; border:1px solid #fecaca;">⚠️ NOT FILLED</span>
        </td>
      </tr>`;
    } else {
      const yesterday = row.yesterdayWork.length > 0
        ? row.yesterdayWork.map(t => `<li style="margin: 4px 0; color: #333333; font-size: 13px;">${escapeHtml(t.task)}</li>`).join('')
        : '<li style="margin: 4px 0; color: #999999; font-size: 13px; font-style: italic;">No tasks tracked</li>';
      const today = row.todayPlan.length > 0
        ? row.todayPlan.map(t => `<li style="margin: 4px 0; color: #333333; font-size: 13px;">${escapeHtml(t.task)}</li>`).join('')
        : '<li style="margin: 4px 0; color: #999999; font-size: 13px; font-style: italic;">No tasks planned</li>';

      htmlTable += `<tr>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; border-left: 3px solid #0d9488; font-weight: 600; color: #115e59; vertical-align: top;">${escapeHtml(row.userName)}</td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; vertical-align: top;"><ul style="margin: 0; padding-left: 16px;">${yesterday}</ul></td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; vertical-align: top;"><ul style="margin: 0; padding-left: 16px;">${today}</ul></td>
      </tr>`;
    }
  });

  htmlTable += `</tbody>
              </table>

              <p style="margin: 20px 0 8px 0; color: #334155; font-size: 15px;">Thanks,</p>
              <p style="margin: 0; color: #334155; font-size: 15px; font-weight: 600;">${escapeHtml(currentSM?.name || 'StreetMan Scrum Automation')}</p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td bgcolor="#115e59" class="email-footer" style="background:#115e59; background-color: #115e59; padding: 20px 24px; text-align: center; mso-line-height-rule:exactly;">
              <p style="margin: 0 0 4px 0; font-size: 13px; font-weight: 700; color: #ffffff !important; font-family:Segoe UI,Arial,sans-serif;"><font color="#ffffff">StreetMan Scrum Automation 🤖</font></p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8 !important; font-family:Segoe UI,Arial,sans-serif;"><font color="#94a3b8">Generated on ${generatedOn} &nbsp;•&nbsp; This is an automated message</font></p>
            </td>
          </tr>
        </table>`;

  return htmlTable;
};

export const getDraftKey = (userId, date) => `scrum_draft_${userId}_${date}`;

export const getAvatarColor = (name = '') => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
};

export const getInitials = (name = '') => name.trim().split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();

export const fireConfetti = () => {
  const colors = ['#0d9488', '#22d3ee', '#f59e0b', '#ec4899', '#8b5cf6', '#34d399'];
  const count = 40;
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10001;overflow:hidden;';
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    const size = 6 + Math.random() * 6;
    const startX = 50 + (Math.random() * 40 - 20);
    const drift = (Math.random() * 200 - 100);
    const duration = 1.4 + Math.random() * 1;
    const delay = Math.random() * 0.2;
    const rotation = Math.random() * 720 - 360;
    piece.style.cssText = `
      position:absolute; top:-5%; left:${startX}%;
      width:${size}px; height:${size}px;
      background:${colors[i % colors.length]};
      border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      opacity:0.95;
      transform: translateY(0) rotate(0deg);
      animation: confettiFall ${duration}s cubic-bezier(0.35,0.6,0.6,1) ${delay}s forwards;
      --drift: ${drift}px; --rot: ${rotation}deg;
    `;
    container.appendChild(piece);
  }

  if (!document.getElementById('confetti-keyframes')) {
    const style = document.createElement('style');
    style.id = 'confetti-keyframes';
    style.textContent = `
      @keyframes confettiFall {
        to { transform: translateY(105vh) translateX(var(--drift)) rotate(var(--rot)); opacity: 0.3; }
      }
    `;
    document.head.appendChild(style);
  }

  setTimeout(() => container.remove(), 2800);
};
