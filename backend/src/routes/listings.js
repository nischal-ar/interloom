import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { computeMatchScore } from '../services/matchingEngine.js';
import { createAuditLog } from '../middleware/auditLogger.js';

const router = express.Router();

// ── GET /listings (Student: browse all active listings with match scores) ─────
router.get('/', authenticateToken, requireRole('student'), async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;
  const { search, location } = req.query;

  try {
    // Fetch student profile for match scoring
    const student = await prisma.student.findUnique({ where: { id: req.user.id } });

    const where = { status: 'active' };
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (location) where.location = location;

    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        include: { company: { select: { companyName: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.listing.count({ where }),
    ]);

    // Attach match scores and already-applied flag
    const appliedIds = new Set(
      (await prisma.application.findMany({
        where: { studentId: req.user.id },
        select: { listingId: true },
      })).map((a) => a.listingId)
    );

    const listingsWithScore = listings.map((listing) => ({
      ...listing,
      matchScore: computeMatchScore(student, listing),
      alreadyApplied: appliedIds.has(listing.id),
    }));

    // Sort by match score descending
    listingsWithScore.sort((a, b) => b.matchScore - a.matchScore);

    res.json({
      success: true,
      data: {
        listings: listingsWithScore,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /listings/:id (Student: single listing detail) ───────────────────────
router.get('/:id', authenticateToken, requireRole('student'), async (req, res) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.params.id },
      include: { company: { select: { companyName: true } } },
    });
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }

    const student = await prisma.student.findUnique({ where: { id: req.user.id } });
    const alreadyApplied = !!(await prisma.application.findFirst({
      where: { studentId: req.user.id, listingId: listing.id },
    }));

    res.json({
      success: true,
      data: {
        ...listing,
        matchScore: computeMatchScore(student, listing),
        alreadyApplied,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── POST /listings/:id/apply ─────────────────────────────────────────────────
router.post('/:id/apply', authenticateToken, requireRole('student'), async (req, res) => {
  const { coverLetter = '' } = req.body;

  try {
    const student = await prisma.student.findUnique({ where: { id: req.user.id } });

    // Guard: email must be verified
    if (!student.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'You must verify your email before applying to jobs',
      });
    }

    const listing = await prisma.listing.findUnique({ where: { id: req.params.id } });
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }
    if (listing.status !== 'active') {
      return res.status(400).json({ success: false, message: 'This listing is not accepting applications' });
    }

    // Race-condition safe: use FOR UPDATE raw query to lock the listing row inside transaction
    const application = await prisma.$transaction(async (tx) => {
      // Row-level lock using queryRaw
      const listings = await tx.$queryRaw`
        SELECT "applicantCount", "maxApplicants", status 
        FROM "Listing" 
        WHERE id = ${listing.id} 
        FOR UPDATE
      `;
      const freshListing = listings[0];
      if (!freshListing) {
        throw new Error('LISTING_NOT_FOUND');
      }

      if (freshListing.applicantCount >= freshListing.maxApplicants) {
        throw new Error('LISTING_FULL');
      }

      // Create application
      const app = await tx.application.create({
        data: {
          studentId: req.user.id,
          listingId: listing.id,
          coverLetter,
          matchScore: computeMatchScore(student, listing),
          status: 'submitted',
        },
      });

      // Increment applicant count; auto-close if cap reached
      const newCount = freshListing.applicantCount + 1;
      const newStatus = newCount >= freshListing.maxApplicants ? 'closed' : freshListing.status;
      await tx.listing.update({
        where: { id: listing.id },
        data: { applicantCount: newCount, status: newStatus },
      });

      return app;
    });

    // Notify student
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        userType: 'student',
        message: `You applied to "${listing.title}" at ${listing.companyName}.`,
      },
    });
    // Notify company
    await prisma.notification.create({
      data: {
        userId: listing.companyId,
        userType: 'company',
        message: `A new application was received for "${listing.title}".`,
      },
    });

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'student',
      action: 'POST',
      resource: 'Application',
      afterState: application,
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: application,
    });
  } catch (error) {
    if (error.message === 'LISTING_NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Listing not found' });
    }
    if (error.message === 'LISTING_FULL') {
      return res.status(400).json({ success: false, message: 'This listing has reached its maximum applicant cap' });
    }
    if (error.code === 'P2002') {
      return res.status(400).json({ success: false, message: 'You have already applied to this listing' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
