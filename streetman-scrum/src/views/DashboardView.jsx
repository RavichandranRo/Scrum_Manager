import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Mail,
  MessageSquare,
  Bell,
  Users,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Download,
  Search,
  Clock,
  RefreshCw,
  Copy,
  Send,
  ExternalLink,
  Timer
} from 'lucide-react';
import { Modal } from '../components/ui';
import { getTheme } from '../theme/themes';
import { inputBase, APP_URL } from '../lib/constants';
import {
  getTodayString,
  formatDate,
  generateId,
  durationToHours,
  buildOutlookEmailHtml,
  copyText,
} from '../lib/utils';
import { saveDailyStatus, postToTeamsWebhook } from '../lib/api';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { Sparkline } from '../components/Sparkline';
import { CircularProgress } from '../components/CircularProgress';
import { GlassStatCard } from '../components/GlassStatCard';
import TaskTextWithJira from '../components/TaskTextWithJira';
import StandupMode from '../components/StandupMode';

// Read a remembered filter value, falling back when storage is unavailable.
const readStored = (key, fallback) => {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
};

export default function DashboardView({
  data,
  loggedInUser,
  assignedSM,
  users,
  canManage,
  theme = getTheme('midnight'),
  setStatusData,
  recordAudit,
  showConfirm,
  showNotification,
  teamsReminderConfig,
  setTeamsReminderConfig,
  reminderTriggers,
  markReminderTriggered
}) {
  const isManagerView = canManage;
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [dashboardSearch, setDashboardSearch] = useState('');
  // Team and status filters are remembered per device.
  const [dashboardTeamFilter, setDashboardTeamFilter] = useState(() => readStored('scrum_dash_team', 'ALL'));
  const [dashboardStatusFilter, setDashboardStatusFilter] = useState(() => readStored('scrum_dash_status', 'ALL')); // 'ALL' | 'PENDING' | 'SUBMITTED' | 'LEAVE'
  useEffect(() => {
    try {
      localStorage.setItem('scrum_dash_team', dashboardTeamFilter);
      localStorage.setItem('scrum_dash_status', dashboardStatusFilter);
    } catch { /* storage unavailable */ }
  }, [dashboardTeamFilter, dashboardStatusFilter]);
  const [generatedContent, setGeneratedContent] = useState(null);
  const [standupOpen, setStandupOpen] = useState(false);

  const shiftDashboardDate = (deltaDays) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + deltaDays);
    setSelectedDate(d.toISOString().split('T')[0]);
  };
  const [teamsWebhookUrl, setTeamsWebhookUrl] = useState(() => {
    try {
      return localStorage.getItem('scrum_teams_webhook_url') || 'https://default414ad49ffdc94181bd7eba81a9cdb7.7f.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/3af37b0ffc76482586cb2c84319d8242/triggers/manual/paths/invoke?api-version=1';
    } catch {
      return 'https://default414ad49ffdc94181bd7eba81a9cdb7.7f.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/3af37b0ffc76482586cb2c84319d8242/triggers/manual/paths/invoke?api-version=1';
    }
  });
  const [isPostingTeams, setIsPostingTeams] = useState(false);

  const updateTeamsWebhookUrl = (url) => {
    setTeamsWebhookUrl(url);
    try {
      localStorage.setItem('scrum_teams_webhook_url', url);
    } catch {
      // storage quota or unavailable
    }
  };
  const [emailConfig, setEmailConfig] = useState({
    address: 'admin@company.com',
    to: 'smscrum@dhyan.com'
  });

  const dailyData = useMemo(() => {
    return data
      .filter(d => d.date === selectedDate)
      .sort((a, b) => (a.userName || '').localeCompare(b.userName || ''));
  }, [data, selectedDate]);

  const missingUsers = useMemo(() => {
    const submittedIds = dailyData.map(d => d.userId);
    return users.filter(u => {
      const submission = dailyData.find(d => d.userId === u.id);
      const isLeave = submission?.status === 'LEAVE';
      return !submittedIds.includes(u.id) && !isLeave && u.role !== 'ADMIN';
    });
  }, [dailyData]);

  // Statuses that can still be approved for the selected date.
  const pendingApprovalCount = useMemo(
    () => dailyData.filter(d => d.status !== 'LEAVE' && !d.approved && users.some(u => u.id === d.userId)).length,
    [dailyData, users]
  );

  // Saves one record's approval flag and records it in the audit log.
  const setApproval = async (record, approved) => {
    const updatedRecord = { ...record, approved, updatedAt: new Date().toISOString() };
    const res = await saveDailyStatus(updatedRecord);
    if (!res.ok) throw new Error('Server error');
    setStatusData(prev => prev.map(r => r.id === record.id ? updatedRecord : r));
    recordAudit({
      userName: loggedInUser.name,
      action: approved ? 'Approved Status' : 'Unapproved Status',
      targetDate: updatedRecord.date,
      details: `${updatedRecord.userName} status ${approved ? 'approved' : 'unapproved'} by ${loggedInUser.name}`
    });
    return updatedRecord;
  };

  // Row that just changed, briefly highlighted.
  const [flashRowId, setFlashRowId] = useState(null);

  // One click approves/unapproves; the toast offers Undo instead of a confirm dialog.
  const toggleApproval = async (docId, currentStatus, { silent = false } = {}) => {
    const record = data.find(r => r.id === docId);
    if (!record) return;
    try {
      await setApproval(record, !currentStatus);
      setFlashRowId(docId);
      if (!silent) {
        showNotification('success', `${record.userName} ${currentStatus ? 'unapproved' : 'approved'}.`, {
          action: { label: 'Undo', onClick: () => toggleApproval(docId, !currentStatus, { silent: true }) },
        });
      }
    } catch {
      showNotification('error', 'Failed to update approval status.');
    }
  };

  const approveAll = async () => {
    const toApprove = dailyData.filter(d => d.status !== 'LEAVE' && !d.approved && users.some(u => u.id === d.userId));
    if (toApprove.length === 0) return;
    const results = await Promise.allSettled(toApprove.map(r => setApproval(r, true)));
    const approved = toApprove.filter((_, i) => results[i].status === 'fulfilled');
    const failed = toApprove.length - approved.length;
    if (approved.length === 0) {
      showNotification('error', 'Could not approve statuses. Check the server connection.');
      return;
    }
    showNotification(
      failed ? 'warning' : 'success',
      `Approved ${approved.length} status${approved.length === 1 ? '' : 'es'}${failed ? ` (${failed} failed)` : ''}.`,
      { action: { label: 'Undo', onClick: () => Promise.allSettled(approved.map(r => setApproval({ ...r, approved: true }, false))) } }
    );
  };

  const markAsLeave = async (user) => {
    const confirmed = await showConfirm(`Mark ${user.name} as ON LEAVE for ${formatDate(selectedDate)}?`, 'Mark On Leave');
    if (!confirmed) return;

    const payload = {
      id: generateId(),
      userId: user.id,
      userName: user.name,
      team: user.team,
      date: selectedDate,
      status: 'LEAVE',
      yesterdayWork: [],
      todayPlan: [],
      todayActuals: [],
      approved: true,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    try {
      const res = await saveDailyStatus(payload);
      if (!res.ok) throw new Error("Server error");

      setStatusData(prev => [payload, ...prev]);
      recordAudit({
        userName: loggedInUser.name, // Record who marked the leave
        action: 'Marked as Leave',
        targetDate: payload.date,
        details: `${loggedInUser.name} marked ${user.name} as on leave.`
      });
    } catch (err) {
      showNotification('error', "Failed to mark as leave.");
    }
  };

  const copyToClipboard = async (text, successMessage = 'Copied!') => {
    if (await copyText(text)) {
      showNotification('success', successMessage);
    } else {
      showNotification('error', 'Could not copy to the clipboard. Please copy the text manually.');
    }
  };

  const copyHtmlToClipboard = async (elementId) => {
  const node = document.getElementById(elementId);
  if (!node) {
    showNotification('error', 'Content not found');
    return;
  }

  try {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="color-scheme" content="light only">
        <meta name="supported-color-schemes" content="light only">
        <style>
          /* Outlook (new Outlook / Outlook.com / Outlook mobile) auto-dark-mode
             stamps a data-ogsc/data-ogsb attribute on elements it decides to
             re-color. Since our header/footer are intentionally dark already,
             pin the colors back so Outlook can't push them to near-black. */
          [data-ogsc] .email-header, [data-ogsb] .email-header,
          [data-ogsc] .email-footer, [data-ogsb] .email-footer {
            background-color: #115e59 !important;
            color: #ffffff !important;
          }
        </style>
      </head>
      <body style="margin:0; padding:0;">
        ${node.outerHTML}
      </body>
      </html>
    `;

    const textContent = node.innerText;

    if (window.isSecureContext && navigator.clipboard?.write && window.ClipboardItem) {
      const data = [
        new ClipboardItem({
          'text/html': new Blob([htmlContent], { type: 'text/html' }),
          'text/plain': new Blob([textContent], { type: 'text/plain' })
        })
      ];

      await navigator.clipboard.write(data);
      showNotification('success', 'HTML copied successfully!');
    } else {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlContent;
      document.body.appendChild(tempDiv);

      const range = document.createRange();
      range.selectNode(tempDiv);

      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);

      document.execCommand('copy');

      selection.removeAllRanges();
      document.body.removeChild(tempDiv);

      showNotification('success', 'HTML copied successfully!');
    }
  } catch (err) {
    console.error(err);
    showNotification('error', 'Failed to copy HTML content');
  }
};

  const generateReminderText = () => {
    if (missingUsers.length === 0) return "All members have submitted. Good job!";
    const recipients = teamsReminderConfig.recipients
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const recipientText = recipients.length > 0 ? `Recipients: ${recipients.join(', ')}` : '';
    return `Hello team, awaiting updates from: ${missingUsers.map(u => u.name).join(', ')}. Please submit ASAP.${recipientText ? `\n${recipientText}` : ''}`;
  };

  const weeklyTrend = useMemo(() => {
    const end = new Date(selectedDate);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const teamUsers = users.filter((u) => u.role !== 'ADMIN');
    const teamMemberIds = new Set(teamUsers.map((u) => u.id));
    const weekData = data.filter((d) => {
      if (!teamMemberIds.has(d.userId)) return false;
      const date = new Date(d.date);
      return date >= start && date <= end;
    });

    const totalDays = 7;
    const expected = teamUsers.length * totalDays;
    const submitted = weekData.length;
    const submittedPct = expected > 0 ? (submitted / expected) * 100 : 0;

    let plannedHours = 0;
    let actualHours = 0;
    let plannedCount = 0;
    let actualCount = 0;
    const blockerMap = {};
    weekData.forEach((entry) => {
      (entry.todayPlan || []).forEach((task) => {
        if ((task.task || '').trim()) {
          plannedHours += durationToHours(task.time);
          plannedCount += 1;
        }
      });
      (entry.todayActuals || []).forEach((task) => {
        if ((task.task || '').trim()) {
          actualHours += durationToHours(task.actualTime || task.time);
          actualCount += 1;
        }
        if ((task.status || '').toLowerCase() === 'blocked' && (task.blockerReason || '').trim()) {
          const blocker = task.blockerReason.trim();
          blockerMap[blocker] = (blockerMap[blocker] || 0) + 1;
        }
      });
    });

    const topBlockers = Object.entries(blockerMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      submittedPct,
      avgPlannedHours: plannedCount ? plannedHours / plannedCount : 0,
      avgActualHours: actualCount ? actualHours / actualCount : 0,
      topBlockers
    };
  }, [data, selectedDate, users]);

  useEffect(() => {
    if (!loggedInUser) return;
    const interval = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = `${getTodayString()}-${hhmm}`;
      const triggered = reminderTriggers[todayKey];

      if ((hhmm === '11:30' || hhmm === '18:30') && !triggered && missingUsers.length > 0) { // Check for specific times and if not already triggered
        markReminderTriggered(todayKey);
        copyToClipboard(generateReminderText());
        const recipients = teamsReminderConfig.recipients
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

        if (recipients.length > 0) {
          const subject = encodeURIComponent(`Scrum Reminder - ${formatDate(selectedDate)}`);
          const body = encodeURIComponent(`⏰ Scrum Reminder (${hhmm})\n\n${generateReminderText()}`);
          const mailtoUrl = `mailto:${encodeURIComponent(recipients.join(','))}?subject=${subject}&body=${body}`; // Construct mailto link
          window.open(mailtoUrl, '_blank');
          showNotification('success', `Reminder email draft opened for ${recipients.length} recipient(s).`);
        } else {
          showNotification('info', `Reminder schedule (${hhmm}) triggered for ${missingUsers.length} pending update(s). Configure recipient mail IDs to draft emails.`);
        }
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [loggedInUser, missingUsers, teamsReminderConfig, selectedDate, reminderTriggers, markReminderTriggered]);

  const sendTeamsWebhook = async (type) => {
    if (!teamsWebhookUrl.trim()) {
      showNotification('error', 'Please configure your Microsoft Teams Webhook URL first.');
      return;
    }

    const text = generateTeamsText(type);
    const title = type === 'start'
      ? `Daily Work Plan – ${formatDate(selectedDate)}`
      : `Daily Work Summary – ${formatDate(selectedDate)}`;

    try {
      setIsPostingTeams(true);

      let response = await postToTeamsWebhook(teamsWebhookUrl, text, title);

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('401 Unauthorized – The webhook URL requires OAuth or has expired. Please verify your Teams Webhook / Power Automate URL.');
        }
        if (response.status === 404) {
          throw new Error('404 Not Found – Webhook endpoint was not found.');
        }
        throw new Error(`HTTP ${response.status} ${response.statusText || ''}`);
      }

      showNotification('success', 'Posted to Microsoft Teams successfully! 🎉');
    } catch (error) {
      showNotification('error', `Failed to post to Teams: ${error.message}`);
    } finally {
      setIsPostingTeams(false);
    }
  };

  const downloadPythonScript = () => {
    const reportDate = selectedDate || getTodayString();
    const reportDateLabel = formatDate(reportDate);
    const htmlTable = buildOutlookEmailHtml(reportDate, assignedSM, dailyData);
    // Python script content
    const scriptContent = `#!/usr/bin/env python3
"""
StreetMan Scrum Automation - Outlook Email Sender

This script sends HTML emails via Microsoft Outlook Desktop application.
It includes comprehensive prerequisite checks to ensure the system is properly configured.

Generated on: ${new Date().toISOString()}
Report Date: ${reportDateLabel}
"""

import sys
import platform
import subprocess
import os


def check_python_version():
    """Check if Python version is 3.6 or higher."""
    if sys.version_info < (3, 6):
        print(f"❌ ERROR: Python {sys.version_info.major}.{sys.version_info.minor} is not supported.")
        print("   Required: Python 3.6 or higher")
        print(f"   Current: Python {sys.version}")
        return False
    print(f"✅ Python version: {sys.version.split()[0]}")
    return True


def check_operating_system():
    """Check if running on Windows (required for Outlook integration)."""
    if platform.system() != 'Windows':
        print(f"❌ ERROR: This script requires Windows OS for Outlook integration.")
        print(f"   Current OS: {platform.system()}")
        return False
    print(f"✅ Operating System: {platform.system()} {platform.release()}")
    return True


def check_outlook_installation():
    """Check if Microsoft Outlook is installed."""
    try:
        # Try to find Outlook executable
        outlook_paths = [
            r"C:\\Program Files\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files\\Microsoft Office\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files (x86)\\Microsoft Office\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files\\Microsoft Office\\Office15\\OUTLOOK.EXE",
            r"C:\\Program Files (x86)\\Microsoft Office\\Office15\\OUTLOOK.EXE",
        ]

        outlook_found = False
        for path in outlook_paths:
            if os.path.exists(path):
                print(f"✅ Microsoft Outlook found at: {path}")
                outlook_found = True
                break

        if not outlook_found:
            # Try to check via registry or other methods
            try:
                result = subprocess.run(['reg', 'query', r'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\OUTLOOK.EXE'],
                                      capture_output=True, text=True, check=False)
                if result.returncode == 0:
                    print("✅ Microsoft Outlook found in registry")
                    outlook_found = True
            except:
                pass

        if not outlook_found:
            print("❌ ERROR: Microsoft Outlook is not installed or not found in standard locations.")
            print("   Please install Microsoft Office with Outlook.")
            return False

        return True

    except Exception as e:
        print(f"❌ ERROR: Failed to check Outlook installation: {e}")
        return False


def check_pywin32():
    """Check if pywin32 is installed and install if missing."""
    try:
        import win32com.client
        print("✅ pywin32 module found")
        return True
    except ImportError:
        print("❌ pywin32 module is not installed.")
        print("📦 Installing pywin32...")
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "pywin32"])
            print("✅ pywin32 installed successfully")
            return True
        except subprocess.CalledProcessError as e:
            print(f"❌ ERROR: Failed to install pywin32: {e}")
            print("   Try manual installation: pip install pywin32")
            return False


def check_outlook_running():
    """Check if Outlook is running (optional but recommended)."""
    try:
        import win32com.client
        outlook = win32com.client.Dispatch('Outlook.Application')
        # Try to access a property to see if Outlook responds
        version = outlook.Version
        print(f"✅ Outlook is running (Version: {version})")
        return True
    except Exception as e:
        print("⚠️  WARNING: Outlook may not be running or accessible.")
        print("   It's recommended to have Outlook open for better reliability.")
        print("   Error details:", str(e))
        return True  # Don't fail the check, just warn


def run_prerequisite_checks():
    """Run all prerequisite checks."""
    print("🔍 Checking prerequisites for StreetMan Scrum Outlook Email Sender...")
    print("=" * 70)

    checks = [
        check_python_version,
        check_operating_system,
        check_pywin32,
        check_outlook_installation,
        check_outlook_running,
    ]

    all_passed = True
    for check in checks:
        if not check():
            all_passed = False
        print()

    if not all_passed:
        print("❌ Some prerequisites are not met. Please fix the issues above and try again.")
        sys.exit(1)

    print("✅ All prerequisites passed! Ready to send emails via Outlook.")
    print("=" * 70)
    return True


def send_outlook_email(to_emails, subject, html_content):
    """Send email via Outlook."""
    try:
        import win32com.client

        print("🔄 Connecting to Outlook...")
        outlook = win32com.client.Dispatch('Outlook.Application')
        mail = outlook.CreateItem(0)  # 0 = olMailItem

        mail.To = to_emails
        mail.Subject = subject
        mail.HTMLBody = html_content

        # mail.Display()  # Uncomment if you want to preview before sending
        mail.Send()

        print(f"✅ Email sent successfully to {to_emails} via Outlook Desktop!")
        return True

    except Exception as e:
        print(f"❌ Error sending email: {e}")
        print("👉 Note: Ensure Microsoft Outlook is installed and running.")
        print("👉 Try running: pip install pywin32")
        return False


def main():
    """Main function."""
    # Run prerequisite checks first
    run_prerequisite_checks()

    # --- CONFIG ---
    TO_EMAILS = "${emailConfig.to}"
    SUBJECT = "StreetMan Scrum Status - ${reportDateLabel}"

    # --- CONTENT ---
    html_content = """${htmlTable}"""

    # Send email
    if send_outlook_email(TO_EMAILS, SUBJECT, html_content):
        print("\\n🎉 StreetMan Scrum Status email sent successfully!")
        print(f"📅 Report Date: ${reportDateLabel}")
        print(f"📧 Recipients: ${emailConfig.to}")
    else:
        print("\\n❌ Failed to send StreetMan Scrum Status email.")
        sys.exit(1)


if __name__ == '__main__':
    main()
`;

    const blob = new Blob([scriptContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `send_status_${reportDate}_${Date.now()}.py`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadOutlookScript = async () => {
    downloadPythonScript();
  };

  const generateTeamsText = (type) => {
    const header = type === 'start'
      ? `Daily work plan ${formatDate(selectedDate)}:`
      : `Daily work summary ${formatDate(selectedDate)}:`;

    let content = `**${header}**\n\n`;

    dailyData.forEach(userEntry => {
      if (userEntry.status === 'LEAVE') return;

      let tasks = type === 'start' ? (userEntry.todayPlan || []) : (userEntry.todayActuals?.length > 0 ? userEntry.todayActuals : []);
      if (tasks.length === 0) {
        content += `- ${userEntry.userName}: No tasks recorded\n\n`;
      } else {
        content += `- ${userEntry.userName}:\n`;
        tasks.forEach((t) => {
          const duration = t.actualTime || t.time || '';
          content += `  - ${t.task}${t.project ? ` (${t.project})` : ''}${duration ? ` – ${duration}` : ''}${t.blockerReason ? ` (Blocker: ${t.blockerReason})` : ''}${type === 'end' && t.status ? ` (${t.status})` : ''}\n`;
        });
        content += '\n';
      }
    });
    return content; // Return the generated text
  };

  const heroStats = useMemo(() => {
    const eligible = users.filter(u => u.role !== 'ADMIN');
    const present = dailyData.filter(d => d.status !== 'LEAVE').length;
    const onLeave = dailyData.filter(d => d.status === 'LEAVE').length;
    const pending = Math.max(0, eligible.length - present - onLeave);
    const overallPct = eligible.length > 0 ? (present / eligible.length) * 100 : 0;

    let topPerformer = null;
    let topHours = 0;
    dailyData.forEach(d => {
      if (d.status === 'LEAVE') return;
      const hrs = (d.todayActuals || []).reduce((sum, t) => sum + durationToHours(t.actualTime || t.time), 0);
      if (hrs > topHours) { topHours = hrs; topPerformer = d.userName; }
    });

    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const dStr = d.toISOString().split('T')[0];
      return data.filter(e => e.date === dStr && e.status !== 'LEAVE').length;
    });

    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    // Previous day (relative to selectedDate) for trend badges on the stat cards below
    const prevDate = new Date(selectedDate);
    prevDate.setDate(prevDate.getDate() - 1);
    const prevDateStr = prevDate.toISOString().split('T')[0];
    const prevDayData = data.filter(d => d.date === prevDateStr);
    const prevPresent = prevDayData.filter(d => d.status !== 'LEAVE').length;
    const prevPct = eligible.length > 0 ? (prevPresent / eligible.length) * 100 : 0;
    const prevApproved = prevDayData.filter(d => d.approved && d.status !== 'LEAVE').length;
    const prevTasks = prevDayData.reduce((sum, d) => sum + ((d.todayActuals || []).length || 0), 0);
    const prevBlocked = prevDayData.reduce((sum, d) => sum + ((d.todayActuals || []).filter(t => t.status === 'Blocked').length || 0), 0);

    return {
      present, onLeave, pending, overallPct, topPerformer, topHours, last7, greeting,
      submissionTrend: overallPct - prevPct,
      approvedTrend: dailyData.filter(d => d.approved && d.status !== 'LEAVE').length - prevApproved,
      tasksTrend: dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).length || 0), 0) - prevTasks,
      blockedTrend: dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).filter(t => t.status === 'Blocked').length || 0), 0) - prevBlocked,
    };
  }, [dailyData, users, data, selectedDate]);

  // Ctrl/Cmd+M jumps straight to the "12 PM Email" panel (managers only — that's
  // the only role that sees it in the UI).
  useEffect(() => {
    const onShortcutMail = () => { if (isManagerView) setGeneratedContent('email'); };
    window.addEventListener('scrumman:mail', onShortcutMail);
    return () => window.removeEventListener('scrumman:mail', onShortcutMail);
  }, [isManagerView]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {isManagerView && (
        <div className="relative overflow-hidden rounded-2xl border shadow-lg" style={{ borderColor: `${theme.accent}33` }}>
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-slate-900" style={{ backgroundImage: `linear-gradient(to bottom right, #0f172a, ${theme.heroVia}, #0f172a)` }} />
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-3xl" style={{ backgroundColor: `${theme.accent}33` }} />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full blur-3xl" style={{ backgroundColor: `${theme.accentLight}1a` }} />
          <div className="relative backdrop-blur-sm p-6 md:p-7">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: theme.accentLight }}>👋 {heroStats.greeting}, {(loggedInUser?.name || '').split(' ')[0]}</p>
                <h2 className="text-white text-2xl font-bold mt-1">Team status for {formatDate(selectedDate)}</h2>
                <div className="flex flex-wrap gap-4 mt-4">
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-slate-200 text-sm">Present: <strong className="text-white"><AnimatedCounter value={heroStats.present} /></strong></span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="text-slate-200 text-sm">Pending: <strong className="text-white"><AnimatedCounter value={heroStats.pending} /></strong></span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-400" />
                    <span className="text-slate-200 text-sm">Leave: <strong className="text-white"><AnimatedCounter value={heroStats.onLeave} /></strong></span>
                  </div>
                  {heroStats.topPerformer && (
                    <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                      <span>🔥</span>
                      <span className="text-slate-200 text-sm">Top: <strong className="text-white">{heroStats.topPerformer}</strong> <span style={{ color: theme.accentLight }}>({heroStats.topHours.toFixed(1)}h)</span></span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-right hidden md:block">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">7-day trend</p>
                  <Sparkline values={heroStats.last7} color={theme.accentLight} width={100} height={32} />
                </div>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
                  <CircularProgress percent={heroStats.overallPct} color={theme.accentLight} trackColor="rgba(255,255,255,0.12)" label="Team Progress" size={104} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <LayoutDashboard className="text-teal-600" /> Scrum Dashboard
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Action Center for Scrum Master <strong>{assignedSM?.name || 'Assigned User'}</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStandupOpen(true)}
            className="mr-1 text-sm font-semibold px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-on-accent inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            title="Run the daily standup one person at a time, with a timer"
          >
            <Timer size={15} /> Start Standup
          </button>
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">View Date:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => shiftDashboardDate(-1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
              title="Previous Day"
            >
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className={inputBase}
            />
            <button
              onClick={() => setSelectedDate(getTodayString())}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                selectedDate === getTodayString()
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => shiftDashboardDate(1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
              title="Next Day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${isManagerView ? 'md:grid-cols-4' : 'md:grid-cols-2'} gap-4`}>
        {isManagerView && (
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500 transition cursor-pointer group" onClick={() => setGeneratedContent('email')}>
            <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400"><Mail size={18} className="text-blue-500" /> 12 PM Email</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Generate HTML table or Python script.</p>
          </div>
        )}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 transition cursor-pointer group" onClick={() => setGeneratedContent('teams-start')}>
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400"><MessageSquare size={18} className="text-purple-500" /> Day Start Post</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Generate "Today's Plan" text for Teams.</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 transition cursor-pointer group" onClick={() => setGeneratedContent('teams-end')}>
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400"><MessageSquare size={18} className="text-purple-600" /> Day End Post</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Generate "Today's Actuals" text for Teams.</p>
        </div>
        {isManagerView && (
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-red-300 dark:hover:border-red-500 transition cursor-pointer group" onClick={() => setGeneratedContent('reminders')}>
            <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-red-600 dark:group-hover:text-red-400"><Bell size={18} className="text-red-500" /> Reminders</h3>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{missingUsers.length}</span>
              <span className="text-slate-500 dark:text-slate-400 text-xs mb-1">pending</span>
            </div>
          </div>
        )}
      </div>

      {isManagerView && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassStatCard
            icon={<Users size={14} />} label="Daily Submissions" theme="blue"
            value={dailyData.filter(d => d.status !== 'LEAVE').length}
            subLabel={`of ${users.filter(u => u.role !== 'ADMIN').length} team members • ${dailyData.filter(d => d.status === 'LEAVE').length} on leave`}
            trend={heroStats.submissionTrend} trendSuffix="pp" decimals={0}
          />
          <GlassStatCard
            icon={<ShieldCheck size={14} />} label="Approved Today" theme="green"
            value={dailyData.filter(d => d.approved && d.status !== 'LEAVE').length}
            subLabel={`${dailyData.filter(d => !d.approved && d.status !== 'LEAVE').length} pending review`}
            trend={heroStats.approvedTrend}
          />
          <GlassStatCard
            icon={<CheckCircle2 size={14} />} label="Tasks Captured" theme="orange"
            value={dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).length || 0), 0)}
            subLabel="Total actual tasks • Day end entries"
            trend={heroStats.tasksTrend}
          />
          <GlassStatCard
            icon={<AlertTriangle size={14} />} label="Active Blockers" theme="red"
            value={dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).filter(t => t.status === 'Blocked').length || 0), 0)}
            subLabel="Blocked tasks • Today"
            trend={heroStats.blockedTrend} invertTrend
          />
        </div>
      )}

      {isManagerView && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Weekly submission rate</p>
            <p className="text-2xl font-bold text-teal-700 dark:text-teal-400 mt-1">{weeklyTrend.submittedPct.toFixed(1)}%</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Avg planned vs actual</p>
            <p className="text-sm mt-2 text-slate-700 dark:text-slate-300">
              Planned: <strong>{weeklyTrend.avgPlannedHours.toFixed(2)}h</strong> | Actual: <strong>{weeklyTrend.avgActualHours.toFixed(2)}h</strong>
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Top blockers (weekly)</p>
            <ul className="mt-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              {weeklyTrend.topBlockers.length === 0 && <li>No blocker reasons captured</li>}
              {weeklyTrend.topBlockers.map(([reason, count]) => (
                <li key={reason}>{reason} ({count})</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {isManagerView && (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Role-based reminder schedules</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            For Scrum Master/Admin sessions, reminders auto-trigger at 11:30 and 18:30 (local browser time) when pending updates exist.
          </p>
          <div className="grid md:grid-cols-3 gap-3">
            <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded p-3 text-sm"><strong>11:30</strong> – Day-start reminder</div>
            <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded p-3 text-sm"><strong>18:30</strong> – Day-end reminder</div>
            <button
              onClick={() => copyToClipboard(generateReminderText())}
              className="bg-teal-600 text-white rounded p-3 text-sm font-semibold hover:bg-teal-700"
            >
              Copy current reminder
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-3 mt-4">
            <input
              type="text"
              value={teamsReminderConfig.recipients}
              onChange={(e) => setTeamsReminderConfig((prev) => ({ ...prev, recipients: e.target.value }))}
              placeholder="Recipient mail IDs (comma-separated)"
              className={`md:col-span-2 ${inputBase}`}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Auto-reminder opens an email draft when dashboard is open at 11:30 / 18:30 and recipients are configured.
          </p>
        </div>
      )}

      {isManagerView && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 overflow-hidden">
          {/* Dashboard Table Filters */}
          {/* Dashboard Table Filters */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-700 flex flex-col gap-3">
            {/* Filter Pills: Teams & Status */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Team:</span>
                {['ALL', ...Array.from(new Set(users.map(u => u.team)))].map(t => (
                  <button
                    key={t}
                    onClick={() => setDashboardTeamFilter(t)}
                    className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors font-medium ${
                      dashboardTeamFilter === t
                        ? 'bg-teal-600 text-white font-semibold'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {t === 'ALL' ? 'All Teams' : t.replace('StreetMan ', '')}
                  </button>
                ))}
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Status:</span>
                {[
                  { id: 'ALL', label: `All (${users.filter(u => u.role !== 'ADMIN').length})` },
                  { id: 'PENDING', label: `Pending (${missingUsers.length})` },
                  { id: 'SUBMITTED', label: `Submitted (${dailyData.filter(d => d.status !== 'LEAVE' && users.some(u => u.id === d.userId && u.role !== 'ADMIN')).length})` },
                  { id: 'LEAVE', label: `Leave (${dailyData.filter(d => d.status === 'LEAVE').length})` },
                ].map(s => (
                  <button
                    key={s.id}
                    onClick={() => setDashboardStatusFilter(s.id)}
                    className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors font-medium ${
                      dashboardStatusFilter === s.id
                        ? s.id === 'PENDING'
                          ? 'bg-amber-500 text-white font-semibold'
                          : s.id === 'LEAVE'
                          ? 'bg-purple-600 text-white font-semibold'
                          : s.id === 'SUBMITTED'
                          ? 'bg-emerald-600 text-white font-semibold'
                          : 'bg-teal-600 text-white font-semibold'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                {missingUsers.length > 0 && (
                  <button
                    onClick={() => {
                      const names = missingUsers.map(u => `@${u.name}`).join(' ');
                      const msg = `Hi team (${names}), please remember to submit your ScrumMan status for ${formatDate(selectedDate)}: ${APP_URL}`;
                      copyToClipboard(msg, `Copied reminder for all ${missingUsers.length} pending members!`);
                    }}
                    className="text-xs bg-amber-500 hover:bg-amber-600 text-white font-semibold px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5 transition-all active:scale-95"
                    title="Copy reminder message for all pending members"
                  >
                    <Bell size={13} /> Nudge All ({missingUsers.length})
                  </button>
                )}
                {isManagerView && pendingApprovalCount > 0 && (
                  <button
                    onClick={approveAll}
                    className="text-xs bg-accent hover:bg-accent-hover text-on-accent font-semibold px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5 transition-all active:scale-95"
                    title="Approve every submitted status for this date"
                  >
                    <ShieldCheck size={13} /> Approve all ({pendingApprovalCount})
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className="text-xs bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors shadow-sm"
                  title="Print or Save Standup Report as PDF"
                >
                  <Download size={13} /> Print Standup
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search member..."
                  value={dashboardSearch}
                  onChange={(e) => setDashboardSearch(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-7 py-1 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                {dashboardSearch && (
                  <button
                    onClick={() => setDashboardSearch('')}
                    className="absolute right-2.5 top-1.5 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead className="bg-slate-50 dark:bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Member</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase w-1/3">Day Start Data</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase w-1/3">Day End Data</th>
                  <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                {users
                  .filter(u => {
                    if (dashboardTeamFilter !== 'ALL' && u.team !== dashboardTeamFilter) return false;
                    const row = dailyData.find(d => d.userId === u.id);
                    const isLeave = row?.status === 'LEAVE';
                    if (dashboardStatusFilter === 'PENDING') {
                      if (row || isLeave || u.role === 'ADMIN') return false;
                    } else if (dashboardStatusFilter === 'SUBMITTED') {
                      if (!row || isLeave) return false;
                    } else if (dashboardStatusFilter === 'LEAVE') {
                      if (!isLeave) return false;
                    }
                    if (!dashboardSearch) return true;
                    const q = dashboardSearch.toLowerCase();
                    return u.name.toLowerCase().includes(q) || String(u.id).includes(q) || u.team.toLowerCase().includes(q);
                  })
                  .map((u) => {
                  const row = dailyData.find(d => d.userId === u.id);
                  const isLeave = row?.status === 'LEAVE';

                  return (
                    <tr
                      key={u.id}
                      onAnimationEnd={() => setFlashRowId(null)}
                      className={`${row?.approved ? 'bg-green-50/30 dark:bg-green-900/10' : (isLeave ? 'bg-amber-50/50 dark:bg-amber-900/10' : (!row ? 'bg-slate-50/50 dark:bg-slate-800/50' : ''))} ${row && flashRowId === row.id ? 'animate-flash' : ''}`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-bold ${row ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`}>{u.name}</div>
                        {isLeave && <span className="text-[10px] bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded font-bold mt-1 inline-block">ON LEAVE</span>}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {isLeave ? '-' : row ? (
                          <div className="space-y-2">
                            <div>
                              <p className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1.5">Yesterday</p>
                              <ul className="list-none pl-0 space-y-2">
                                {(row.yesterdayWork || []).map((t, i) => (
                                  <li key={i} className="bg-slate-50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200 dark:border-slate-600/50 flex flex-col gap-1.5 hover:shadow-md transition-shadow">
                                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm leading-snug"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                    <div className="flex flex-wrap gap-1.5">
                                      <span className="text-[10px] font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">{t.project || '-'}</span>
                                      <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> {t.time}</span>
                                      {t.priority && <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${t.priority === 'High' || t.priority === 'Critical' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' : 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300'}`}>{t.priority}</span>}
                                    </div>
                                    {t.blockerReason && <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 p-2 rounded"><AlertTriangle size={14} className="shrink-0" /> <span className="leading-tight">{t.blockerReason}</span></div>}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <p className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 mt-3 mb-1.5">Today's Plan</p>
                              <ul className="list-none pl-0 space-y-2">
                                {(row.todayPlan || []).map((t, i) => (
                                  <li key={i} className="bg-slate-50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200 dark:border-slate-600/50 flex flex-col gap-1.5 hover:shadow-md transition-shadow">
                                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm leading-snug"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                    <div className="flex flex-wrap gap-1.5">
                                      <span className="text-[10px] font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">{t.project || '-'}</span>
                                      <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> {t.time}</span>
                                      {t.priority && <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${t.priority === 'High' || t.priority === 'Critical' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' : 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300'}`}>{t.priority}</span>}
                                    </div>
                                    {t.blockerReason && <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 p-2 rounded"><AlertTriangle size={14} className="shrink-0" /> <span className="leading-tight">{t.blockerReason}</span></div>}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center p-4 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 w-full min-h-[100px]">
                            <Clock size={20} className="mb-1 opacity-50" />
                            <span className="text-[10px] font-semibold uppercase tracking-wider">Pending Update</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {isLeave ? '-' : row ? (
                          <ul className="list-none pl-0 space-y-2">
                            {(row.todayActuals || []).length === 0 && <li className="text-xs text-slate-400 dark:text-slate-500 italic p-3 text-center bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">No day-end actuals captured</li>}
                            {(row.todayActuals || []).map((t, i) => (
                              <li key={i} className="bg-slate-50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200 dark:border-slate-600/50 flex flex-col gap-1.5 hover:shadow-md transition-shadow">
                                <span className="font-medium text-slate-700 dark:text-slate-200 text-sm leading-snug"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                <div className="flex flex-wrap gap-1.5">
                                  <span className="text-[10px] font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">{t.project || '-'}</span>
                                  <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> {t.actualTime || t.time || '-'}</span>
                                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${t.status === 'Completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' : t.status === 'Blocked' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'}`}>
                                    {t.status === 'Completed' ? <CheckCircle2 size={10} /> : t.status === 'Blocked' ? <AlertTriangle size={10} /> : <RefreshCw size={10} />}
                                    {t.status || 'Completed'}
                                  </span>
                                </div>
                                {t.blockerReason && <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 p-2 rounded"><AlertTriangle size={14} className="shrink-0" /> <span className="leading-tight">{t.blockerReason}</span></div>}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="flex flex-col items-center justify-center p-4 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 w-full min-h-[100px]">
                            <Clock size={20} className="mb-1 opacity-50" />
                            <span className="text-[10px] font-semibold uppercase tracking-wider">Pending Update</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isManagerView && row && !isLeave && (
                          <button
                            onClick={() => toggleApproval(row.id, row.approved)}
                            title={row.approved ? 'Approved — click to unapprove' : 'Approve this status'}
                            aria-label={row.approved ? `Unapprove ${u.name}` : `Approve ${u.name}`}
                            aria-pressed={!!row.approved}
                            className={`p-2 rounded-full transition-colors active:scale-90 ${row.approved ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                          >
                            <ShieldCheck size={20} />
                          </button>
                        )}
                        {isManagerView && !row && (
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => {
                                copyToClipboard(
                                  `Hi @${u.name}, please remember to update your ScrumMan status for ${formatDate(selectedDate)}: ${APP_URL}`,
                                  `Copied reminder for ${u.name} to clipboard!`
                                );
                              }}
                              className="text-xs bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-2 py-1 rounded hover:bg-purple-100 transition-colors flex items-center gap-1 font-semibold"
                              title="Copy reminder message to clipboard"
                            >
                              <Bell size={11} /> Nudge
                            </button>
                            <button
                              onClick={() => markAsLeave(u)}
                              className="text-xs bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 px-2 py-1 rounded hover:bg-amber-200 dark:hover:bg-amber-900 transition-colors"
                            >
                              Leave
                            </button>
                          </div>
                        )}
                        {!isManagerView && <span className="text-xs text-slate-300 dark:text-slate-600">-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <Modal
        open={Boolean(generatedContent)}
        onClose={() => setGeneratedContent(null)}
        title={
          generatedContent === 'email' ? 'Email & Python Automation' :
            generatedContent === 'reminders' ? 'Send Reminders' :
            generatedContent === 'teams-start' ? 'Teams Post — Today’s Plan' :
            generatedContent === 'teams-end' ? 'Teams Post — Day End Actuals' :
            'Teams Post'
        }
        size="lg"
      >
        {generatedContent === 'reminders' && (
          <div className="bg-white dark:bg-slate-800 p-6 rounded shadow">
            <h4 className="font-bold mb-4 text-slate-700 dark:text-slate-200">Missing Submissions:</h4>
            <div className="space-y-3 mb-6">
              {missingUsers.length === 0 ? <p className="text-green-600 dark:text-green-400">All caught up!</p> : missingUsers.map(u => (
                <div key={u.id} className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700/50 p-3 rounded border border-slate-100 dark:border-slate-600">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} className="text-amber-500" />
                    <span className="font-medium text-slate-700 dark:text-slate-200">{u.name}</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(`Hello @${u.name}, gentle reminder to update your scrum status for today.`)}
                    className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 text-teal-600 dark:text-teal-400 px-3 py-1.5 rounded flex items-center gap-1 transition"
                    title="Copy reminder for this person"
                  >
                    <Copy size={12} /> Copy
                  </button>
                </div>
              ))}
            </div>
            {missingUsers.length > 0 && (
              <button onClick={() => copyToClipboard(generateReminderText())} className="w-full py-3 bg-red-600 text-white rounded font-bold hover:bg-red-700 shadow flex items-center justify-center gap-2 transition">
                <Bell size={18} /> Copy Group Reminder
              </button>
            )}
          </div>
        )}

        {generatedContent === 'email' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-800 p-6 rounded shadow border-l-4 border-green-500">
              <h4 className="font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
                <Download size={18} className="text-green-600 dark:text-green-400" /> Download Python Script (Outlook)
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Download a Python script that sends the report using local Outlook Desktop when executed.</p>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <input type="text" placeholder="Your Email" className={inputBase} value={emailConfig.address} onChange={e => setEmailConfig({ ...emailConfig, address: e.target.value })} />
                <input type="text" placeholder="Recipient Emails (comma separated)" className={`col-span-2 ${inputBase}`} value={emailConfig.to} onChange={e => setEmailConfig({ ...emailConfig, to: e.target.value })} />
              </div>
              <div className="space-y-3">
                <button onClick={downloadOutlookScript} className="w-full py-2 bg-green-600 text-white rounded font-bold hover:bg-green-700 text-sm">Download .py Script</button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 p-6 rounded shadow">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-bold text-slate-700 dark:text-slate-200">Email Preview</h4>
                <button onClick={() => copyHtmlToClipboard('email-template')} className="text-sm text-teal-600 dark:text-teal-400 hover:underline font-semibold">📋 Copy HTML</button>
              </div>
              {/* Rendered directly from buildOutlookEmailHtml so the preview and the copied
                  HTML can never drift out of sync with each other. */}
              <div className="overflow-x-auto">
                <div
                  id="email-template"
                  className="border dark:border-slate-600 overflow-auto max-h-96 text-slate-800 dark:text-slate-200"
                  style={{ backgroundColor: '#f8fafc' }}
                  dangerouslySetInnerHTML={{ __html: buildOutlookEmailHtml(selectedDate || getTodayString(), assignedSM, dailyData) }}
                />
              </div>
            </div>
          </div>
        )}

        {generatedContent?.includes('teams') && (
          <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm h-full flex flex-col space-y-4">
            {/* Teams Webhook Configuration & Direct Action */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Send size={13} className="text-purple-600 dark:text-purple-400" />
                  Teams Incoming Webhook / Power Automate URL
                </label>
                <span className="text-[11px] text-slate-400">Auto-saved</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={teamsWebhookUrl}
                  onChange={(e) => updateTeamsWebhookUrl(e.target.value)}
                  placeholder="https://... (Teams Webhook or Power Automate URL)"
                  className={`flex-1 text-xs font-mono py-2 ${inputBase}`}
                />
                <button
                  onClick={() => sendTeamsWebhook(generatedContent === 'teams-start' ? 'start' : 'end')}
                  disabled={isPostingTeams || !teamsWebhookUrl.trim()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-400 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95 shrink-0"
                >
                  {isPostingTeams ? (
                    <>
                      <RefreshCw size={13} className="animate-spin" />
                      Posting...
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      Post to Teams
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Message Content Preview */}
            <div className="flex-1 flex flex-col min-h-[220px]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                  Message Preview
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {generatedContent === 'teams-start' ? "Today's Plan" : "Day End Actuals"}
                </span>
              </div>
              <textarea
                readOnly
                className="flex-1 w-full p-3.5 font-mono text-xs leading-relaxed resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-inner focus:outline-none"
                rows={10}
                value={generateTeamsText(generatedContent === 'teams-start' ? 'start' : 'end')}
              />
            </div>

            {/* Actions: Copy & Open Teams */}
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => copyToClipboard(generateTeamsText(generatedContent === 'teams-start' ? 'start' : 'end'))}
                className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-semibold text-xs shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition active:scale-95"
              >
                <Copy size={15} /> Copy Text to Clipboard
              </button>
              <a
                href="https://teams.microsoft.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 bg-white dark:bg-slate-700 text-slate-700 dark:text-white border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl font-semibold text-xs shadow-sm flex items-center justify-center gap-2 no-underline transition active:scale-95"
              >
                <ExternalLink size={15} /> Open Teams App
              </a>
            </div>
          </div>
        )}
      </Modal>
      <StandupMode
        open={standupOpen}
        onClose={() => setStandupOpen(false)}
        date={selectedDate}
        users={users}
        records={dailyData}
      />
    </div>
  );
}
