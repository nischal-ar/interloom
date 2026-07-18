/**
 * Matching Engine Verification Script
 * ------------------------------------
 * 1. Seeds test students and job listings directly into the DB
 * 2. Runs computeMatchScore() on every student × listing pair
 * 3. Prints a ranked score table for each listing
 *
 * Usage (backend is NOT required to be running):
 *   node tests/verify_matching.js
 *
 * Clean up after:
 *   node tests/verify_matching.js --clean
 */

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/prisma.js';
import { computeMatchScore } from '../src/services/matchingEngine.js';

const CLEAN_MODE = process.argv.includes('--clean');
const TAG = '[MATCH-TEST]'; // used to identify seeded data for cleanup

// ─── Test Students ────────────────────────────────────────────────────────────
const TEST_STUDENTS = [
  {
    email: `match-test-perfect@college.ac.in`,
    name: 'Arjun Sharma (Perfect Match)',
    college: 'IIT Delhi',
    branch: 'cse',
    graduationYear: 2025,
    cgpa: 9.2,
    skills: ['Python', 'Machine Learning', 'TensorFlow', 'SQL', 'Docker'],
    githubUrl: 'https://github.com/arjun',
    linkedinUrl: 'https://linkedin.com/in/arjun',
    resumeUrl: 'https://arjun.dev/resume.pdf',
    bio: 'AI/ML enthusiast with research experience.',
    isEmailVerified: true,
  },
  {
    email: `match-test-partial@college.ac.in`,
    name: 'Priya Nair (Partial Match)',
    college: 'NIT Trichy',
    branch: 'it',
    graduationYear: 2025,
    cgpa: 8.0,
    skills: ['Python', 'SQL', 'JavaScript'],
    githubUrl: 'https://github.com/priya',
    linkedinUrl: '',
    resumeUrl: '',
    bio: '',
    isEmailVerified: true,
  },
  {
    email: `match-test-minimal@college.ac.in`,
    name: 'Rahul Verma (Minimal Match)',
    college: 'VIT Vellore',
    branch: 'ece',
    graduationYear: 2026,
    cgpa: 7.1,
    skills: ['C++', 'MATLAB'],
    githubUrl: '',
    linkedinUrl: '',
    resumeUrl: '',
    bio: '',
    isEmailVerified: true,
  },
  {
    email: `match-test-incomplete@college.ac.in`,
    name: 'Sneha Das (Incomplete Profile)',
    college: '',
    branch: 'cse',
    graduationYear: null,
    cgpa: null,
    skills: ['Python', 'Machine Learning'],
    githubUrl: '',
    linkedinUrl: '',
    resumeUrl: '',
    bio: '',
    isEmailVerified: true,
  },
];

