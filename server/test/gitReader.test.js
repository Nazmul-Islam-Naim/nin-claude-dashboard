import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { repoUrl, remoteToWeb } from '../gitReader.js';

const repo = (config) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-'));
  if (config !== undefined) { fs.mkdirSync(path.join(dir, '.git')); fs.writeFileSync(path.join(dir, '.git', 'config'), config); }
  return dir;
};

test('remote URL forms become an https web URL', () => {
  assert.equal(remoteToWeb('git@github.com:Me/app.git'), 'https://github.com/Me/app');
  assert.equal(remoteToWeb('https://github.com/Me/app.git'), 'https://github.com/Me/app');
  assert.equal(remoteToWeb('https://user:tok@github.com/Me/app'), 'https://github.com/Me/app');
  assert.equal(remoteToWeb('ssh://git@gitlab.com:22/grp/sub/app.git'), 'https://gitlab.com/grp/sub/app');
  assert.equal(remoteToWeb('git@bitbucket.org:team/app.git/'), 'https://bitbucket.org/team/app');
  assert.equal(remoteToWeb('/local/bare/repo.git'), null);
  assert.equal(remoteToWeb('file:///x/y'), null);
  assert.equal(remoteToWeb(''), null);
});

test('origin is preferred over other remotes', () => {
  const dir = repo('[core]\n\tbare = false\n[remote "upstream"]\n\turl = git@github.com:Up/app.git\n[remote "origin"]\n\turl = git@github.com:Me/app.git\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n');
  assert.equal(repoUrl(dir), 'https://github.com/Me/app');
});

test('first remote is used when there is no origin', () => {
  assert.equal(repoUrl(repo('[remote "gh"]\n  url = https://github.com/Me/other.git\n')), 'https://github.com/Me/other');
});

test('no git, no remote, or unreadable -> null', () => {
  assert.equal(repoUrl(repo()), null);
  assert.equal(repoUrl(repo('[core]\n\tbare = false\n')), null);
  assert.equal(repoUrl('/no/such/dir'), null);
});

test('worktree .git file is followed to the main repo config', () => {
  const main = repo('[remote "origin"]\n\turl = git@github.com:Me/app.git\n');
  const wtGit = path.join(main, '.git', 'worktrees', 'feat');
  fs.mkdirSync(wtGit, { recursive: true });
  fs.writeFileSync(path.join(wtGit, 'commondir'), '../..\n');
  const wt = fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'));
  fs.writeFileSync(path.join(wt, '.git'), `gitdir: ${wtGit}\n`);
  assert.equal(repoUrl(wt), 'https://github.com/Me/app');
});
