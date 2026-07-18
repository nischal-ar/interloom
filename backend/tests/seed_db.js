/**
 * Full Database Seed Script
 * --------------------------
 * Seeds realistic students, companies, and job listings.
 * Safe to run multiple times — skips already-existing records.
 *
 * Usage:
 *   node tests/seed_db.js
 */

import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/prisma.js';

const PASSWORD = 'password123';

// ─── Companies ────────────────────────────────────────────────────────────────
const COMPANIES = [
  {
    email: 'hr@technovate.io',
    companyName: 'Technovate Solutions',
    isApproved: true,
  },
  {
    email: 'careers@databridge.ai',
    companyName: 'DataBridge AI',
    isApproved: true,
  },
  {
    email: 'internships@cloudzap.com',
    companyName: 'CloudZap Technologies',
    isApproved: true,
  },
  {
    email: 'jobs@greenfintech.in',
    companyName: 'GreenFintech India',
    isApproved: true,
  },
  {
    email: 'talent@medivision.co',
    companyName: 'MediVision Health Tech',
    isApproved: false, // Pending approval - to demo that flow
  },
];

// ─── Students ─────────────────────────────────────────────────────────────────
const STUDENTS = [
  {
    email: 'aarav.mehta@iit.ac.in',
    name: 'Aarav Mehta',
    college: 'IIT Bombay',
    branch: 'CSE',
    graduationYear: 2025,
    cgpa: 9.4,
    skills: ['Python', 'Machine Learning', 'TensorFlow', 'SQL', 'Docker', 'React'],
    githubUrl: 'https://github.com/aarav-mehta',
    linkedinUrl: 'https://linkedin.com/in/aarav-mehta',
    resumeUrl: 'https://aarav.dev/resume.pdf',
    bio: 'Final year CSE student at IIT Bombay specializing in AI/ML. Published research on NLP.',
    isEmailVerified: true,
  },
  {
    email: 'priya.krishnan@nit.ac.in',
    name: 'Priya Krishnan',
    college: 'NIT Trichy',
    branch: 'IT',
    graduationYear: 2025,
    cgpa: 8.7,
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'CSS', 'TypeScript'],
    githubUrl: 'https://github.com/priya-k',
    linkedinUrl: 'https://linkedin.com/in/priya-krishnan',
    resumeUrl: 'https://priyak.me/resume.pdf',
    bio: 'Full-stack developer passionate about building scalable web applications.',
    isEmailVerified: true,
  },
  {
    email: 'rohan.das@vit.edu',
    name: 'Rohan Das',
    college: 'VIT Vellore',
    branch: 'CSE',
    graduationYear: 2026,
    cgpa: 8.1,
    skills: ['Python', 'Django', 'PostgreSQL', 'Docker', 'REST API'],
    githubUrl: 'https://github.com/rohan-das',
    linkedinUrl: '',
    resumeUrl: '',
    bio: 'Backend dev with a love for clean APIs and coffee.',
    isEmailVerified: true,
  },
  {
    email: 'sneha.pillai@bits.edu.in',
    name: 'Sneha Pillai',
    college: 'BITS Pilani',
    branch: 'ECE',
    graduationYear: 2025,
    cgpa: 8.9,
    skills: ['Embedded C', 'MATLAB', 'Verilog', 'PCB Design', 'Python'],
    githubUrl: 'https://github.com/sneha-p',
    linkedinUrl: 'https://linkedin.com/in/sneha-pillai',
    resumeUrl: 'https://snehapillai.in/cv.pdf',
    bio: 'Hardware meets software. Passionate about IoT and edge computing.',
    isEmailVerified: true,
  },
  {
    email: 'kiran.joshi@manipal.edu',
    name: 'Kiran Joshi',
    college: 'Manipal Institute of Technology',
    branch: 'CSE',
    graduationYear: 2026,
    cgpa: 7.8,
    skills: ['Java', 'Spring Boot', 'MySQL', 'AWS', 'Microservices'],
    githubUrl: 'https://github.com/kiran-j',
    linkedinUrl: 'https://linkedin.com/in/kiran-joshi',
    resumeUrl: '',
    bio: 'Java developer building microservices on AWS.',
    isEmailVerified: true,
  },
  {
    email: 'ananya.iyer@srm.edu.in',
    name: 'Ananya Iyer',
    college: 'SRM University',
    branch: 'IT',
    graduationYear: 2027,
    cgpa: 8.3,
    skills: ['Python', 'Data Analysis', 'Pandas', 'NumPy', 'Tableau', 'SQL'],
    githubUrl: 'https://github.com/ananya-iyer',
    linkedinUrl: 'https://linkedin.com/in/ananya-iyer',
    resumeUrl: 'https://ananya.in/resume.pdf',
    bio: 'Data science enthusiast who loves turning raw data into actionable insights.',
    isEmailVerified: true,
  },
  {
    email: 'dev.sharma@amity.edu',
    name: 'Dev Sharma',
    college: 'Amity University',
    branch: 'CE',
    graduationYear: 2025,
    cgpa: 7.2,
    skills: ['AutoCAD', 'STAAD Pro', 'Python', 'MS Project'],
    githubUrl: '',
    linkedinUrl: 'https://linkedin.com/in/dev-sharma',
    resumeUrl: '',
    bio: '',
    isEmailVerified: true,
  },
  {
    email: 'meera.nambiar@college.ac.in',
    name: 'Meera Nambiar',
    college: 'Christ University',
    branch: 'CSE',
    graduationYear: 2025,
    cgpa: 9.1,
    skills: ['Flutter', 'Dart', 'Firebase', 'React Native', 'UI/UX'],
    githubUrl: 'https://github.com/meera-n',
    linkedinUrl: 'https://linkedin.com/in/meera-nambiar',
    resumeUrl: 'https://meera.dev/resume.pdf',
    bio: 'Mobile-first developer building cross-platform apps with Flutter.',
    isEmailVerified: true,
  },
  {
    email: 'arjun.rawat@edu.in',
    name: 'Arjun Rawat',
    college: 'Thapar University',
    branch: 'EEE',
    graduationYear: 2026,
    cgpa: 7.5,
    skills: ['Python', 'SCADA', 'PLC Programming', 'Power Systems'],
    githubUrl: '',
    linkedinUrl: '',
    resumeUrl: '',
    bio: '',
    isEmailVerified: false, // Unverified — can't apply to jobs
  },
  {
    email: 'nisha.bose@lpu.edu.in',
    name: 'Nisha Bose',
    college: 'LPU',
    branch: 'CSE',
    graduationYear: 2025,
    cgpa: 8.0,
    skills: ['Cybersecurity', 'Networking', 'Linux', 'Python', 'Ethical Hacking'],
    githubUrl: 'https://github.com/nisha-bose',
    linkedinUrl: 'https://linkedin.com/in/nisha-bose',
    resumeUrl: 'https://nisha.in/resume.pdf',
    bio: 'Cybersecurity student with CEH certification. CTF enthusiast.',
    isEmailVerified: true,
  },
];

