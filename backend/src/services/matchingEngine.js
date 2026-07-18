/**
 * Calculates the match score (0-100) between a student and a job listing.
 */
export function computeMatchScore(student, listing) {
  if (!student || !listing) return 0;

  // ── 1. Skill Overlap (50%) ────────────────────────────────────────────────
  let skillScore = 0;
  const studentSkills = new Set(student.skills?.map((s) => s.toLowerCase().trim()) || []);

  // Required skills overlap (70% of skill score = 35 points)
  const reqSkills = listing.requiredSkills || [];
  let reqMatch = 1.0;
  if (reqSkills.length > 0) {
    const reqMatchedCount = reqSkills.filter((s) => studentSkills.has(s.toLowerCase().trim())).length;
    reqMatch = reqMatchedCount / reqSkills.length;
  }

  // Preferred skills overlap (30% of skill score = 15 points)
  const prefSkills = listing.preferredSkills || [];
  let prefMatch = 1.0;
  if (prefSkills.length > 0) {
    const prefMatchedCount = prefSkills.filter((s) => studentSkills.has(s.toLowerCase().trim())).length;
    prefMatch = prefMatchedCount / prefSkills.length;
  }

  skillScore = (reqMatch * 0.7 + prefMatch * 0.3) * 50;

  // ── 2. Branch & Grad Year Alignment (20%) ─────────────────────────────────
  let branchScore = 10; // Default to 10 points if no branch restriction detected
  let gradYearScore = 10; // Default to 10 points if no grad year restriction detected

  const searchText = `${listing.title} ${listing.description}`.toLowerCase();
  
  // Branch heuristic
  const branches = ['cse', 'ece', 'eee', 'me', 'ce', 'it', 'chemical', 'biotech'];
  const studentBranch = student.branch?.toLowerCase().trim();
  
  // Find which branches are mentioned in the job post
  const mentionedBranches = branches.filter((b) => searchText.includes(b));
  if (mentionedBranches.length > 0) {
    if (studentBranch && mentionedBranches.includes(studentBranch)) {
      branchScore = 10;
    } else {
      branchScore = 3; // Lower score if they don't match, but not excluded
    }
  }

  // Graduation year heuristic
  const years = [2024, 2025, 2026, 2027, 2028];
  const studentYear = student.graduationYear;
  const mentionedYears = years.filter((y) => searchText.includes(String(y)));
  if (mentionedYears.length > 0) {
    if (studentYear && mentionedYears.includes(studentYear)) {
      gradYearScore = 10;
    } else if (studentYear && mentionedYears.some((y) => Math.abs(y - studentYear) === 1)) {
      gradYearScore = 5; // Close match
    } else {
      gradYearScore = 0; // Poor match
    }
  }

  const alignmentScore = branchScore + gradYearScore;

  // ── 3. Profile Completeness (20%) ─────────────────────────────────────────
  // Calculate completeness score (we will compute it using the student properties)
  let completeness = 0;
  if (student.name?.trim()) completeness += 10;
  if (student.college?.trim()) completeness += 10;
  if (student.branch?.trim()) completeness += 10;
  if (student.graduationYear) completeness += 10;
  if (student.cgpa !== null && student.cgpa !== undefined) completeness += 10;
  if (student.skills?.length > 0) completeness += 10;
  if (student.githubUrl?.trim()) completeness += 10;
  if (student.linkedinUrl?.trim()) completeness += 10;
  if (student.resumeUrl?.trim()) completeness += 10;
  if (student.bio?.trim()) completeness += 10;

  const completenessScore = completeness * 0.2;

  // ── 4. Recency of Listing (10%) ───────────────────────────────────────────
  let recencyScore = 10;
  const createdAt = listing.createdAt ? new Date(listing.createdAt) : new Date();
  const ageInDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);

  if (ageInDays <= 2) {
    recencyScore = 10;
  } else if (ageInDays >= 30) {
    recencyScore = 0;
  } else {
    // Linear decay between 2 days and 30 days
    recencyScore = 10 * (1 - (ageInDays - 2) / 28);
  }

  const totalScore = Math.round(skillScore + alignmentScore + completenessScore + recencyScore);
  return Math.max(0, Math.min(100, totalScore));
}
