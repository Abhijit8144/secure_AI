const express = require('express');
const { getReportSummary, downloadPdfReport } = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/:id', getReportSummary);
router.get('/:id/pdf', downloadPdfReport);

module.exports = router;

