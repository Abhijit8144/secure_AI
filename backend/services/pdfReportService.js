const PDFDocument = require('pdfkit');

const SEVERITY_COLORS = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#2563eb',
  Informational: '#64748b'
};

const generateSecurityReportPDF = (scan, user) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // Header Banner
      doc
        .rect(0, 0, doc.page.width, 95)
        .fill('#0b1120');

      doc
        .fillColor('#38bdf8')
        .fontSize(20)
        .font('Helvetica-Bold')
        .text('SECURECODE AI', 50, 28);

      doc
        .fillColor('#e2e8f0')
        .fontSize(11)
        .font('Helvetica')
        .text('Automated Code Review & OWASP Security Audit Report', 50, 54);

      doc
        .fillColor('#94a3b8')
        .fontSize(9)
        .text(`Report ID: ${scan._id}`, 50, 72);

      doc.moveDown(3);
      doc.y = 115;

      // Project & Scan Metadata
      doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text('1. Scan Overview');
      doc.moveDown(0.4);

      const metaRows = [
        ['Project Name', scan.projectName || 'Untitled Snippet'],
        ['File Name', scan.fileName || 'snippet'],
        ['Programming Language', (scan.language || '').toUpperCase()],
        ['Scan Type', (scan.scanType || 'full').toUpperCase()],
        ['Scanned By', `${user?.name || 'Developer'} (${user?.email || ''})`],
        ['Scan Date & Time', new Date(scan.createdAt).toUTCString()],
        ['Lines Analyzed', String(scan.lineCount || 0)]
      ];

      doc.fontSize(10).font('Helvetica');
      for (const [label, value] of metaRows) {
        doc.fillColor('#475569').text(`${label}: `, { continued: true, width: 160 });
        doc.fillColor('#0f172a').font('Helvetica-Bold').text(value);
        doc.font('Helvetica');
      }

      doc.moveDown(1);

      // Scores & Summary
      doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text('2. Security & Quality Scores');
      doc.moveDown(0.4);

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#0369a1')
        .text(`Overall Security Score: ${scan.securityScore} / 100`, { continued: true });
      doc.fillColor('#0f172a').text(`     |     Code Quality Score: ${scan.codeQualityScore} / 100`);

      doc.moveDown(0.5);
      const counts = scan.severityCounts || {};
      doc
        .fontSize(10)
        .font('Helvetica')
        .fillColor('#334155')
        .text(
          `Total Vulnerabilities: ${scan.totalVulnerabilities || 0}  |  Critical: ${counts.Critical || 0}  |  High: ${counts.High || 0}  |  Medium: ${counts.Medium || 0}  |  Low: ${counts.Low || 0}  |  Info: ${counts.Informational || 0}`
        );

      if (scan.aiSummary?.overview) {
        doc.moveDown(0.6);
        doc.fillColor('#0f172a').font('Helvetica-Bold').text('Executive Summary:');
        doc.font('Helvetica').fillColor('#334155').text(scan.aiSummary.overview);
      }

      doc.moveDown(1);

      // Detailed Vulnerabilities
      doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text('3. Detected Security Vulnerabilities');
      doc.moveDown(0.5);

      if (!scan.vulnerabilities || scan.vulnerabilities.length === 0) {
        doc
          .fontSize(10)
          .font('Helvetica')
          .fillColor('#15803d')
          .text('No known security vulnerabilities were detected by the scanner.');
      } else {
        scan.vulnerabilities.forEach((vuln, index) => {
          if (doc.y > 680) doc.addPage();

          const sevColor = SEVERITY_COLORS[vuln.severity] || '#475569';
          doc
            .fontSize(11)
            .font('Helvetica-Bold')
            .fillColor('#0f172a')
            .text(`${index + 1}. ${vuln.title} `, { continued: true });
          doc.fillColor(sevColor).text(`[${vuln.severity}]`);

          doc
            .fontSize(9)
            .font('Helvetica')
            .fillColor('#64748b')
            .text(
              `OWASP: ${vuln.owaspCategory || 'N/A'} | CWE: ${vuln.cweId || 'N/A'} | Line: ${vuln.lineNumber || 1} | Source: ${vuln.verificationSource || 'static-analysis'}`
            );

          doc.moveDown(0.2);
          doc.fontSize(9.5).fillColor('#1e293b').text(`Description: ${vuln.description}`);
          doc.text(`Risk: ${vuln.riskExplanation}`);
          if (vuln.affectedCode) {
            doc.font('Courier').fontSize(8.5).fillColor('#991b1b').text(`Affected: ${vuln.affectedCode}`);
            doc.font('Helvetica');
          }
          doc.fontSize(9.5).fillColor('#0369a1').text(`Recommendation: ${vuln.recommendation}`);
          if (vuln.secureCodeExample) {
            doc.font('Courier').fontSize(8.5).fillColor('#065f46').text(`Secure Example:\n${vuln.secureCodeExample}`);
            doc.font('Helvetica');
          }
          doc.moveDown(0.7);
        });
      }

      // Code Quality Issues
      if (doc.y > 680) doc.addPage();
      doc.moveDown(0.5);
      doc.fillColor('#0f172a').fontSize(14).font('Helvetica-Bold').text('4. Code Quality & Review Findings');
      doc.moveDown(0.4);

      if (!scan.codeIssues || scan.codeIssues.length === 0) {
        doc.fontSize(10).font('Helvetica').fillColor('#15803d').text('No major code quality issues detected.');
      } else {
        scan.codeIssues.forEach((issue, idx) => {
          if (doc.y > 700) doc.addPage();
          doc
            .fontSize(10)
            .font('Helvetica-Bold')
            .fillColor('#0f172a')
            .text(`${idx + 1}. ${issue.title} (${issue.category}, Line ${issue.lineNumber || 1})`);
          doc.fontSize(9.5).font('Helvetica').fillColor('#334155').text(issue.description);
          doc.fillColor('#0369a1').text(`Suggestion: ${issue.suggestion}`);
          doc.moveDown(0.5);
        });
      }

      // Footer
      doc.moveDown(1);
      doc
        .fontSize(8)
        .fillColor('#64748b')
        .text(
          'Disclaimer: Static analysis findings are verified by deterministic rules; AI advisory findings should be reviewed by a qualified engineer before applying.',
          { align: 'center' }
        );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

module.exports = { generateSecurityReportPDF };

