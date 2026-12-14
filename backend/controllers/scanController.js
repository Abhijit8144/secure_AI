const fs = require('fs');
const path = require('path');
const Scan = require('../models/Scan');
const AuditLog = require('../models/AuditLog');
const { analyzeCodeStatically } = require('../services/sastEngine');
const { analyzeCodeWithAI } = require('../services/aiAnalyzer');
const { scanZipArchive } = require('../services/zipScanner');
const { downloadAndScanGitHubRepo } = require('../services/githubScanner');
const config = require('../config/env');
const { calculateScores } = require('../utils/scoring');
const {
  isSupportedLanguage,
  detectLanguageFromExtension,
  sanitizeString
} = require('../utils/validators');
const { cleanupUploadedFile } = require('../middleware/upload');

const mergeFindings = (staticList, aiList, keyFn) => {
  const merged = [...staticList];
  for (const item of aiList) {
    const key = keyFn(item);
    const duplicate = merged.some((existing) => keyFn(existing) === key);
    if (!duplicate) {
      merged.push(item);
    }
  }
  return merged;
};

const runAnalysisPipeline = async ({ userId, sourceCode, language, projectName, fileName, scanType, ipAddress }) => {
  const startTime = Date.now();

  const staticResult = analyzeCodeStatically(sourceCode, language);
  const aiResult = await analyzeCodeWithAI(sourceCode, language, scanType);

  const vulnerabilities = mergeFindings(
    staticResult.vulnerabilities,
    aiResult.vulnerabilities || [],
    (v) => `${v.title.toLowerCase()}:${v.lineNumber}`
  );

  const codeIssues = mergeFindings(
    staticResult.codeIssues,
    aiResult.codeIssues || [],
    (c) => `${c.title.toLowerCase()}:${c.lineNumber}`
  );

  const scoreData = calculateScores(vulnerabilities, codeIssues, staticResult.metrics);
  const durationMs = Date.now() - startTime;

  const scan = await Scan.create({
    user: userId,
    projectName: projectName || 'Untitled Snippet',
    fileName: fileName || 'snippet',
    language,
    scanType,
    sourceCode,
    lineCount: staticResult.metrics.lineCount,
    securityScore: scoreData.securityScore,
    codeQualityScore: scoreData.codeQualityScore,
    severityCounts: scoreData.severityCounts,
    totalVulnerabilities: vulnerabilities.length,
    vulnerabilities,
    codeIssues,
    aiSummary: {
      status: aiResult.status,
      provider: aiResult.provider,
      model: aiResult.model,
      overview: aiResult.overview,
      cleanCodingPractices:
        aiResult.cleanCodingPractices?.length > 0
          ? aiResult.cleanCodingPractices
          : staticResult.cleanCodingPractices,
      optimizedFullCode: aiResult.optimizedFullCode,
      errorMessage: aiResult.errorMessage
    },
    status: 'completed',
    durationMs
  });

  await AuditLog.create({
    user: userId,
    action: 'SCAN_COMPLETED',
    resource: `Scan:${scan._id}`,
    details: `${language} (${scanType}) scan: Security ${scoreData.securityScore}/100, ${vulnerabilities.length} vulnerabilities`,
    ipAddress
  });

  return { scan, methodology: scoreData.methodology };
};

const analyzeCode = async (req, res, next) => {
  try {
    const { sourceCode, language, projectName, fileName, scanType } = req.body;

    if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
      return res.status(400).json({ success: false, message: 'Source code is required for analysis.' });
    }
    if (sourceCode.length > 200000) {
      return res.status(413).json({ success: false, message: 'Source code exceeds maximum 200KB limit.' });
    }
    if (!isSupportedLanguage(language)) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported programming language.'
      });
    }

    const validScanType = ['full', 'security', 'review'].includes(scanType) ? scanType : 'full';

    const { scan, methodology } = await runAnalysisPipeline({
      userId: req.user._id,
      sourceCode,
      language: language.toLowerCase(),
      projectName: sanitizeString(projectName || 'Code Analysis', 120),
      fileName: sanitizeString(fileName || 'editor-snippet', 160),
      scanType: validScanType,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      scan,
      methodology
    });
  } catch (error) {
    return next(error);
  }
};

