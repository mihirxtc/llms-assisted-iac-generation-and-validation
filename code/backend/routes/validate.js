const express = require('express');
const router = express.Router();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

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

  // Create a temporary directory
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iac-validate-'));
  const tfFile = path.join(tmpDir, 'main.tf');
  const tfLockDir = path.join(tmpDir, '.terraform');

  try {
    fs.writeFileSync(tfFile, code, 'utf8');

    // Run terraform validate (no init needed for syntax-only check with -json)
    const validateResult = await runCommand(`terraform validate -json`, tmpDir);
    const fmtResult = await runCommand(`terraform fmt -check -diff`, tmpDir);

    let validateJson = {};
    let valid = false;
    let validateOutput = '';
    const errors = [];

    try {
      validateJson = JSON.parse(validateResult.stdout);
      valid = validateJson.valid === true;
      validateOutput = validateResult.stdout;

      if (validateJson.diagnostics) {
        for (const diag of validateJson.diagnostics) {
          if (diag.severity === 'error') {
            errors.push(`[${diag.severity.toUpperCase()}] ${diag.summary}: ${diag.detail || ''}`);
          }
        }
      }
    } catch {
      // terraform validate may not support -json without init; fall back to stderr parsing
      valid = validateResult.code === 0;
      validateOutput = validateResult.stdout + validateResult.stderr;
      if (!valid) {
        errors.push(validateResult.stderr || 'Terraform validation failed');
      }
    }

    const fmtClean = fmtResult.code === 0;

    return res.json({
      valid,
      fmtClean,
      validateOutput,
      fmtDiff: fmtResult.stdout || '',
      errors,
    });
  } catch (err) {
    if (err.message && err.message.includes('not found')) {
      return res.status(503).json({
        error: 'Terraform CLI not found. Install it from https://terraform.io/downloads',
        detail: err.message,
      });
    }
    return res.status(500).json({ error: 'Validation failed', detail: err.message });
  } finally {
    // Cleanup temp dir
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
});

function runCommand(cmd, cwd) {
  return new Promise((resolve) => {
    exec(cmd, { cwd, timeout: 30000 }, (err, stdout, stderr) => {
      resolve({ code: err ? err.code || 1 : 0, stdout: stdout || '', stderr: stderr || '' });
    });
  });
}

module.exports = router;
