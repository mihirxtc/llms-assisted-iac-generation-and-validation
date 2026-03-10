/**
 * Evaluator — static best-practice analysis of Terraform code.
 * Returns a score (0-100) and a list of issues / passed checks.
 */

function evaluateCode(code) {
  const issues = [];
  const passed = [];
  let score = 0;

  // 1. terraform validate result is injected separately; we start with 0 and add 25 if valid
  // (handled at the route level)

  // 2. Formatting: no trailing whitespace on every line (proxy for fmt-check; real fmt done by CLI)
  const hasTrailingWhitespace = code.split('\n').some(l => /\s+$/.test(l));
  if (!hasTrailingWhitespace) {
    score += 10;
    passed.push('Code appears properly formatted (no trailing whitespace)');
  } else {
    issues.push({ severity: 'low', message: 'Trailing whitespace detected — run terraform fmt' });
  }

  // 3. Resource tags
  if (/tags\s*=/.test(code)) {
    score += 15;
    passed.push('Resource tags are present');
  } else {
    issues.push({ severity: 'medium', message: 'Missing resource tags — add tags for cost tracking and organisation' });
  }

  // 4. No hardcoded AWS region
  const regionHardcoded = /region\s*=\s*"[a-z]{2}-[a-z]+-[0-9]+"/.test(code);
  if (!regionHardcoded) {
    score += 15;
    passed.push('No hardcoded AWS region found');
  } else {
    issues.push({ severity: 'high', message: 'Hardcoded AWS region detected — use a variable instead' });
  }

  // 5. Uses variable blocks
  if (/variable\s+"/.test(code)) {
    score += 15;
    passed.push('Variable blocks are defined (good parameterisation)');
  } else {
    issues.push({ severity: 'medium', message: 'No variable blocks — hardcoded values reduce reusability' });
  }

  // 6. Output blocks
  if (/output\s+"/.test(code)) {
    score += 10;
    passed.push('Output blocks are defined');
  } else {
    issues.push({ severity: 'low', message: 'No output blocks — consider exposing key resource attributes' });
  }

  // 7. Multiple resource types (modular design)
  const resourceMatches = [...code.matchAll(/resource\s+"([^"]+)"/g)];
  const uniqueTypes = new Set(resourceMatches.map(m => m[1]));
  if (uniqueTypes.size >= 2) {
    score += 10;
    passed.push(`Multiple resource types found (${uniqueTypes.size}) — modular design`);
  } else {
    issues.push({ severity: 'low', message: 'Only a single resource type — consider a more complete module' });
  }

  // 8. Uses locals block
  if (/locals\s*\{/.test(code)) {
    score += 5;
    passed.push('Locals block used — good for shared values');
  }

  // Registry comparison hint
  const registryHints = [];
  if (/aws_vpc/.test(code)) registryHints.push('terraform-aws-modules/vpc/aws');
  if (/aws_eks/.test(code)) registryHints.push('terraform-aws-modules/eks/aws');
  if (/aws_rds/.test(code)) registryHints.push('terraform-aws-modules/rds/aws');
  if (/aws_s3_bucket/.test(code)) registryHints.push('terraform-aws-modules/s3-bucket/aws');
  if (/aws_security_group/.test(code)) registryHints.push('terraform-aws-modules/security-group/aws');

  return {
    staticScore: Math.min(score, 75), // 75 pts from static; 25 from terraform validate
    issues,
    passed,
    registryHints,
    resourceTypes: [...uniqueTypes],
  };
}

module.exports = { evaluateCode };