// ─── Listings factory (called after companies are seeded) ────────────────────
function buildListings(companies) {
  const technovate = companies.find((c) => c.companyName === 'Technovate Solutions');
  const databridge = companies.find((c) => c.companyName === 'DataBridge AI');
  const cloudzap = companies.find((c) => c.companyName === 'CloudZap Technologies');
  const greenfintech = companies.find((c) => c.companyName === 'GreenFintech India');
  const medivision = companies.find((c) => c.companyName === 'MediVision Health Tech');

  const future = (days) => new Date(Date.now() + days * 86400000);

  return [
    // Technovate
    {
      companyId: technovate.id,
      companyName: technovate.companyName,
      title: 'Full Stack Developer Intern',
      description: 'Work on building scalable web applications using React and Node.js. CSE/IT 2025 batch preferred.',
      requiredSkills: ['JavaScript', 'React', 'Node.js'],
      preferredSkills: ['TypeScript', 'MongoDB', 'Docker'],
      stipend: 20000,
      location: 'remote',
      applicationDeadline: future(30),
      maxApplicants: 5,
      status: 'active',
    },
    {
      companyId: technovate.id,
      companyName: technovate.companyName,
      title: 'DevOps Intern',
      description: 'Assist in CI/CD pipeline setup, cloud deployments, and container orchestration using Docker and AWS.',
      requiredSkills: ['Docker', 'AWS', 'Linux'],
      preferredSkills: ['Kubernetes', 'Python'],
      stipend: 18000,
      location: 'hybrid',
      applicationDeadline: future(25),
      maxApplicants: 3,
      status: 'active',
    },
    // DataBridge AI
    {
      companyId: databridge.id,
      companyName: databridge.companyName,
      title: 'Machine Learning Research Intern',
      description: 'Join our AI research team. Work on NLP and computer vision projects. CSE 2025/2026 batch. Strong Python and ML background required.',
      requiredSkills: ['Python', 'Machine Learning', 'TensorFlow'],
      preferredSkills: ['NLP', 'PyTorch', 'SQL'],
      stipend: 30000,
      location: 'remote',
      applicationDeadline: future(20),
      maxApplicants: 2,
      status: 'active',
    },
    {
      companyId: databridge.id,
      companyName: databridge.companyName,
      title: 'Data Analyst Intern',
      description: 'Analyze large datasets to generate business insights. Work with BI tools and Python. Open to all engineering branches.',
      requiredSkills: ['Python', 'SQL', 'Data Analysis'],
      preferredSkills: ['Tableau', 'Pandas', 'NumPy'],
      stipend: 15000,
      location: 'remote',
      applicationDeadline: future(35),
      maxApplicants: 10,
      status: 'active',
    },
    // CloudZap
    {
      companyId: cloudzap.id,
      companyName: cloudzap.companyName,
      title: 'Backend Developer Intern (Java)',
      description: 'Build robust microservices using Java Spring Boot. 2025/2026 CSE graduates preferred.',
      requiredSkills: ['Java', 'Spring Boot', 'MySQL'],
      preferredSkills: ['AWS', 'Microservices', 'Docker'],
      stipend: 22000,
      location: 'on-site',
      applicationDeadline: future(15),
      maxApplicants: 4,
      status: 'active',
    },
    {
      companyId: cloudzap.id,
      companyName: cloudzap.companyName,
      title: 'Mobile App Developer Intern',
      description: 'Develop and maintain cross-platform mobile applications using Flutter or React Native.',
      requiredSkills: ['Flutter', 'Dart'],
      preferredSkills: ['Firebase', 'React Native', 'UI/UX'],
      stipend: 18000,
      location: 'remote',
      applicationDeadline: future(28),
      maxApplicants: 3,
      status: 'active',
    },
    // GreenFintech
    {
      companyId: greenfintech.id,
      companyName: greenfintech.companyName,
      title: 'Cybersecurity Intern',
      description: 'Support our security team in penetration testing, vulnerability assessments, and security audits.',
      requiredSkills: ['Cybersecurity', 'Linux', 'Networking'],
      preferredSkills: ['Python', 'Ethical Hacking'],
      stipend: 16000,
      location: 'hybrid',
      applicationDeadline: future(21),
      maxApplicants: 2,
      status: 'active',
    },
    {
      companyId: greenfintech.id,
      companyName: greenfintech.companyName,
      title: 'Python Backend Intern',
      description: 'Build REST APIs with Django and PostgreSQL. Open to CSE/IT/ECE 2025/2026 batches.',
      requiredSkills: ['Python', 'Django', 'PostgreSQL'],
      preferredSkills: ['REST API', 'Docker'],
      stipend: 12000,
      location: 'remote',
      applicationDeadline: future(40),
      maxApplicants: 8,
      status: 'draft', // Not yet published
    },
    // MediVision (unapproved company — listings in draft)
    {
      companyId: medivision.id,
      companyName: medivision.companyName,
      title: 'Biotech Data Intern',
      description: 'Analyze clinical data and assist in health tech R&D projects.',
      requiredSkills: ['Python', 'Data Analysis', 'MATLAB'],
      preferredSkills: ['Pandas', 'SQL'],
      stipend: 10000,
      location: 'on-site',
      applicationDeadline: future(30),
      maxApplicants: 5,
      status: 'draft',
    },
  ];
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function run() {
  console.log('\n════════════════════════════════════════════════════════════════');
  console.log('             DATABASE SEED SCRIPT');
  console.log('════════════════════════════════════════════════════════════════\n');

  const hashedPwd = await bcrypt.hash(PASSWORD, 10);

  // ── Seed Companies ──────────────────────────────────────────────────────────
  console.log('📦 Seeding Companies...');
  const seededCompanies = [];
  for (const c of COMPANIES) {
    const existing = await prisma.company.findUnique({ where: { email: c.email } });
    if (existing) {
      console.log(`  ⏭  Skipped (exists): ${c.companyName}`);
      seededCompanies.push(existing);
    } else {
      const company = await prisma.company.create({
        data: { ...c, password: hashedPwd },
      });
      seededCompanies.push(company);
      console.log(`  ✅ Created: ${c.companyName} ${c.isApproved ? '(Approved)' : '(Pending Approval)'}`);
    }
  }

  // ── Seed Students ───────────────────────────────────────────────────────────
  console.log('\n👩‍🎓 Seeding Students...');
  for (const s of STUDENTS) {
    const existing = await prisma.student.findUnique({ where: { email: s.email } });
    if (existing) {
      console.log(`  ⏭  Skipped (exists): ${s.name}`);
    } else {
      await prisma.student.create({
        data: { ...s, password: hashedPwd },
      });
      const verifiedTag = s.isEmailVerified ? '✅' : '⚠️  (unverified)';
      console.log(`  ${verifiedTag} Created: ${s.name} | ${s.branch} | ${s.college} | CGPA ${s.cgpa}`);
    }
  }

  // ── Seed Listings ───────────────────────────────────────────────────────────
  console.log('\n📋 Seeding Job Listings...');
  const listings = buildListings(seededCompanies);
  for (const l of listings) {
    const existing = await prisma.listing.findFirst({
      where: { companyId: l.companyId, title: l.title },
    });
    if (existing) {
      console.log(`  ⏭  Skipped (exists): ${l.title} @ ${l.companyName}`);
    } else {
      await prisma.listing.create({ data: l });
      console.log(`  ✅ Created: [${l.status.toUpperCase()}] ${l.title} @ ${l.companyName} | ₹${l.stipend}/mo | Max: ${l.maxApplicants}`);
    }
  }

  // ── Summary ─────────────────────────────────────────────────────────────────
  const studentCount = await prisma.student.count();
  const companyCount = await prisma.company.count();
  const listingCount = await prisma.listing.count();
  const activeListings = await prisma.listing.count({ where: { status: 'active' } });

  console.log('\n════════════════════════════════════════════════════════════════');
  console.log('  SEED COMPLETE — DATABASE TOTALS');
  console.log('════════════════════════════════════════════════════════════════');
  console.log(`  👩‍🎓 Students   : ${studentCount}`);
  console.log(`  🏢 Companies  : ${companyCount}`);
  console.log(`  📋 Listings   : ${listingCount} total (${activeListings} active)`);
  console.log('\n  🔑 Login credentials for all seeded accounts:');
  console.log('     Password: password123');
  console.log('\n  Sample Student Logins:');
  STUDENTS.slice(0, 4).forEach((s) => {
    console.log(`     ${s.email}`);
  });
  console.log('\n  Sample Company Logins:');
  COMPANIES.slice(0, 3).forEach((c) => {
    console.log(`     ${c.email}`);
  });
  console.log('════════════════════════════════════════════════════════════════\n');

  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('Seed error:', err);
  prisma.$disconnect();
  process.exit(1);
});
