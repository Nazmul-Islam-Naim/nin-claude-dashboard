import fs from 'node:fs';
import path from 'node:path';

// git@host:owner/repo.git | ssh://git@host:22/owner/repo.git | https://user:tok@host/owner/repo.git
// -> https://host/owner/repo. Local paths and file:// remotes have no web page.
export function remoteToWeb(url) {
  if (typeof url !== 'string') return null;
  const u = url.trim().replace(/\/+$/, '').replace(/\.git$/, '');
  let host, repo;
  let m = /^(?:ssh|git\+ssh|https?|git):\/\/(?:[^@/]+@)?([^/:]+)(?::\d+)?\/(.+)$/.exec(u);
  if (m) [, host, repo] = m;
  else if ((m = /^(?:[^@/\s]+@)?([^/:\s]+):(?!\/)(.+)$/.exec(u))) [, host, repo] = m;
  else return null;
  if (!/^[a-z0-9.-]+$/i.test(host) || !/^[\w.~-]+(\/[\w.~-]+)+$/.test(repo)) return null;
  return `https://${host.toLowerCase()}/${repo}`;
}

function gitDir(projectPath) {
  const dotGit = path.join(projectPath, '.git');
  let st;
  try { st = fs.statSync(dotGit); } catch { return null; }
  if (st.isDirectory()) return dotGit;
  // Worktree / submodule: ".git" is a file pointing at the real git dir.
  try {
    const m = /^gitdir:\s*(.+)$/m.exec(fs.readFileSync(dotGit, 'utf8'));
    if (!m) return null;
    const dir = path.resolve(projectPath, m[1].trim());
    try { return path.resolve(dir, fs.readFileSync(path.join(dir, 'commondir'), 'utf8').trim()); } catch { return dir; }
  } catch { return null; }
}

export function repoUrl(projectPath) {
  const dir = gitDir(projectPath);
  if (!dir) return null;
  let text;
  try { text = fs.readFileSync(path.join(dir, 'config'), 'utf8'); } catch { return null; }
  const remotes = new Map();
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const sec = /^\[\s*remote\s+"([^"]+)"\s*\]$/.exec(line);
    if (sec) { current = sec[1]; continue; }
    if (line.startsWith('[')) { current = null; continue; }
    const kv = current && /^url\s*=\s*(.+)$/.exec(line);
    if (kv && !remotes.has(current)) remotes.set(current, kv[1]);
  }
  const url = remotes.get('origin') ?? remotes.values().next().value;
  return url ? remoteToWeb(url) : null;
}
