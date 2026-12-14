const test = require('node:test');
const assert = require('node:assert/strict');
const { parseGitHubUrl } = require('../services/githubScanner');

test('parseGitHubUrl parses valid GitHub repository URLs', () => {
  assert.deepEqual(parseGitHubUrl('https://github.com/expressjs/express'), {
    owner: 'expressjs',
    repo: 'express',
    branch: null
  });
  assert.deepEqual(parseGitHubUrl('https://github.com/vercel/next.js/tree/canary'), {
    owner: 'vercel',
    repo: 'next.js',
    branch: 'canary'
  });
  assert.deepEqual(parseGitHubUrl('https://github.com/octocat/Hello-World.git'), {
    owner: 'octocat',
    repo: 'Hello-World',
    branch: null
  });
});

test('parseGitHubUrl rejects non-GitHub or SSRF-risk URLs', () => {
  assert.equal(parseGitHubUrl('http://169.254.169.254/latest/meta-data/'), null);
  assert.equal(parseGitHubUrl('http://127.0.0.1:5001/owner/repo'), null);
  assert.equal(parseGitHubUrl('https://evil.com/owner/repo'), null);
  assert.equal(parseGitHubUrl('file:///etc/passwd'), null);
  assert.equal(parseGitHubUrl('https://github.com/../../etc/passwd'), null);
});

