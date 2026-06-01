const express = require('express');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/email');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ message: errors.array()[0].msg });
  }
  next();
};

// POST /api/auth/register
router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain uppercase, lowercase, and a number'),
  ],
  validate,
  async (req, res) => {
    const { name, email, password } = req.body;
    try {
      const existing = await User.findOne({ email });
      if (existing) return res.status(409).json({ message: 'Email already in use' });

      const user = new User({ name, email, password });
      const verificationToken = user.generateEmailVerificationToken();
      await user.save();

      try {
        await sendVerificationEmail(email, verificationToken);
      } catch {
        // non-fatal — user can request resend
      }

      res.status(201).json({ message: 'Registration successful. Please check your email to verify your account.' });
    } catch (err) {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    try {
      const user = await User.findOne({ email }).select('+password');
      if (!user) return res.status(401).json({ message: 'Invalid email or password' });

      if (user.isLocked) {
        return res.status(423).json({ message: 'Account locked due to too many failed attempts. Try again in 15 minutes.' });
      }

      const valid = await user.comparePassword(password);
      if (!valid) {
        await user.incrementLoginAttempts();
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Reset attempts on success
      if (user.loginAttempts > 0) {
        await user.updateOne({ $set: { loginAttempts: 0 }, $unset: { lockUntil: 1 } });
      }

      const accessToken = signAccessToken(user._id);
      const refreshToken = signRefreshToken(user._id);

      user.refreshTokens.push({ token: refreshToken });
      // Keep at most 5 refresh tokens per user (multi-device)
      if (user.refreshTokens.length > 5) {
        user.refreshTokens = user.refreshTokens.slice(-5);
      }
      await user.save();

      res.json({
        accessToken,
        refreshToken,
        user: { id: user._id, name: user.name, email: user.email, isVerified: user.isVerified },
      });
    } catch {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: 'Refresh token required' });

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.findById(decoded.sub);
    if (!user) return res.status(401).json({ message: 'Invalid token' });

    const tokenEntry = user.refreshTokens.find((t) => t.token === refreshToken);
    if (!tokenEntry) return res.status(401).json({ message: 'Refresh token revoked' });

    // Rotate refresh token
    user.refreshTokens = user.refreshTokens.filter((t) => t.token !== refreshToken);
    const newRefreshToken = signRefreshToken(user._id);
    user.refreshTokens.push({ token: newRefreshToken });
    await user.save();

    const accessToken = signAccessToken(user._id);
    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch {
    res.status(401).json({ message: 'Invalid or expired refresh token' });
  }
});

// POST /api/auth/logout
router.post('/logout', protect, async (req, res) => {
  const { refreshToken } = req.body;
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { refreshTokens: { token: refreshToken } },
    });
    res.json({ message: 'Logged out successfully' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/auth/verify-email?token=...
router.get('/verify-email', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).json({ message: 'Token required' });

  const hashed = crypto.createHash('sha256').update(token).digest('hex');
  try {
    const user = await User.findOne({
      emailVerificationToken: hashed,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ message: 'Invalid or expired verification token' });

    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', authLimiter, async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user || user.isVerified) {
      // Avoid user enumeration
      return res.json({ message: 'If that email exists and is unverified, a new link has been sent.' });
    }

    const token = user.generateEmailVerificationToken();
    await user.save();
    await sendVerificationEmail(email, token);
    res.json({ message: 'If that email exists and is unverified, a new link has been sent.' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', authLimiter, [body('email').isEmail().normalizeEmail()], validate, async (req, res) => {
  const { email } = req.body;
  try {
    const user = await User.findOne({ email });
    // Always return success to prevent enumeration
    if (user) {
      const token = user.generatePasswordResetToken();
      await user.save();
      try {
        await sendPasswordResetEmail(email, token);
      } catch {
        // non-fatal
      }
    }
    res.json({ message: 'If that email is registered, a password reset link has been sent.' });
  } catch {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  [
    body('token').notEmpty(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain uppercase, lowercase, and a number'),
  ],
  validate,
  async (req, res) => {
    const { token, password } = req.body;
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    try {
      const user = await User.findOne({
        passwordResetToken: hashed,
        passwordResetExpires: { $gt: Date.now() },
      });

      if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' });

      user.password = password;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      user.refreshTokens = []; // invalidate all sessions
      await user.save();

      res.json({ message: 'Password reset successful. Please log in with your new password.' });
    } catch {
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  const { _id, name, email, isVerified, createdAt } = req.user;
  res.json({ user: { id: _id, name, email, isVerified, createdAt } });
});

module.exports = router;
