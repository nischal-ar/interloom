import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import bcrypt from 'bcryptjs';
import prisma from './src/config/prisma.js';
import { rateLimiter } from './src/middleware/rateLimiter.js';

// Routes
import authRoutes from './src/routes/auth.js';
import studentRoutes from './src/routes/student.js';
import listingsRoutes from './src/routes/listings.js';
import companyRoutes from './src/routes/company.js';
import notificationsRoutes from './src/routes/notifications.js';
import auditRoutes from './src/routes/audit.js';

const app = express();
const PORT = process.env.PORT || 5000;

// ── Global Middlewares ────────────────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));
app.use(express.json());
app.use(morgan('dev'));
app.use(rateLimiter);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/audit', auditRoutes);

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'InternLoom API is running', timestamp: new Date().toISOString() });
});

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

// ── Seed Demo Company ─────────────────────────────────────────────────────────
async function seedDemoCompany() {
  const SEED_EMAIL = 'seed-company@internloom.com';
  const SEED_PASSWORD = 'password123';

  const existing = await prisma.company.findUnique({ where: { email: SEED_EMAIL } });
  if (!existing) {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(SEED_PASSWORD, salt);
    await prisma.company.create({
      data: {
        email: SEED_EMAIL,
        password: hashed,
        companyName: 'InternLoom Demo Co.',
        isApproved: true,
      },
    });
    console.log(`[Seed] Demo company created: ${SEED_EMAIL} / ${SEED_PASSWORD}`);
  } else {
    // Ensure it is always approved
    if (!existing.isApproved) {
      await prisma.company.update({ where: { email: SEED_EMAIL }, data: { isApproved: true } });
    }
    console.log(`[Seed] Demo company already exists: ${SEED_EMAIL}`);
  }
}

// ── Start Server ──────────────────────────────────────────────────────────────
async function start() {
  try {
    await prisma.$connect();
    console.log('[DB] PostgreSQL connected via Prisma');
    await seedDemoCompany();
    app.listen(PORT, () => {
      console.log(`[Server] InternLoom API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[Startup Error]', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

start();
