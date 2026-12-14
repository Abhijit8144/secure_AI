const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { UPLOAD_DIR, cleanupUploadedFile } = require('../middleware/upload');
const { scanZipArchive } = require('./zipScanner');

const GITHUB_URL_REGEX =
  /^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+?)(?:\.git)?(?:\/tree\/([a-zA-Z0-9_./-]+))?\/?$/;

const MAX_ARCHIVE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Strictly parse and validate a GitHub repository URL to prevent SSRF.
 */
const parseGitHubUrl = (rawUrl) => {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const match = GITHUB_URL_REGEX.exec(trimmed);
  if (!match) return null;

  const owner = match[1];
  const repo = match[2];
  const branch = match[3] || null;

  if (!owner || !repo || owner.includes('..') || repo.includes('..')) {
    return null;
  }

  return { owner, repo, branch };
};

const fetchDefaultBranch = async (owner, repo, githubToken) => {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SecureCode-AI-Auditor'
  };
  if (githubToken) {
    headers.Authorization = `Bearer ${githubToken}`;
  }

  const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
    headers,
    signal: AbortSignal.timeout(10000)
  });

  if (res.status === 404) {
    const err = new Error(`GitHub repository "${owner}/${repo}" not found or is private.`);
    err.statusCode = 404;
    throw err;
  }
  if (res.status === 403 || res.status === 401) {
    const err = new Error('GitHub API rate limit reached or authentication required for this repository.');
    err.statusCode = 403;
    throw err;
  }
  if (!res.ok) {
    throw new Error(`Failed to query GitHub repository metadata (${res.status}).`);
  }

  const data = await res.json();
  return data.default_branch || 'main';
};

const downloadAndScanGitHubRepo = async ({ repoUrl, branch: requestedBranch, githubToken }) => {
  const parsed = parseGitHubUrl(repoUrl);
  if (!parsed) {
    const err = new Error(
      'Invalid GitHub repository URL. Example: https://github.com/owner/repository'
    );
    err.statusCode = 400;
    throw err;
  }

  const { owner, repo } = parsed;
  const token = (githubToken || process.env.GITHUB_TOKEN || '').trim() || null;
  const branch = requestedBranch?.trim() || parsed.branch || (await fetchDefaultBranch(owner, repo, token));

  const archiveUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/zipball/${encodeURIComponent(branch)}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'SecureCode-AI-Auditor'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(archiveUrl, {
    headers,
    signal: AbortSignal.timeout(20000)
  });

  if (!response.ok) {
    const err = new Error(
      `Could not download repository archive for ${owner}/${repo} (branch: ${branch}, status: ${response.status}).`
    );
    err.statusCode = response.status === 404 ? 404 : 502;
    throw err;
  }

  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > MAX_ARCHIVE_BYTES) {
    const err = new Error('Repository archive exceeds the 5 MB scan limit.');
    err.statusCode = 413;
    throw err;
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  if (buffer.length > MAX_ARCHIVE_BYTES) {
    const err = new Error('Repository archive exceeds the 5 MB scan limit.');
    err.statusCode = 413;
    throw err;
  }

  const tempZipPath = path.join(UPLOAD_DIR, `gh_${Date.now()}_${crypto.randomBytes(10).toString('hex')}.zip`);
  try {
    await fs.promises.writeFile(tempZipPath, buffer);
    const zipResult = scanZipArchive(tempZipPath);
    return {
      owner,
      repo,
      branch,
      ...zipResult
    };
  } finally {
    await cleanupUploadedFile(tempZipPath);
  }
};

module.exports = { parseGitHubUrl, downloadAndScanGitHubRepo };

