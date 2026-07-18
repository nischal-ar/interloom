/**
 * Race Condition Test — Bonus B
 * Tests that exactly 1 of 5 concurrent requests succeeds when a listing has 1 remaining slot.
 *
 * Usage:
 *   1. Start the backend: npm run dev
 *   2. Run: node tests/raceCondition.test.js
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000/api';

async function loginStudent(email, password) {
  const res = await fetch(`${BASE_URL}/auth/student/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return data.data?.accessToken;
}

async function applyToJob(token, listingId) {
  const res = await fetch(`${BASE_URL}/listings/${listingId}/apply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ coverLetter: 'Race condition test' }),
  });
  return { status: res.status, data: await res.json() };
}

async function registerAndVerifyStudent(index) {
  const email = `race-test-${index}-${Date.now()}@college.ac.in`;
  const password = 'password123';

  // Register
  const regRes = await fetch(`${BASE_URL}/auth/student/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!regRes.ok) throw new Error(`Registration failed for ${email}`);

  // Send OTP
  const otpSendRes = await fetch(`${BASE_URL}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (!otpSendRes.ok) throw new Error(`OTP send failed for ${email}`);

  // Fetch OTP directly from DB (test only)
  const { default: prisma } = await import('../src/config/prisma.js');
  const otpRecord = await prisma.oTP.findFirst({
    where: { email },
    orderBy: { createdAt: 'desc' },
  });

  // Verify OTP
  const verifyRes = await fetch(`${BASE_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp: otpRecord.otp }),
  });
  if (!verifyRes.ok) throw new Error(`OTP verify failed for ${email}`);

  const token = await loginStudent(email, password);
  return { email, token };
}

async function createTestListing(companyToken) {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const res = await fetch(`${BASE_URL}/company/listings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${companyToken}`,
    },
    body: JSON.stringify({
      title: 'Race Condition Test Job',
      description: 'This listing is used for race condition testing.',
      requiredSkills: ['JavaScript'],
      location: 'remote',
      applicationDeadline: tomorrow,
      maxApplicants: 1,
      status: 'active',
    }),
  });
  const data = await res.json();
  return data.data?.id;
}

async function run() {
  console.log('=== Race Condition Test ===\n');

  // Login as seed company
  const companyLoginRes = await fetch(`${BASE_URL}/auth/company/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'seed-company@internloom.com', password: 'password123' }),
  });
  const companyData = await companyLoginRes.json();
  const companyToken = companyData.data?.accessToken;
  if (!companyToken) {
    console.error('❌ Company login failed:', companyData);
    process.exit(1);
  }
  console.log('✅ Logged in as seed company');

  // Create a listing with maxApplicants = 1
  const listingId = await createTestListing(companyToken);
  if (!listingId) { console.error('❌ Failed to create listing'); process.exit(1); }
  console.log(`✅ Created listing: ${listingId} (maxApplicants = 1)\n`);

  // Register 5 students
  console.log('Registering 5 students...');
  const students = await Promise.all([0, 1, 2, 3, 4].map(registerAndVerifyStudent));
  console.log('✅ All 5 students registered & verified\n');

  // Fire 5 concurrent apply requests
  console.log('Firing 5 concurrent apply requests...');
  const results = await Promise.all(students.map((s) => applyToJob(s.token, listingId)));

  const successes = results.filter((r) => r.status === 201);
  const failures = results.filter((r) => r.status !== 201);

  console.log(`\nResults:`);
  results.forEach((r, i) => {
    console.log(`  Student ${i + 1}: HTTP ${r.status} — ${r.data.message}`);
  });

  console.log(`\n=== Summary ===`);
  console.log(`  ✅ Successes: ${successes.length} (expected 1)`);
  console.log(`  ❌ Failures: ${failures.length} (expected 4)`);

  if (successes.length === 1 && failures.length === 4) {
    console.log('\n🎉 PASS: Race condition handled correctly!');
    process.exit(0);
  } else {
    console.log('\n💥 FAIL: Race condition NOT handled correctly!');
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Test error:', err);
  process.exit(1);
});
