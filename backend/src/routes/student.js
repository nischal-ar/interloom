import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { createAuditLog } from '../middleware/auditLogger.js';

const router = express.Router();

// All student routes require authentication + student role
router.use(authenticateToken, requireRole('student'));

// ── GET /student/profile ─────────────────────────────────────────────────────
router.get('/profile', async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        college: true,
        branch: true,
        graduationYear: true,
        cgpa: true,
        skills: true,
        githubUrl: true,
        linkedinUrl: true,
        resumeUrl: true,
        bio: true,
        isEmailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Compute completeness score
    let score = 0;
    if (student.name?.trim()) score += 10;
    if (student.college?.trim()) score += 10;
    if (student.branch?.trim()) score += 10;
    if (student.graduationYear) score += 10;
    if (student.cgpa !== null && student.cgpa !== undefined) score += 10;
    if (student.skills?.length > 0) score += 10;
    if (student.githubUrl?.trim()) score += 10;
    if (student.linkedinUrl?.trim()) score += 10;
    if (student.resumeUrl?.trim()) score += 10;
    if (student.bio?.trim()) score += 10;

    res.json({
      success: true,
      data: { ...student, completenessScore: score },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── PUT /student/profile ─────────────────────────────────────────────────────
router.put('/profile', async (req, res) => {
  const {
    name, email, college, branch, graduationYear,
    cgpa, skills, githubUrl, linkedinUrl, resumeUrl, bio,
  } = req.body;

  try {
    const before = await prisma.student.findUnique({
      where: { id: req.user.id },
    });

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (college !== undefined) updateData.college = college;
    if (branch !== undefined) updateData.branch = branch;
    if (graduationYear !== undefined) updateData.graduationYear = graduationYear ? parseInt(graduationYear) : null;
    if (cgpa !== undefined) updateData.cgpa = cgpa ? parseFloat(cgpa) : null;
    if (skills !== undefined) updateData.skills = Array.isArray(skills) ? skills : [];
    if (githubUrl !== undefined) updateData.githubUrl = githubUrl;
    if (linkedinUrl !== undefined) updateData.linkedinUrl = linkedinUrl;
    if (resumeUrl !== undefined) updateData.resumeUrl = resumeUrl;
    if (bio !== undefined) updateData.bio = bio;

    // If email changed, mark as unverified
    if (email && email.toLowerCase() !== before.email) {
      const existing = await prisma.student.findUnique({ where: { email: email.toLowerCase() } });
      if (existing && existing.id !== req.user.id) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      updateData.email = email.toLowerCase();
      updateData.isEmailVerified = false;
    }

    const updated = await prisma.student.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true, email: true, name: true, college: true, branch: true,
        graduationYear: true, cgpa: true, skills: true, githubUrl: true,
        linkedinUrl: true, resumeUrl: true, bio: true, isEmailVerified: true,
        createdAt: true, updatedAt: true,
      },
    });

    // Compute completeness score
    let score = 0;
    if (updated.name?.trim()) score += 10;
    if (updated.college?.trim()) score += 10;
    if (updated.branch?.trim()) score += 10;
    if (updated.graduationYear) score += 10;
    if (updated.cgpa !== null && updated.cgpa !== undefined) score += 10;
    if (updated.skills?.length > 0) score += 10;
    if (updated.githubUrl?.trim()) score += 10;
    if (updated.linkedinUrl?.trim()) score += 10;
    if (updated.resumeUrl?.trim()) score += 10;
    if (updated.bio?.trim()) score += 10;

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'student',
      action: 'PUT',
      resource: 'Student',
      beforeState: before,
      afterState: updated,
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { ...updated, completenessScore: score },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── DELETE /student/profile ──────────────────────────────────────────────────
router.delete('/profile', async (req, res) => {
  try {
    // Prevent deletion if there are pending applications
    const activeApps = await prisma.application.count({
      where: {
        studentId: req.user.id,
        status: { in: ['submitted', 'under review', 'shortlisted'] },
      },
    });

    if (activeApps > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete profile: ${activeApps} active application(s) exist. Withdraw them first.`,
      });
    }

    const before = await prisma.student.findUnique({ where: { id: req.user.id } });
    await prisma.student.delete({ where: { id: req.user.id } });

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'student',
      action: 'DELETE',
      resource: 'Student',
      beforeState: before,
    });

    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /student/applications ────────────────────────────────────────────────
router.get('/applications', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  try {
    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where: { studentId: req.user.id },
        include: {
          listing: {
            select: {
              id: true,
              title: true,
              companyName: true,
              location: true,
              status: true,
              company: { select: { companyName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.application.count({ where: { studentId: req.user.id } }),
    ]);

    res.json({
      success: true,
      data: {
        applications,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── DELETE /student/applications/:id (Withdraw) ──────────────────────────────
router.delete('/applications/:id', async (req, res) => {
  try {
    const application = await prisma.application.findUnique({
      where: { id: req.params.id },
      include: { listing: true },
    });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }
    if (application.studentId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (application.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Only applications in "submitted" status can be withdrawn',
      });
    }

    await prisma.application.delete({ where: { id: req.params.id } });

    // Decrement applicant count and re-open if auto-closed
    const listing = await prisma.listing.findUnique({ where: { id: application.listingId } });
    const newCount = Math.max(0, listing.applicantCount - 1);
    const newStatus =
      listing.status === 'closed' && newCount < listing.maxApplicants ? 'active' : listing.status;

    await prisma.listing.update({
      where: { id: application.listingId },
      data: { applicantCount: newCount, status: newStatus },
    });

    // Notify student
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        userType: 'student',
        message: `Your application to "${listing.title}" has been withdrawn.`,
      },
    });

    await createAuditLog({
      actorId: req.user.id,
      actorType: 'student',
      action: 'DELETE',
      resource: 'Application',
      beforeState: application,
    });

    res.json({ success: true, message: 'Application withdrawn successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
