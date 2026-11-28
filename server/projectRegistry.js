import fs from 'node:fs';
import path from 'node:path';
import { norm } from './scanner.js';

// Claude Code deletes transcripts older than cleanupPeriodDays (30 by default), so a scan alone
// forgets old projects. The registry keeps every project and session the dashboard has ever seen.

const encode = (name) => name.replace(/[^a-zA-Z0-9]/g, '-');

// Claude Code names a project folder by its path with every non-alphanumeric char turned into '-'.
// That is lossy, so walk the real filesystem to find the one existing folder that encodes to it.
export function decodeProjectDir(name) {
  let start, rest;
  const win = /^([A-Za-z])--(.*)$/.exec(name);
  if (win) [start, rest] = [win[1] + ':\\', win[2]];
  else if (name.startsWith('-')) [start, rest] = ['/', name.slice(1)];
  else return null;
  const go = (dir, left) => {
    if (left === '') return dir;
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
    for (const e of ents) {
      if (!e.isDirectory()) continue;
      const enc = encode(e.name), p = path.join(dir, e.name);
      if (left === enc) return p;
      if (left.startsWith(enc + '-')) { const r = go(p, left.slice(enc.length + 1)); if (r) return r; }
    }
    return null;
  };
  const found = go(start, rest);
  return found ? norm(found) : null;
}

// Merge two session lists by sessionId; the second list wins.
function mergeSessions(a, b) {
  const byId = new Map(a.map((s) => [s.sessionId, s]));
  for (const s of b) byId.set(s.sessionId, s);
  return [...byId.values()];
}

function load(file) {
  let d;
  try { d = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { projects: {}, dirs: {} }; }
  const raw = d.projects && typeof d.projects === 'object' ? d.projects : {};
  // Re-key with today's norm (e.g. entries saved for agent worktrees fold into their parent).
  const projects = {};
  for (const [k, v] of Object.entries(raw)) {
    const p = norm(k), cur = projects[p];
    projects[p] = cur
      ? { lastActivity: v.lastActivity > cur.lastActivity ? v.lastActivity : cur.lastActivity, sessionList: mergeSessions(cur.sessionList, v.sessionList || []) }
      : { lastActivity: v.lastActivity, sessionList: v.sessionList || [] };
  }
  return { projects, dirs: d.dirs && typeof d.dirs === 'object' ? d.dirs : {} };
}

function save(file, data, before) {
  const text = JSON.stringify(data);
  if (text === before) return;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + '.tmp', text);
    fs.renameSync(file + '.tmp', file);
  } catch { /* best effort: the dashboard still works from the live scan */ }
}

const newest = (list, fallback = '') => list.reduce((a, s) => (s.lastActivity > a ? s.lastActivity : a), fallback);

export function rememberProjects(scan, { file, root, now = Date.now() }) {
  const reg = load(file);
  let before = '';
  try { before = fs.readFileSync(file, 'utf8'); } catch {}

  for (const p of scan.projects) {
    const sessionList = mergeSessions(reg.projects[p.path]?.sessionList || [], p.sessionList);
    reg.projects[p.path] = { lastActivity: newest(sessionList, reg.projects[p.path]?.lastActivity), sessionList };
  }

  // Folders whose transcripts were all deleted before the registry existed (only memory/ etc. left).
  let ents = [];
  try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch {}
  for (const e of ents) {
    if (!e.isDirectory() || e.name in reg.dirs) continue;
    const p = decodeProjectDir(e.name);
    reg.dirs[e.name] = p;
    if (p && !reg.projects[p]) {
      let mtime = new Date(now).toISOString();
      try { mtime = fs.statSync(path.join(root, e.name)).mtime.toISOString(); } catch {}
      reg.projects[p] = { lastActivity: mtime, sessionList: [] };
    }
  }

  save(file, reg, before);

  const projects = Object.entries(reg.projects).map(([p, { lastActivity, sessionList }]) => ({
    path: p, sessions: sessionList.length, lastActivity, sessionList,
    active: now - Date.parse(lastActivity) <= scan.activeMinutes * 60000,
  }));
  return { ...scan, projects };
}
