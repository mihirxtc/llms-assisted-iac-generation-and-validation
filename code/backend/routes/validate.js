const express = require('express');
const router = express.Router();
const { validateTerraform, fmtCheck } = require('../utils/terraformUtils');

/**
 * POST /api/validate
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
    return res.status(500).json({ error: 'Validation failed', detail: err.message });
  }
});

module.exports = router;
