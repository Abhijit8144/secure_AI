const Scan = require('../models/Scan');
const AuditLog = require('../models/AuditLog');
const { generateSecurityReportPDF } = require('../services/pdfReportService');

const getReportSummary = async (req, res, next) => {
  try {
    const scan = await Scan.findOne({ _id: req.params.id, user: req.user._id });
    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan report not found.' });
    }
    return res.status(200).json({ success: true, report: scan });
  } catch (error) {
    return next(error);
  }
};

const downloadPdfReport = async (req, res, next) => {
  try {
    const scan = await Scan.findOne({ _id: req.params.id, user: req.user._id });
    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan report not found.' });
    }

    const pdfBuffer = await generateSecurityReportPDF(scan, req.user);
    const safeProject = (scan.projectName || 'security-report')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);

    await AuditLog.create({
      user: req.user._id,
      action: 'REPORT_DOWNLOADED',
      resource: `Scan:${scan._id}`,
      details: `Downloaded PDF report for ${scan.projectName}`,
      ipAddress: req.ip
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeProject}_audit_report.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
};

module.exports = { getReportSummary, downloadPdfReport };

