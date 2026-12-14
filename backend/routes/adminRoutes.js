const express = require('express');
const { getSystemOverview, listUsers, updateUser } = require('../controllers/adminController');
const { protect, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getSystemOverview);
router.get('/users', listUsers);
router.patch('/users/:id', updateUser);

module.exports = router;

