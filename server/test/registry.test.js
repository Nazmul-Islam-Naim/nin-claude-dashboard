import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scanSessions } from '../scanner.js';
import { rememberProjects, decodeProjectDir } from '../projectRegistry.js';

const NOW = Date.parse('2026-10-05T12:00:00Z');
const iso = (minAgo) => new Date(NOW - minAgo * 60000).toISOString();
const tmp = (p) => fs.mkdtempSync(path.join(os.tmpdir(), p));

function writeSession(root, rel, o) {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(o));
  return f;
}

test('project stays after its transcripts are deleted', () => {
  const root = tmp('reg-root-'), file = path.join(tmp('reg-data-'), 'projects.json');
  const f = writeSession(root, 'a/s1.jsonl', { cwd: '/x/gone', sessionId: 's1', aiTitle: 'Old work', timestamp: iso(60) });
  writeSession(root, 'b/s2.jsonl', { cwd: '/x/kept', sessionId: 's2', timestamp: iso(30) });
  rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW });

  fs.rmSync(f);
  const r = rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW });
  const gone = r.projects.find((p) => p.path === '/x/gone');
  assert.ok(gone, 'deleted project still listed');
  assert.equal(gone.sessions, 1);
  assert.equal(gone.lastActivity, iso(60));
  assert.equal(gone.sessionList[0].title, 'Old work');
  assert.equal(r.projects.length, 2);
});

test('old and new sessions of one project are merged; active is recomputed', () => {
  const root = tmp('reg-root-'), file = path.join(tmp('reg-data-'), 'projects.json');
  const f = writeSession(root, 'a/s1.jsonl', { cwd: '/x/p', sessionId: 's1', timestamp: iso(60) });
  rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW });
  fs.rmSync(f);
  writeSession(root, 'a/s2.jsonl', { cwd: '/x/p', sessionId: 's2', timestamp: iso(1) });
  const [p] = rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW }).projects;
  assert.equal(p.sessions, 2);
  assert.equal(p.lastActivity, iso(1));
  assert.equal(p.active, true);
});

test('unreadable registry file is ignored, not fatal', () => {
  const root = tmp('reg-root-'), dir = tmp('reg-data-'), file = path.join(dir, 'projects.json');
  fs.writeFileSync(file, '{broken');
  writeSession(root, 'a/s1.jsonl', { cwd: '/x/p', sessionId: 's1', timestamp: iso(5) });
  assert.equal(rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW }).projects.length, 1);
});

test('folder left with only memory/ is recovered when its path exists', () => {
  const base = tmp('reg-fs-');
  const real = path.join(base, 'my_app', 'web.v2');
  fs.mkdirSync(real, { recursive: true });
  const enc = real.replace(/[^a-zA-Z0-9]/g, '-');
  assert.equal(decodeProjectDir(enc), real);

  const root = tmp('reg-root-'), file = path.join(tmp('reg-data-'), 'projects.json');
  fs.mkdirSync(path.join(root, enc, 'memory'), { recursive: true });
  const r = rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW });
  assert.equal(r.projects.length, 1);
  assert.equal(r.projects[0].path, real);
  assert.equal(r.projects[0].sessions, 0);
});

test('folder whose path no longer exists is not invented', () => {
  assert.equal(decodeProjectDir('-no-such-place-anywhere-xyz'), null);
});

test('agent worktree entries already in the registry are folded into the parent', () => {
  const root = tmp('reg-root-'), dir = tmp('reg-data-'), file = path.join(dir, 'projects.json');
  fs.writeFileSync(file, JSON.stringify({ projects: {
    '/x/app': { lastActivity: iso(60), sessionList: [{ sessionId: 'a', title: '', lastActivity: iso(60) }] },
    '/x/app/.claude/worktrees/agent-abc': { lastActivity: iso(10), sessionList: [{ sessionId: 'b', title: '', lastActivity: iso(10) }] },
  }, dirs: {} }));
  const r = rememberProjects(scanSessions({ root, now: NOW }), { file, root, now: NOW });
  assert.deepEqual(r.projects.map((p) => p.path), ['/x/app']);
  assert.equal(r.projects[0].sessions, 2);
  assert.equal(r.projects[0].lastActivity, iso(10));
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')).projects), ['/x/app']);
});
