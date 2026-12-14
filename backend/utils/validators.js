const config = require('../config/env');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EXTENSION_TO_LANGUAGE = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.py': 'python',
  '.java': 'java',
  '.c': 'c',
  '.h': 'c',
  '.cpp': 'cpp',
  '.cc': 'cpp',
  '.cxx': 'cpp',
  '.hpp': 'cpp',
  '.php': 'php',
  '.cs': 'csharp',
  '.go': 'go',
  '.rs': 'rust',
  '.rb': 'ruby',
  '.kt': 'kotlin',
  '.kts': 'kotlin',
  '.swift': 'swift',
  '.scala': 'scala',
  '.sql': 'sql',
  '.sh': 'shell',
  '.bash': 'shell',
  '.zsh': 'shell',
  '.ps1': 'shell',
  '.html': 'html',
  '.htm': 'html',
  '.css': 'css',
  '.scss': 'css',
  '.yml': 'yaml',
  '.yaml': 'yaml',
  '.json': 'json',
  '.xml': 'other',
  '.toml': 'other',
  '.ini': 'other',
  '.conf': 'other',
  '.txt': 'other',
  '.dart': 'other',
  '.r': 'other',
  '.lua': 'other',
  '.pl': 'other'
};

const ALLOWED_MIME_TYPES = new Set([
  'text/plain',
  'text/javascript',
  'application/javascript',
  'application/x-javascript',
  'text/typescript',
  'application/typescript',
  'text/x-python',
  'application/x-python-code',
  'text/x-java-source',
  'text/x-c',
  'text/x-c++src',
  'text/x-php',
  'application/x-httpd-php',
  'application/json',
  'application/xml',
  'text/xml',
  'text/html',
  'text/css',
  'text/x-go',
  'text/x-csharp',
  'text/x-ruby',
  'text/x-rust',
  'text/x-shellscript',
  'application/x-sh',
  'application/sql',
  'application/x-yaml',
  'text/yaml',
  'application/zip',
  'application/x-zip-compressed',
  'multipart/x-zip',
  'application/octet-stream'
]);

const sanitizeString = (value, maxLength = 200) => {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
};

const isValidEmail = (email) => typeof email === 'string' && EMAIL_REGEX.test(email.trim());

const isStrongPassword = (password) => {
  if (typeof password !== 'string') return false;
  return password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
};

const isSupportedLanguage = (lang) =>
  typeof lang === 'string' && config.supportedLanguages.includes(lang.toLowerCase());

const detectLanguageFromExtension = (ext) => {
  if (!ext) return null;
  return EXTENSION_TO_LANGUAGE[ext.toLowerCase()] || null;
};

/**
 * Guard against MongoDB operator injection ($gt, $ne, etc.)
 */
const hasNoSqlOperators = (obj) => {
  if (!obj || typeof obj !== 'object') return false;
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) return true;
    if (typeof obj[key] === 'object' && hasNoSqlOperators(obj[key])) return true;
  }
  return false;
};

module.exports = {
  EXTENSION_TO_LANGUAGE,
  ALLOWED_MIME_TYPES,
  sanitizeString,
  isValidEmail,
  isStrongPassword,
  isSupportedLanguage,
  detectLanguageFromExtension,
  hasNoSqlOperators
};

