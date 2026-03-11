const express = require('express');
const router = express.Router();
const { validateTerraform, fmtCheck } = require('../utils/terraformUtils');

/**
 * POST /api/validate
 * Body: { code: string }
 * Returns: { valid: bool, fmtClean: bool, output: string, errors: string[] }
 */
router.post('/', async (req, res) => {
  const { code } = req.body;
  if (!code || typeof code !== 'string' || code.trim() === '') {
    return res.status(400).json({ error: 'code is required' });
  }

  try {
    const valResult = await validateTerraform(code);
    const fmtResult = await fmtCheck(code);

    return res.json({
      valid: valResult.valid,
      fmtClean: fmtResult.clean,
      validateOutput: valResult.output,
      fmtDiff: fmtResult.diff,
      errors: valResult.errors,
    });
  } catch (err) {
    if (err.message && err.message.includes('not found')) {
      return res.status(503).json({
        error: 'Terraform CLI not found. Install it from https://terraform.io/downloads',
        detail: err.message,
      });
    }
    return res.status(500).json({ error: 'Validation failed', detail: err.message });
  }
});

module.exports = router;

module.exports = router;
