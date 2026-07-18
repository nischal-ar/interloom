import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { createAuditLog } from '../middleware/auditLogger.js';
import { sendOTPEmail } from '../services/emailService.js';

const router = express.Router();

// Helper to generate access and refresh tokens
function generateTokens(payload) {
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
}

// ── Student Registration ────────────────────────────────────────────────────
router.post('/student/register', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  // Validate college email domain at API level
  const allowedDomains = ['.edu', '.ac.in', '.edu.in'];
  const blockedDomains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];
  const lowerEmail = email.toLowerCase();
  
  if (blockedDomains.some((d) => lowerEmail.endsWith('@' + d))) {
    return res.status(400).json({ success: false, message: 'Personal email domains are not allowed' });
  }
  const valid = allowedDomains.some((d) => lowerEmail.includes(d));
  if (!valid) {
    return res.status(400).json({ success: false, message: 'Please use a valid college email (.edu or .ac.in)' });
  }

  try {
    const existing = await prisma.student.findUnique({ where: { email: lowerEmail } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Student account already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const student = await prisma.student.create({
      data: {
        email: lowerEmail,
        password: hashedPassword,
      },
    });

    // Generate 6-digit OTP
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    // Delete any existing OTPs for this email
    await prisma.oTP.deleteMany({ where: { email: lowerEmail } });

    // Save to database
    await prisma.oTP.create({
      data: {
        email: lowerEmail,
        otp: otpCode,
        expiresAt,
      },
    });

    // Send email
    await sendOTPEmail(lowerEmail, otpCode);

    await createAuditLog({
      actorId: student.id,
      actorType: 'student',
      action: 'POST',
      resource: 'Student',
      afterState: { id: student.id, email: student.email },
    });

    res.status(201).json({
      success: true,
      message: 'Student registered successfully. Verification OTP sent.',
      data: { id: student.id, email: student.email },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Student Login ───────────────────────────────────────────────────────────
router.post('/student/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  try {
    const student = await prisma.student.findUnique({ where: { email: email.toLowerCase() } });
    if (!student) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens({
      id: student.id,
      email: student.email,
      role: 'student',
    });

    // Remove password before returning
    const { password: _, ...userWithoutPassword } = student;

    res.json({
      success: true,
      message: 'Logged in successfully',
      data: {
        accessToken,
        refreshToken,
        user: userWithoutPassword,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Company Registration ────────────────────────────────────────────────────
router.post('/company/register', async (req, res) => {
  const { companyName, email, password } = req.body;
  if (!companyName || !email || !password) {
    return res.status(400).json({ success: false, message: 'All fields are required' });
  }

  try {
    const existing = await prisma.company.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Company account already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const company = await prisma.company.create({
      data: {
        companyName,
        email: email.toLowerCase(),
        password: hashedPassword,
        isApproved: false, // Must be approved by admin (seeded is true)
      },
    });

    await createAuditLog({
      actorId: company.id,
      actorType: 'company',
      action: 'POST',
      resource: 'Company',
      afterState: { id: company.id, email: company.email, companyName: company.companyName },
    });

    res.status(201).json({
      success: true,
      message: 'Company registered successfully. Pending admin approval.',
      data: { id: company.id, email: company.email },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Company Login ───────────────────────────────────────────────────────────
router.post('/company/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  try {
    const company = await prisma.company.findUnique({ where: { email: email.toLowerCase() } });
    if (!company) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, company.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens({
      id: company.id,
      email: company.email,
      role: 'company',
    });

    const { password: _, ...companyWithoutPassword } = company;

    res.json({
      success: true,
      message: 'Logged in successfully',
      data: {
        accessToken,
        refreshToken,
        user: companyWithoutPassword,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Send OTP ────────────────────────────────────────────────────────────────
router.post('/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  const lowerEmail = email.toLowerCase();
  const otpCode = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

  try {
    // Delete any existing OTPs for this email first
    await prisma.oTP.deleteMany({ where: { email: lowerEmail } });

    // Save new OTP
    await prisma.oTP.create({
      data: {
        email: lowerEmail,
        otp: otpCode,
        expiresAt,
      },
    });

    console.log(`[OTP] Sent to ${lowerEmail}: ${otpCode}`);

    // Send email
    await sendOTPEmail(lowerEmail, otpCode);

    res.json({
      success: true,
      message: 'OTP sent successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Resend OTP ──────────────────────────────────────────────────────────────
router.post('/resend-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required' });
  }

  const lowerEmail = email.toLowerCase();
  const otpCode = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

  try {
    // Delete any existing OTPs for this email first
    await prisma.oTP.deleteMany({ where: { email: lowerEmail } });

    // Save new OTP
    await prisma.oTP.create({
      data: {
        email: lowerEmail,
        otp: otpCode,
        expiresAt,
      },
    });

    console.log(`[OTP Resend] Sent to ${lowerEmail}: ${otpCode}`);

    // Send email
    await sendOTPEmail(lowerEmail, otpCode);

    res.json({
      success: true,
      message: 'OTP resent successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Verify OTP ──────────────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ success: false, message: 'Email and OTP are required' });
  }

  try {
    const record = await prisma.oTP.findFirst({
      where: {
        email: email.toLowerCase(),
        otp: String(otp),
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Set email verified in student
    const student = await prisma.student.update({
      where: { email: email.toLowerCase() },
      data: { isEmailVerified: true },
    });

    // Delete used OTP
    await prisma.oTP.deleteMany({ where: { email: email.toLowerCase() } });

    await createAuditLog({
      actorId: student.id,
      actorType: 'student',
      action: 'PATCH',
      resource: 'Student',
      message: 'Email verified',
    });

    res.json({
      success: true,
      message: 'Email verified successfully',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Token Refresh ───────────────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ success: false, message: 'Refresh token is required' });
  }

  try {
    jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ success: false, message: 'Invalid refresh token' });
      }

      // Issue new access token
      const accessToken = jwt.sign(
        { id: decoded.id, email: decoded.email, role: decoded.role },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      res.json({
        success: true,
        data: { accessToken },
      });
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── Logout ──────────────────────────────────────────────────────────────────
router.post('/logout', (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

export default router;