const analyzeUploadedFile = async (req, res, next) => {
  const uploadedPath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No source code file uploaded.' });
    }

    const originalName = path.basename(req.file.originalname);
    const ext = path.extname(originalName).toLowerCase();
    const validScanType = ['full', 'security', 'review'].includes(req.body.scanType)
      ? req.body.scanType
      : 'full';

    if (ext === '.zip') {
      const startTime = Date.now();
      const zipResult = scanZipArchive(uploadedPath);
      const aiResult = await analyzeCodeWithAI(
        zipResult.combinedSource,
        zipResult.primaryLanguage,
        validScanType
      );

      const vulnerabilities = mergeFindings(
        zipResult.vulnerabilities,
        aiResult.vulnerabilities || [],
        (v) => `${v.title.toLowerCase()}:${v.lineNumber}`
      );
      const codeIssues = mergeFindings(
        zipResult.codeIssues,
        aiResult.codeIssues || [],
        (c) => `${c.title.toLowerCase()}:${c.lineNumber}`
      );

      const scoreData = calculateScores(vulnerabilities, codeIssues, zipResult.metrics);
      const durationMs = Date.now() - startTime;

      const scan = await Scan.create({
        user: req.user._id,
        projectName: sanitizeString(req.body.projectName || originalName.replace(/\.zip$/i, ''), 120),
        fileName: `${sanitizeString(originalName, 140)} (${zipResult.scannedFiles.length} files)`,
        language: zipResult.primaryLanguage,
        scanType: validScanType,
        sourceCode: zipResult.combinedSource,
        lineCount: zipResult.metrics.lineCount,
        securityScore: scoreData.securityScore,
        codeQualityScore: scoreData.codeQualityScore,
        severityCounts: scoreData.severityCounts,
        totalVulnerabilities: vulnerabilities.length,
        vulnerabilities,
        codeIssues,
        aiSummary: {
          status: aiResult.status,
          provider: aiResult.provider,
          model: aiResult.model,
          overview: `Scanned ${zipResult.scannedFiles.length} files in ${originalName}. ${aiResult.overview}`,
          cleanCodingPractices: aiResult.cleanCodingPractices,
          optimizedFullCode: aiResult.optimizedFullCode,
          errorMessage: aiResult.errorMessage
        },
        status: 'completed',
        durationMs
      });

      await AuditLog.create({
        user: req.user._id,
        action: 'ZIP_SCAN_COMPLETED',
        resource: `Scan:${scan._id}`,
        details: `ZIP ${originalName} (${zipResult.scannedFiles.length} files): Security ${scoreData.securityScore}/100`,
        ipAddress: req.ip
      });

      return res.status(201).json({
        success: true,
        scan,
        methodology: scoreData.methodology,
        scannedFiles: zipResult.scannedFiles
      });
    }

    if (req.file.size > config.maxFileSizeBytes) {
      return res.status(413).json({
        success: false,
        message: `Single file exceeds maximum allowed size of ${Math.round(config.maxFileSizeBytes / 1024)} KB.`
      });
    }

    const detectedLang = detectLanguageFromExtension(ext);
    const requestedLang = req.body.language ? req.body.language.toLowerCase() : null;
    const language = isSupportedLanguage(requestedLang) ? requestedLang : detectedLang;

    if (!language) {
      return res.status(400).json({ success: false, message: 'Could not determine a supported programming language.' });
    }

    const rawBuffer = await fs.promises.readFile(uploadedPath);
    // Reject binary files containing null bytes
    if (rawBuffer.includes(0)) {
      return res.status(400).json({ success: false, message: 'Malformed or binary file rejected. Only UTF-8 text source files are allowed.' });
    }

    const sourceCode = rawBuffer.toString('utf8');
    if (!sourceCode.trim()) {
      return res.status(400).json({ success: false, message: 'Uploaded file is empty.' });
    }

    const { scan, methodology } = await runAnalysisPipeline({
      userId: req.user._id,
      sourceCode,
      language,
      projectName: sanitizeString(req.body.projectName || originalName, 120),
      fileName: sanitizeString(originalName, 160),
      scanType: validScanType,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      scan,
      methodology
    });
  } catch (error) {
    return next(error);
  } finally {
    await cleanupUploadedFile(uploadedPath);
  }
};

