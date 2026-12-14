const mongoose = require('mongoose');
const User = require('../models/User');
const Scan = require('../models/Scan');
const AuditLog = require('../models/AuditLog');
const config = require('../config/env');

const getSystemOverview = async (_req, res, next) => {
  try {
    const [totalUsers, activeUsers, totalScans, aggStats, recentLogs] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Scan.countDocuments(),
      Scan.aggregate([
        {
          $group: {
            _id: null,
            avgSecurityScore: { $avg: '$securityScore' },
            avgQualityScore: { $avg: '$codeQualityScore' },
            totalVulnerabilities: { $sum: '$totalVulnerabilities' },
            critical: { $sum: '$severityCounts.Critical' },
            high: { $sum: '$severityCounts.High' },
            medium: { $sum: '$severityCounts.Medium' },
            low: { $sum: '$severityCounts.Low' },
            informational: { $sum: '$severityCounts.Informational' }
          }
        }
      ]),
      AuditLog.find()
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .limit(25)
    ]);

    const summary = aggStats[0] || {
      avgSecurityScore: 0,
      avgQualityScore: 0,
      totalVulnerabilities: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      informational: 0
    };

    const mem = process.memoryUsage();

    return res.status(200).json({
      success: true,
      overview: {
        users: { total: totalUsers, active: activeUsers },
        scans: { total: totalScans },
        vulnerabilities: {
          total: summary.totalVulnerabilities,
          Critical: summary.critical,
          High: summary.high,
          Medium: summary.medium,
          Low: summary.low,
          Informational: summary.informational
        },
        averages: {
          securityScore: Math.round(summary.avgSecurityScore || 0),
          codeQualityScore: Math.round(summary.avgQualityScore || 0)
        },
        systemHealth: {
          status: mongoose.connection.readyState === 1 ? 'healthy' : 'degraded',
          databaseState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
          uptimeSeconds: Math.floor(process.uptime()),
          memoryMb: Math.round(mem.rss / (1024 * 1024)),
          aiConfigured: Boolean(config.aiApiKey),
          aiProvider: config.aiProvider,
          nodeVersion: process.version
        },
        recentActivity: recentLogs
      }
    });
  } catch (error) {
    return next(error);
  }
};

const listUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 }).limit(100);
    const scanCounts = await Scan.aggregate([
      { $group: { _id: '$user', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(scanCounts.map((item) => [String(item._id), item.count]));

    const enriched = users.map((u) => ({
      ...u.toSafeObject(),
      scanCount: countMap.get(String(u._id)) || 0
    }));

    return res.status(200).json({ success: true, users: enriched });
  } catch (error) {
    return next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, isActive } = req.body;

    if (String(id) === String(req.user._id) && isActive === false) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account.' });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (role && ['developer', 'reviewer', 'admin'].includes(role)) {
      user.role = role;
    }
    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();

    await AuditLog.create({
      user: req.user._id,
      action: 'ADMIN_USER_UPDATED',
      resource: `User:${user._id}`,
      details: `Updated user ${user.email} (role=${user.role}, active=${user.isActive})`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      user: user.toSafeObject()
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getSystemOverview, listUsers, updateUser };

