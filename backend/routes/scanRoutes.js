const express = require('express');
const {
  analyzeCode,
  analyzeUploadedFile,
  analyzeGitHubRepo,
  getScans,
  getScanById,
  deleteScan,
  getDashboardStats,
  compareScans
} = require('../controllers/scanController');
const { protect } = require('../middleware/auth');
const { scanLimiter } = require('../middleware/rateLimiter');
const { uploadMiddleware } = require('../middleware/upload');

const router = express.Router();

router.use(protect);

router.get('/dashboard-stats', getDashboardStats);
router.get('/compare', compareScans);
router.post('/analyze', scanLimiter, analyzeCode);
router.post('/upload', scanLimiter, uploadMiddleware.single('file'), analyzeUploadedFile);
router.post('/github', scanLimiter, analyzeGitHubRepo);
router.get('/', getScans);
router.get('/:id', getScanById);
router.delete('/:id', deleteScan);

module.exports = router;

