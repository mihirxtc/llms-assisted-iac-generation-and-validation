const express = require('express');
const router = express.Router();
const { evaluateCode } = require('../utils/evaluator');

/**
 * POST /api/analyze
 * Body: { code: string, validationResult?: { valid: bool, fmtClean: bool } }
 * Returns: { score: number, grade: string, issues: [], passed: [], registryHints: [] }
 */
router.post('/', (req, res) => {
  const { code, validationResult } = req.body;
  if (!code || typeof code !== 'string' || code.trim() === '') {
    return res.status(400).json({ error: 'code is required' });
  }

  const evaluation = evaluateCode(code);

  // Add validation points (25 pts) if provided
  let validationScore = 0;
  if (validationResult) {
    if (validationResult.valid) validationScore += 25;
    if (validationResult.fmtClean) {
      // fmt was already counted in static (10 pts), so we don't double-count
    }
  }

  const totalScore = Math.min(evaluation.staticScore + validationScore, 100);

  let grade;
  if (totalScore >= 90) grade = 'A';
  else if (totalScore >= 75) grade = 'B';
  else if (totalScore >= 60) grade = 'C';
  else if (totalScore >= 45) grade = 'D';
  else grade = 'F';

  return res.json({
    score: totalScore,
    staticScore: evaluation.staticScore,
    validationScore,
    grade,
    issues: evaluation.issues,
    passed: evaluation.passed,
    registryHints: evaluation.registryHints,
    resourceTypes: evaluation.resourceTypes,
    summary: buildSummary(totalScore, evaluation.issues),
  });
});

function buildSummary(score, issues) {
  if (score >= 85) return 'Excellent — this code meets most best practices and is close to production-ready.';
  if (score >= 70) return 'Good — minor improvements needed before production use.';
  if (score >= 50) return 'Fair — several best practice violations detected. Review issues before deploying.';
  return 'Poor — significant issues found. This code needs substantial improvement before it can be trusted in production.';
}

module.exports = router;
