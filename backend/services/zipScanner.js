const path = require('path');
const AdmZip = require('adm-zip');
const { detectLanguageFromExtension } = require('../utils/validators');
const { analyzeCodeStatically } = require('./sastEngine');

const IGNORED_SEGMENTS = [
  'node_modules/',
  '.git/',
  'dist/',
  'build/',
  '.next/',
  'vendor/',
  '__pycache__/',
  'coverage/'
];

const MAX_FILES_IN_ZIP = 60;
const MAX_UNCOMPRESSED_BYTES = 2 * 1024 * 1024; // 2 MB zip-bomb guard

const scanZipArchive = (zipFilePath) => {
  const zip = new AdmZip(zipFilePath);
  const entries = zip.getEntries();

  const vulnerabilities = [];
  const codeIssues = [];
  const languageCounts = {};
  const scannedFiles = [];
  const previewChunks = [];

  let totalLines = 0;
  let totalComments = 0;
  let totalLongLines = 0;
  let totalUncompressedBytes = 0;

  for (const entry of entries) {
    if (entry.isDirectory) continue;

    const entryName = entry.entryName.replace(/\\/g, '/');
    // Zip-Slip path traversal protection
    if (entryName.includes('..') || path.isAbsolute(entryName) || entryName.startsWith('/')) {
      continue;
    }

    const lower = entryName.toLowerCase();
    if (IGNORED_SEGMENTS.some((seg) => lower.includes(seg))) {
      continue;
    }

    const ext = path.extname(entryName).toLowerCase();
    const lang = detectLanguageFromExtension(ext);
    if (!lang) continue;

    if (scannedFiles.length >= MAX_FILES_IN_ZIP) break;

    const declaredSize = entry.header?.size || 0;
    if (totalUncompressedBytes + declaredSize > MAX_UNCOMPRESSED_BYTES) {
      break;
    }

    const buf = entry.getData();
    if (!buf || buf.length === 0 || buf.includes(0)) continue;

    totalUncompressedBytes += buf.length;
    if (totalUncompressedBytes > MAX_UNCOMPRESSED_BYTES) break;

    const content = buf.toString('utf8');
    if (!content.trim()) continue;

    scannedFiles.push(entryName);
    languageCounts[lang] = (languageCounts[lang] || 0) + 1;

    const result = analyzeCodeStatically(content, lang);
    totalLines += result.metrics.lineCount;
    totalComments += result.metrics.commentLines;
    totalLongLines += result.metrics.longLinesCount;

    for (const v of result.vulnerabilities) {
      vulnerabilities.push({
        ...v,
        description: `[${entryName}] ${v.description}`,
        affectedCode: `[${entryName}:${v.lineNumber}] ${v.affectedCode}`
      });
    }

    for (const c of result.codeIssues) {
      codeIssues.push({
        ...c,
        description: `[${entryName}] ${c.description}`
      });
    }

    previewChunks.push(`// === File: ${entryName} (${lang}) ===\n${content.slice(0, 4000)}`);
  }

  if (scannedFiles.length === 0) {
    const err = new Error(
      'No supported UTF-8 source files (.js, .ts, .py, .java, .c, .cpp, .php) found inside the ZIP archive.'
    );
    err.statusCode = 400;
    throw err;
  }

  // Pick dominant language in archive
  const primaryLanguage = Object.entries(languageCounts).sort((a, b) => b[1] - a[1])[0][0];
  const combinedSource = previewChunks.join('\n\n').slice(0, 100000);

  return {
    scannedFiles,
    primaryLanguage,
    combinedSource,
    vulnerabilities: vulnerabilities.slice(0, 60),
    codeIssues: codeIssues.slice(0, 40),
    metrics: {
      lineCount: totalLines,
      commentLines: totalComments,
      commentRatio: totalLines > 0 ? totalComments / totalLines : 0,
      longLinesCount: totalLongLines
    }
  };
};

module.exports = { scanZipArchive };

