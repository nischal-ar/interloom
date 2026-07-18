import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { computeMatchScore } from '../services/matchingEngine.js';
import { createAuditLog } from '../middleware/auditLogger.js';

const router = express.Router();

// All company routes require authentication + company role
router.use(authenticateToken, requireRole('company'));

// ── GET /company/profile ─────────────────────────────────────────────────────
router.get('/profile', async (req, res) => {
  try {
    const company = await prisma.company.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, email: true, companyName: true, isApproved: true,
        createdAt: true, updatedAt: true,
      },
    });
    if (!company) return res.status(404).json({ success: false, message: 'Company not found' });
    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── POST /company/listings ───────────────────────────────────────────────────
router.post('/listings', async (req, res) => {
  const {
    title, description, requiredSkills, preferredSkills,
    stipend, location, applicationDeadline, maxApplicants, status,
  } = req.body;

  if (!title || !description || !requiredSkills?.length || !applicationDeadline || !maxApplicants) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  try {
    const company = await prisma.company.findUnique({ where: { id: req.user.id } });

    const listing = await prisma.listing.create({
      data: {
        companyId: req.user.id,
        companyName: company.companyName,
        title,
        description,
        requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
        preferredSkills: Array.isArray(preferredSkills) ? preferredSkills : [],
        stipend: stipend ? parseInt(stipend) : null,
        location: location || 'remote',
        applicationDeadline: new Date(applicationDeadline),
        maxApplicants: parseInt(maxApplicants),
        status: status || 'draft',
      },
    });

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'company',
      action: 'POST',
      resource: 'Listing',
      afterState: listing,
    });

    res.status(201).json({
      success: true,
      message: 'Listing created successfully',
      data: listing,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /company/listings ────────────────────────────────────────────────────
router.get('/listings', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where: { companyId: req.user.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.listing.count({ where: { companyId: req.user.id } }),
    ]);

    res.json({
      success: true,
      data: {
        listings,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── PUT /company/listings/:id ────────────────────────────────────────────────
router.put('/listings/:id', async (req, res) => {
  try {
    const existing = await prisma.listing.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (existing.companyId !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });

    const {
      title, description, requiredSkills, preferredSkills,
      stipend, location, applicationDeadline, maxApplicants, status,
    } = req.body;

    // Enforce status transition rules: draft→active→closed only; no manual closed→active
    if (status && status !== existing.status) {
      const valid = {
        draft: ['active'],
        active: ['closed'],
        closed: [],
      };
      if (!valid[existing.status]?.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition: "${existing.status}" → "${status}"`,
        });
      }
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (requiredSkills !== undefined) updateData.requiredSkills = requiredSkills;
    if (preferredSkills !== undefined) updateData.preferredSkills = preferredSkills;
    if (stipend !== undefined) updateData.stipend = stipend ? parseInt(stipend) : null;
    if (location !== undefined) updateData.location = location;
    if (applicationDeadline !== undefined) updateData.applicationDeadline = new Date(applicationDeadline);
    if (maxApplicants !== undefined) updateData.maxApplicants = parseInt(maxApplicants);
    if (status !== undefined) updateData.status = status;

    const updated = await prisma.listing.update({ where: { id: req.params.id }, data: updateData });

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'company',
      action: 'PUT',
      resource: 'Listing',
      beforeState: existing,
      afterState: updated,
    });

    res.json({ success: true, message: 'Listing updated', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /company/listings/:id/applicants ─────────────────────────────────────
router.get('/listings/:id/applicants', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const listing = await prisma.listing.findUnique({ where: { id: req.params.id } });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.companyId !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });

    const [applicants, total] = await Promise.all([
      prisma.application.findMany({
        where: { listingId: req.params.id },
        include: {
          student: {
            select: {
              id: true, name: true, email: true, college: true, branch: true,
              graduationYear: true, cgpa: true, skills: true, githubUrl: true,
              linkedinUrl: true, resumeUrl: true, bio: true,
            },
          },
        },
        orderBy: { matchScore: 'desc' },
        skip,
        take: limit,
      }),
      prisma.application.count({ where: { listingId: req.params.id } }),
    ]);

    // Recompute match scores live
    const applicantsWithScores = applicants.map((app) => ({
      ...app,
      matchScore: computeMatchScore(app.student, listing),
    }));

    res.json({
      success: true,
      data: {
        applicants: applicantsWithScores,
        listing: { id: listing.id, title: listing.title },
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── PATCH /company/applications/:id/status ───────────────────────────────────
router.patch('/applications/:id/status', async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['submitted', 'under review', 'shortlisted', 'rejected', 'offer extended'];

  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Valid statuses: ${validStatuses.join(', ')}`,
    });
  }

  try {
    const application = await prisma.application.findUnique({
      where: { id: req.params.id },
      include: { listing: true },
    });
    if (!application) return res.status(404).json({ success: false, message: 'Application not found' });
    if (application.listing.companyId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const before = { ...application };
    const updated = await prisma.application.update({
      where: { id: req.params.id },
      data: { status },
    });

    // Notify student
    await prisma.notification.create({
      data: {
        userId: application.studentId,
        userType: 'student',
        message: `Your application to "${application.listing.title}" is now "${status}".`,
      },
    });

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'company',
      action: 'PATCH',
      resource: 'Application',
      beforeState: before,
      afterState: updated,
    });

    res.json({ success: true, message: 'Status updated', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── PATCH /company/listings/:id/applications/bulk-status ─────────────────────
router.patch('/listings/:id/applications/bulk-status', async (req, res) => {
  const { fromStatus, toStatus, olderThanDays } = req.body;

  try {
    const listing = await prisma.listing.findUnique({ where: { id: req.params.id } });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.companyId !== req.user.id) return res.status(403).json({ success: false, message: 'Forbidden' });

    const where = { listingId: req.params.id };
    if (fromStatus) where.status = fromStatus;
    if (olderThanDays) {
      where.createdAt = {
        lt: new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000),
      };
    }

    const result = await prisma.application.updateMany({ where, data: { status: toStatus } });

    // Notify affected students
    const affected = await prisma.application.findMany({
      where: { listingId: req.params.id, status: toStatus },
      select: { studentId: true },
    });

    for (const { studentId } of affected) {
      await prisma.notification.create({
        data: {
          userId: studentId,
          userType: 'student',
          message: `Your application to "${listing.title}" has been updated to "${toStatus}".`,
        },
      });
    }

    res.json({
      success: true,
      message: `Bulk update applied to ${result.count} application(s)`,
      data: { updatedCount: result.count },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