const getScans = async (req, res, next) => {
  try {
    const { search, language, severity, page = 1, limit = 20 } = req.query;
    const query = { user: req.user._id };

    if (language && isSupportedLanguage(language)) {
      query.language = language.toLowerCase();
    }

    if (severity && ['Critical', 'High', 'Medium', 'Low', 'Informational'].includes(severity)) {
      query[`severityCounts.${severity}`] = { $gt: 0 };
    }

    if (search && typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ projectName: regex }, { fileName: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [scans, total] = await Promise.all([
      Scan.find(query)
        .select('-sourceCode')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Scan.countDocuments(query)
    ]);

    return res.status(200).json({
      success: true,
      scans,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    return next(error);
  }
};

const getScanById = async (req, res, next) => {
  try {
    const scan = await Scan.findOne({ _id: req.params.id, user: req.user._id });
    if (!scan) {
      return res.status(404).json({ success: false, message: 'Scan record not found.' });
    }
    return res.status(200).json({ success: true, scan });
  } catch (error) {
    return next(error);
  }
};

const deleteScan = async (req, res, next) => {
  try {
    const deleted = await Scan.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Scan record not found.' });
    }

    await AuditLog.create({
      user: req.user._id,
      action: 'SCAN_DELETED',
      resource: `Scan:${req.params.id}`,
      details: `Deleted scan ${deleted.projectName}`,
      ipAddress: req.ip
    });

    return res.status(200).json({ success: true, message: 'Scan deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const scans = await Scan.find({ user: userId })
      .select('projectName fileName language securityScore codeQualityScore severityCounts totalVulnerabilities createdAt status')
      .sort({ createdAt: -1 })
      .limit(100);

    const totalScans = scans.length;
    const avgSecurityScore = totalScans
      ? Math.round(scans.reduce((sum, s) => sum + s.securityScore, 0) / totalScans)
      : 0;
    const avgQualityScore = totalScans
      ? Math.round(scans.reduce((sum, s) => sum + s.codeQualityScore, 0) / totalScans)
      : 0;

    const totals = {
      totalVulnerabilities: 0,
      Critical: 0,
      High: 0,
      Medium: 0,
      Low: 0,
      Informational: 0
    };

    const languageBreakdown = {};
    for (const s of scans) {
      totals.totalVulnerabilities += s.totalVulnerabilities || 0;
      totals.Critical += s.severityCounts?.Critical || 0;
      totals.High += s.severityCounts?.High || 0;
      totals.Medium += s.severityCounts?.Medium || 0;
      totals.Low += s.severityCounts?.Low || 0;
      totals.Informational += s.severityCounts?.Informational || 0;
      languageBreakdown[s.language] = (languageBreakdown[s.language] || 0) + 1;
    }

    // Improvement delta: compare latest scan vs oldest scan in window
    let securityImprovement = 0;
    if (scans.length >= 2) {
      securityImprovement = scans[0].securityScore - scans[scans.length - 1].securityScore;
    }

    const trend = scans
      .slice(0, 12)
      .reverse()
      .map((s) => ({
        id: s._id,
        name: s.projectName.slice(0, 16),
        date: new Date(s.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        securityScore: s.securityScore,
        codeQualityScore: s.codeQualityScore,
        vulnerabilities: s.totalVulnerabilities
      }));

    return res.status(200).json({
      success: true,
      stats: {
        totalScans,
        avgSecurityScore,
        avgQualityScore,
        securityImprovement,
        ...totals,
        languageBreakdown: Object.entries(languageBreakdown).map(([language, count]) => ({
          language,
          count
        })),
        trend,
        recentScans: scans.slice(0, 6)
      }
    });
  } catch (error) {
    return next(error);
  }
};

const compareScans = async (req, res, next) => {
  try {
    const { firstId, secondId } = req.query;
    if (!firstId || !secondId) {
      return res.status(400).json({ success: false, message: 'Two scan IDs (firstId, secondId) are required.' });
    }

    const [first, second] = await Promise.all([
      Scan.findOne({ _id: firstId, user: req.user._id }).select('-sourceCode'),
      Scan.findOne({ _id: secondId, user: req.user._id }).select('-sourceCode')
    ]);

    if (!first || !second) {
      return res.status(404).json({ success: false, message: 'One or both scan records were not found.' });
    }

    return res.status(200).json({
      success: true,
      comparison: {
        first,
        second,
        delta: {
          securityScore: second.securityScore - first.securityScore,
          codeQualityScore: second.codeQualityScore - first.codeQualityScore,
          totalVulnerabilities: second.totalVulnerabilities - first.totalVulnerabilities
        }
      }
    });
  } catch (error) {
    return next(error);
  }
};

const analyzeGitHubRepo = async (req, res, next) => {
  try {
    const { repoUrl, branch, githubToken, scanType } = req.body;
    if (!repoUrl || typeof repoUrl !== 'string') {
      return res.status(400).json({ success: false, message: 'GitHub repository URL is required.' });
    }

    const validScanType = ['full', 'security', 'review'].includes(scanType) ? scanType : 'full';
    const startTime = Date.now();

    const ghResult = await downloadAndScanGitHubRepo({ repoUrl, branch, githubToken });
    const aiResult = await analyzeCodeWithAI(
      ghResult.combinedSource,
      ghResult.primaryLanguage,
      validScanType
    );

    const vulnerabilities = mergeFindings(
      ghResult.vulnerabilities,
      aiResult.vulnerabilities || [],
      (v) => `${v.title.toLowerCase()}:${v.lineNumber}`
    );
    const codeIssues = mergeFindings(
      ghResult.codeIssues,
      aiResult.codeIssues || [],
      (c) => `${c.title.toLowerCase()}:${c.lineNumber}`
    );

    const scoreData = calculateScores(vulnerabilities, codeIssues, ghResult.metrics);
    const durationMs = Date.now() - startTime;

    const scan = await Scan.create({
      user: req.user._id,
      projectName: sanitizeString(`${ghResult.owner}/${ghResult.repo}`, 120),
      fileName: `github:${ghResult.owner}/${ghResult.repo}@${ghResult.branch} (${ghResult.scannedFiles.length} files)`,
      language: ghResult.primaryLanguage,
      scanType: validScanType,
      sourceCode: ghResult.combinedSource,
      lineCount: ghResult.metrics.lineCount,
      securityScore: scoreData.securityScore,
      codeQualityScore: scoreData.codeQualityScore,
      severityCounts: scoreData.severityCounts,
      totalVulnerabilities: vulnerabilities.length,
      vulnerabilities,
      codeIssues,
      aiSummary: {
        status: aiResult.status,
        provider: aiResult.provider,
        model: aiResult.model,
        overview: `Scanned ${ghResult.scannedFiles.length} files from GitHub repo ${ghResult.owner}/${ghResult.repo} (${ghResult.branch}). ${aiResult.overview}`,
        cleanCodingPractices: aiResult.cleanCodingPractices,
        optimizedFullCode: aiResult.optimizedFullCode,
        errorMessage: aiResult.errorMessage
      },
      status: 'completed',
      durationMs
    });

    await AuditLog.create({
      user: req.user._id,
      action: 'GITHUB_SCAN_COMPLETED',
      resource: `Scan:${scan._id}`,
      details: `GitHub ${ghResult.owner}/${ghResult.repo}@${ghResult.branch} (${ghResult.scannedFiles.length} files): Security ${scoreData.securityScore}/100`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      scan,
      methodology: scoreData.methodology,
      scannedFiles: ghResult.scannedFiles
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  analyzeCode,
  analyzeUploadedFile,
  analyzeGitHubRepo,
  getScans,
  getScanById,
  deleteScan,
  getDashboardStats,
  compareScans
};

