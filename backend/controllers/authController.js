const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { isValidEmail, isStrongPassword, sanitizeString } = require('../utils/validators');

const signToken = (userId) =>
  jwt.sign({ id: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const register = async (req, res, next) => {
  try {
    const name = sanitizeString(req.body.name, 80);
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;
    const organization = sanitizeString(req.body.organization || '', 100);

    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters and include at least one letter and one number.'
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      organization,
      role: 'developer'
    });

    await AuditLog.create({
      user: user._id,
      action: 'USER_REGISTERED',
      resource: 'User',
      details: `Registered account ${email}`,
      ipAddress: req.ip
    });

    const token = signToken(user._id);
    return res.status(201).json({
      success: true,
      token,
      user: user.toSafeObject()
    });
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = req.body.password;

    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Valid email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      await AuditLog.create({
        action: 'USER_LOGIN_FAILED',
        resource: 'Auth',
        details: `Failed login attempt for ${email}`,
        ipAddress: req.ip,
        status: 'failure'
      });
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact an administrator.'
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    await AuditLog.create({
      user: user._id,
      action: 'USER_LOGIN',
      resource: 'Auth',
      details: `User ${email} logged in`,
      ipAddress: req.ip
    });

    const token = signToken(user._id);
    return res.status(200).json({
      success: true,
      token,
      user: user.toSafeObject()
    });
  } catch (error) {
    return next(error);
  }
};

const getProfile = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject()
  });
};

const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (req.body.name !== undefined) {
      const name = sanitizeString(req.body.name, 80);
      if (name.length < 2) {
        return res.status(400).json({ success: false, message: 'Name must be at least 2 characters.' });
      }
      user.name = name;
    }

    if (req.body.organization !== undefined) {
      user.organization = sanitizeString(req.body.organization, 100);
    }

    if (req.body.newPassword) {
      if (!req.body.currentPassword || !(await user.comparePassword(req.body.currentPassword))) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }
      if (!isStrongPassword(req.body.newPassword)) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters with at least one letter and one number.'
        });
      }
      user.password = req.body.newPassword;
    }

    await user.save();

    await AuditLog.create({
      user: user._id,
      action: 'PROFILE_UPDATED',
      resource: 'User',
      details: 'Updated profile details',
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject()
    });
  } catch (error) {
    return next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await AuditLog.create({
      user: req.user._id,
      action: 'USER_LOGOUT',
      resource: 'Auth',
      details: `User ${req.user.email} logged out`,
      ipAddress: req.ip
    });
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    return next(error);
  }
};

module.exports = { register, login, getProfile, updateProfile, logout };

