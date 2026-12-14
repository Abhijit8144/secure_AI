const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config/env');
const { EXTENSION_TO_LANGUAGE, ALLOWED_MIME_TYPES } = require('../utils/validators');

const UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    // Strip directory components and generate random filename to prevent path traversal
    const base = path.basename(file.originalname || 'source');
    const ext = path.extname(base).toLowerCase();
    const safeRandom = crypto.randomBytes(16).toString('hex');
    cb(null, `scan_${Date.now()}_${safeRandom}${ext}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const originalName = path.basename(file.originalname || '');
  if (!originalName || originalName.includes('..') || originalName.includes('\0')) {
    const err = new Error('Invalid file name.');
    err.statusCode = 400;
    return cb(err, false);
  }

  const ext = path.extname(originalName).toLowerCase();
  if (ext !== '.zip' && !EXTENSION_TO_LANGUAGE[ext]) {
    const err = new Error(
      `Unsupported file extension "${ext || 'none'}". Allowed: ${Object.keys(EXTENSION_TO_LANGUAGE).join(', ')}, .zip`
    );
    err.statusCode = 400;
    return cb(err, false);
  }

  const mime = (file.mimetype || '').toLowerCase();
  if (mime && !mime.startsWith('text/') && !ALLOWED_MIME_TYPES.has(mime)) {
    const err = new Error(`Unsupported MIME type "${file.mimetype}".`);
    err.statusCode = 400;
    return cb(err, false);
  }

  return cb(null, true);
};

const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Up to 5 MB for .zip archives (single files checked in controller)
    files: 1
  }
});

const cleanupUploadedFile = async (filePath) => {
  if (!filePath) return;
  try {
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(UPLOAD_DIR) && fs.existsSync(resolved)) {
      await fs.promises.unlink(resolved);
    }
  } catch {
    // Best-effort cleanup
  }
};

module.exports = { uploadMiddleware, cleanupUploadedFile, UPLOAD_DIR };

