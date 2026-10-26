import React from 'react';
import { extractJiraId } from '../lib/utils';
import { JIRA_BASE_URL } from '../lib/constants';

// Renders a task's text with its detected Jira ticket ID pulled out into a small chip,
// so ticket references are visually distinct instead of buried in plain text.
export const TaskTextWithJira = ({ text, jiraId }) => {
  const id = jiraId || extractJiraId(text);
  if (!id) return <>{text}</>;
  const remainder = text.replace(id, '').replace(/^[\s:\-–]+/, '').trim();
  const chip = (
    <span className="inline-flex items-center font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-600/10 text-teal-700 dark:text-teal-400 border border-teal-600/25 align-middle mr-1.5">
      {id}
    </span>
  );
  return (
    <>
      {JIRA_BASE_URL
        ? <a href={`${JIRA_BASE_URL}${id}`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>{chip}</a>
        : chip}
      {remainder}
    </>
  );
};

export default TaskTextWithJira;
