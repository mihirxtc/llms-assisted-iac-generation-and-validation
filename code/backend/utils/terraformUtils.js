const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const TF_CACHE_DIR = path.join(os.homedir(), '.terraform.d', 'plugin-cache');

/**
 * Executes a shell command and returns a promise.
 */
function runCommand(cmd, cwd) {
  return new Promise((resolve) => {
    const env = { 
      ...process.env, 
      TF_PLUGIN_CACHE_DIR: TF_CACHE_DIR,
      TF_IN_AUTOMATION: 'true' 
    };
    exec(cmd, { cwd, env, timeout: 60000 }, (err, stdout, stderr) => {
      resolve({ 
        code: err ? err.code || 1 : 0, 
        stdout: stdout || '', 
        stderr: stderr || '' 
      });
    });
  });
}

/**
 * Validates Terraform HCL code by writing it to a temp dir, 
 * running init, and then validate.
 */
async function validateTerraform(code) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iac-agent-val-'));
  const tfFile = path.join(tmpDir, 'main.tf');

  try {
    fs.writeFileSync(tfFile, code, 'utf8');
    // Optimized init: no backend, no locking, quiet output
    const initResult = await runCommand(`terraform init -backend=false -input=false -no-color`, tmpDir);
    const validateResult = await runCommand(`terraform validate -json -no-color`, tmpDir);

    let valid = false;
    const errors = [];
    let validateOutput = '';

    try {
      const validateJson = JSON.parse(validateResult.stdout);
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
      valid = validateResult.code === 0;
      validateOutput = validateResult.stdout + validateResult.stderr;
      if (!valid) {
        if (initResult.code !== 0) errors.push(`[INIT_ERROR] ${initResult.stderr.split('\n')[0]}`);
        errors.push(validateResult.stderr || 'Terraform validation failed');
      }
    }

    return { valid, errors, output: validateOutput };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

/**
 * Runs terraform fmt -check.
 */
async function fmtCheck(code) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iac-agent-fmt-'));
  const tfFile = path.join(tmpDir, 'main.tf');

  try {
    fs.writeFileSync(tfFile, code, 'utf8');
    const result = await runCommand(`terraform fmt -check -diff`, tmpDir);
    return { clean: result.code === 0, diff: result.stdout || '' };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

module.exports = { validateTerraform, fmtCheck, runCommand };
