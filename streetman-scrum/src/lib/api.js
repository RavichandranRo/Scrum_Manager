import { PROFILE_BACKEND_URL } from './constants';

export const fetchDailyStatus = async (backendUrl = PROFILE_BACKEND_URL) => {
  const res = await fetch(`${backendUrl}/api/daily-status`);
  if (!res.ok) throw new Error("Failed to fetch data");
  return await res.json();
};

export const fetchSystemData = async (backendUrl = PROFILE_BACKEND_URL) => {
  return await fetch(`${backendUrl}/api/system-data`);
};

// Sends only the keys that changed. A server with /api/health merges them into
// the stored state; the old server replaced the whole state, so callers must
// send the full payload to it (see useScrumSystemData).
export const saveSystemData = async (payload, backendUrl = PROFILE_BACKEND_URL) => {
  return await fetch(`${backendUrl}/api/system-data`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
};

// True when the backend merges partial system-data writes and has /api/audit-logs,
// false for the legacy server, null when the server could not be reached.
export const checkServerFeatures = async (backendUrl = PROFILE_BACKEND_URL) => {
  try {
    const res = await fetch(`${backendUrl}/api/health`);
    if (res.ok) return true;
    return res.status === 404 ? false : null;
  } catch {
    return null;
  }
};

export const appendAuditLogs = async (entries, backendUrl = PROFILE_BACKEND_URL) => {
  return await fetch(`${backendUrl}/api/audit-logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entries)
  });
};

export const saveDailyStatus = async (payload, backendUrl = PROFILE_BACKEND_URL) => {
  return await fetch(`${backendUrl}/api/daily-status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
};

export const postToTeamsWebhook = async (teamsWebhookUrl, text, title) => {
  // Attempt 1: Standard plain JSON with markdown text
  let response = await fetch(teamsWebhookUrl.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: text,
      title: title
    })
  });

  // Attempt 2: If standard payload returned 400 Bad Request, try Adaptive Card schema
  if (!response.ok && response.status === 400) {
    response = await fetch(teamsWebhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'message',
        attachments: [
          {
            contentType: 'application/vnd.microsoft.card.adaptive',
            content: {
              $schema: 'http://adaptivecards.io/schemas/adaptive-cards.json',
              type: 'AdaptiveCard',
              version: '1.4',
              body: [
                { type: 'TextBlock', text: title, weight: 'Bolder', size: 'Medium' },
                { type: 'TextBlock', text: text, wrap: true }
              ]
            }
          }
        ]
      })
    });
  }

  return response;
};
