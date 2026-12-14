const test = require('node:test');
const assert = require('node:assert/strict');
const { generateSecurityReportPDF } = require('../services/pdfReportService');

test('PDF Report Service generates a valid PDF buffer', async () => {
  const mockScan = {
    _id: '65f000000000000000000001',
    projectName: 'Auth Service',
    fileName: 'auth.js',
    language: 'javascript',
    scanType: 'full',
    createdAt: new Date(),
    lineCount: 42,
    securityScore: 72,
    codeQualityScore: 88,
    totalVulnerabilities: 1,
    severityCounts: { Critical: 0, High: 1, Medium: 0, Low: 0, Informational: 0 },
    vulnerabilities: [
      {
        title: 'Cross-Site Scripting (XSS)',
        owaspCategory: 'A03:2021 - Injection',
        cweId: 'CWE-79',
        severity: 'High',
        description: 'Unsafe innerHTML usage',
        affectedCode: 'el.innerHTML = input;',
        lineNumber: 12,
        riskExplanation: 'Allows script execution',
        recommendation: 'Use textContent',
        secureCodeExample: 'el.textContent = input;',
        verificationSource: 'static-analysis'
      }
    ],
    codeIssues: [],
    aiSummary: { overview: 'One high-severity XSS issue detected.' }
  };

  const buffer = await generateSecurityReportPDF(mockScan, {
    name: 'Test Developer',
    email: 'dev@example.com'
  });

  assert.ok(Buffer.isBuffer(buffer));
  assert.ok(buffer.length > 500);
  assert.equal(buffer.subarray(0, 5).toString('utf8'), '%PDF-');
});