// ─── Test Listings ────────────────────────────────────────────────────────────
const TEST_LISTINGS = [
  {
    companyName: `${TAG} TechCorp`,
    title: 'ML Engineer Intern (CSE/IT, 2025 batch)',
    description: 'Looking for CSE/IT 2025 graduates with strong ML and Python skills.',
    requiredSkills: ['Python', 'Machine Learning', 'TensorFlow'],
    preferredSkills: ['Docker', 'SQL'],
    stipend: 25000,
    location: 'remote',
    applicationDeadline: new Date(Date.now() + 30 * 86400000),
    maxApplicants: 50,
    status: 'active',
  },
  {
    companyName: `${TAG} DataSoft`,
    title: 'Backend Developer Intern',
    description: 'Backend development role for any branch 2025/2026 batch students.',
    requiredSkills: ['Python', 'SQL'],
    preferredSkills: ['Docker', 'JavaScript'],
    stipend: 15000,
    location: 'hybrid',
    applicationDeadline: new Date(Date.now() + 30 * 86400000),
    maxApplicants: 30,
    status: 'active',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function printSeparator() {
  console.log('─'.repeat(70));
}

function padEnd(str, n) {
  return String(str).slice(0, n).padEnd(n);
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function run() {
  // ── Clean mode ──────────────────────────────────────────────────────────────
  if (CLEAN_MODE) {
    console.log('Cleaning test data...');
    const deleted = await prisma.student.deleteMany({
      where: { email: { endsWith: 'match-test%' } },
    });
    await prisma.listing.deleteMany({
      where: { companyName: { startsWith: TAG } },
    });
    console.log(`Cleanup complete.`);
    await prisma.$disconnect();
    return;
  }

  console.log('\n════════════════════════════════════════════════════════════════');
  console.log('          MATCHING ENGINE VERIFICATION');
  console.log('════════════════════════════════════════════════════════════════\n');

  // ── 1. Delete previous test data ────────────────────────────────────────────
  const testEmails = TEST_STUDENTS.map((s) => s.email);
  await prisma.student.deleteMany({ where: { email: { in: testEmails } } });
  await prisma.listing.deleteMany({ where: { companyName: { startsWith: TAG } } });

  // ── 2. Seed students ─────────────────────────────────────────────────────────
  const hashedPwd = await bcrypt.hash('test12345', 10);
  const students = [];
  for (const s of TEST_STUDENTS) {
    const student = await prisma.student.create({
      data: { ...s, password: hashedPwd },
    });
    students.push(student);
    console.log(`✅ Student seeded: ${s.name}`);
  }

  // ── 3. Seed a company and listings ──────────────────────────────────────────
  let seedCompany = await prisma.company.findUnique({
    where: { email: 'seed-company@internloom.com' },
  });
  const listings = [];
  for (const l of TEST_LISTINGS) {
    const listing = await prisma.listing.create({
      data: { ...l, companyId: seedCompany.id, companyName: l.companyName },
    });
    listings.push(listing);
    console.log(`✅ Listing seeded: ${l.title}`);
  }

  // ── 4. Run Matching Engine & print results ──────────────────────────────────
  console.log('\n');
  for (const listing of listings) {
    printSeparator();
    console.log(`📋 JOB: ${listing.title}`);
    console.log(`   Required Skills : ${listing.requiredSkills.join(', ')}`);
    console.log(`   Preferred Skills: ${listing.preferredSkills.join(', ')}`);
    printSeparator();

    const scored = students.map((student) => ({
      name: student.name,
      skills: student.skills,
      branch: student.branch,
      gradYear: student.graduationYear,
      profileFields: [
        student.name, student.college, student.branch, student.graduationYear,
        student.cgpa, student.skills?.length, student.githubUrl, student.linkedinUrl,
        student.resumeUrl, student.bio,
      ].filter(Boolean).length,
      score: computeMatchScore(student, listing),
    }));

    // Sort by score descending (same as the API)
    scored.sort((a, b) => b.score - a.score);

    console.log(
      `${padEnd('Rank', 5)}${padEnd('Student', 32)}${padEnd('Score', 7)}${padEnd('Branch', 7)}${padEnd('Grad Year', 10)}${padEnd('Profile %', 10)}Skills`
    );
    console.log('─'.repeat(90));

    scored.forEach((s, i) => {
      const profilePct = `${s.profileFields * 10}%`;
      console.log(
        `${padEnd(`#${i + 1}`, 5)}${padEnd(s.name, 32)}${padEnd(s.score, 7)}${padEnd(s.branch || '-', 7)}${padEnd(s.gradYear || '-', 10)}${padEnd(profilePct, 10)}[${s.skills.join(', ')}]`
      );
    });

    console.log('');
  }

  // ── 5. Score breakdown explanation ─────────────────────────────────────────
  printSeparator();
  console.log('SCORE BREAKDOWN EXPLANATION');
  printSeparator();
  console.log('Total Score = Skill Overlap (50) + Branch/Year Alignment (20) + Profile Completeness (20) + Recency (10)');
  console.log('');
  console.log('Skill Overlap: reqMatchRatio × 0.7 × 50 + prefMatchRatio × 0.3 × 50');
  console.log('Branch: 10pts if job mentions branch and student matches, 3pts mismatch');
  console.log('Grad Year: 10pts exact, 5pts ±1 year, 0pts otherwise');
  console.log('Profile Completeness: (filled fields / 10) × 20');
  console.log('Recency: 10pts if listing < 2 days old, linear decay to 0 at 30 days');
  console.log('');

  // ── 6. Detailed breakdown for first listing & top student ──────────────────
  const listing = listings[0];
  const student = students[0]; // Perfect match student
  const studentSkills = new Set(student.skills?.map((s) => s.toLowerCase().trim()) || []);
  const reqSkills = listing.requiredSkills || [];
  const prefSkills = listing.preferredSkills || [];
  const reqMatchedCount = reqSkills.filter((s) => studentSkills.has(s.toLowerCase().trim())).length;
  const prefMatchedCount = prefSkills.filter((s) => studentSkills.has(s.toLowerCase().trim())).length;
  const reqMatch = reqSkills.length > 0 ? reqMatchedCount / reqSkills.length : 1;
  const prefMatch = prefSkills.length > 0 ? prefMatchedCount / prefSkills.length : 1;
  const skillScore = (reqMatch * 0.7 + prefMatch * 0.3) * 50;
  const finalScore = computeMatchScore(student, listing);

  printSeparator();
  console.log(`DETAILED BREAKDOWN: "${student.name}" × "${listing.title}"`);
  printSeparator();
  console.log(`Required Skills matched  : ${reqMatchedCount}/${reqSkills.length} → ratio ${reqMatch.toFixed(2)} → ${(reqMatch * 0.7 * 50).toFixed(1)} pts`);
  console.log(`Preferred Skills matched : ${prefMatchedCount}/${prefSkills.length} → ratio ${prefMatch.toFixed(2)} → ${(prefMatch * 0.3 * 50).toFixed(1)} pts`);
  console.log(`Total Skill Score        : ${skillScore.toFixed(1)} / 50`);
  console.log(`Final Total Score        : ${finalScore} / 100`);
  printSeparator();
  console.log('\n✅ Matching Engine Verification Complete!\n');

  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('Script error:', err);
  prisma.$disconnect();
  process.exit(1);
});
