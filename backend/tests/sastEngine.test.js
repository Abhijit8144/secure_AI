const test = require('node:test');
const assert = require('node:assert/strict');
const { analyzeCodeStatically } = require('../services/sastEngine');
const { calculateScores } = require('../utils/scoring');

test('SAST Engine detects SQL Injection, Hardcoded Secret, and Command Injection in JavaScript', () => {
  const vulnerableCode = `
    const apiKey = "sk-1234567890abcdefghijklmnop";
    const query = "SELECT * FROM users WHERE id = " + req.params.id;
    const { exec } = require('child_process');
    child_process.exec("ls " + req.query.dir);
    var legacy = 1;
    if (legacy == "1") {}
  `;

  const result = analyzeCodeStatically(vulnerableCode, 'javascript');
  const titles = result.vulnerabilities.map((v) => v.title);

  assert.ok(titles.some((t) => t.includes('SQL Injection')), 'Should detect SQL Injection');
  assert.ok(titles.some((t) => t.includes('Hardcoded Secret')), 'Should detect Hardcoded Secret');
  assert.ok(titles.some((t) => t.includes('Command Injection')), 'Should detect Command Injection');
  assert.ok(result.vulnerabilities.every((v) => v.verificationSource === 'static-analysis'));
  assert.ok(result.codeIssues.some((c) => c.title.includes('var')));
  assert.ok(result.codeIssues.some((c) => c.title.includes('Loose Equality')));

  const scores = calculateScores(result.vulnerabilities, result.codeIssues, result.metrics);
  assert.ok(scores.securityScore < 50, `Expected low security score, got ${scores.securityScore}`);
  assert.ok(scores.codeQualityScore < 100);
});

test('SAST Engine detects Python command injection and insecure deserialization', () => {
  const pyCode = `
import subprocess
import pickle
data = pickle.loads(raw_bytes)
subprocess.run(cmd, shell=True)
  `;

  const result = analyzeCodeStatically(pyCode, 'python');
  const titles = result.vulnerabilities.map((v) => v.title);
  assert.ok(titles.some((t) => t.includes('Insecure Deserialization')));
  assert.ok(titles.some((t) => t.includes('Command Injection')));
});

test('SAST Engine detects C buffer overflow', () => {
  const cCode = `
#include <string.h>
void copy_input(char *src) {
  char buf[16];
  strcpy(buf, src);
}
  `;
  const result = analyzeCodeStatically(cCode, 'c');
  assert.ok(result.vulnerabilities.some((v) => v.cweId === 'CWE-120'));
});

test('Clean code receives 100 security score', () => {
  const cleanCode = `
// Safe parameterized query
const getUser = async (db, userId) => {
  const [rows] = await db.execute('SELECT id, name FROM users WHERE id = ?', [userId]);
  return rows[0] || null;
};
  `;
  const result = analyzeCodeStatically(cleanCode, 'javascript');
  assert.equal(result.vulnerabilities.length, 0);
  const scores = calculateScores(result.vulnerabilities, result.codeIssues, result.metrics);
  assert.equal(scores.securityScore, 100);
});

