const { validateTerraform } = require('./terraformUtils');

/**
 * Simulates a search in the Terraform Registry to find best-practice modules.
 */
function searchRegistry(query) {
    const registryData = {
        'vpc': {
            name: 'terraform-aws-modules/vpc/aws',
            downloads: '50M+',
            features: ['VPC', 'Subnets', 'NAT Gateway'],
            snippet: `module "vpc" {
  source = "terraform-aws-modules/vpc/aws"
  version = "5.0.0"
  name = "my-vpc"
  cidr = "10.0.0.0/16"
  azs             = ["eu-west-1a", "eu-west-1b"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24"]
  enable_nat_gateway = true
}`
        },
        's3': {
            name: 'terraform-aws-modules/s3-bucket/aws',
            downloads: '40M+',
            features: ['Encryption', 'Versioning'],
            snippet: `module "s3_bucket" {
  source = "terraform-aws-modules/s3-bucket/aws"
  version = "3.0.0"
  bucket = "my-s3-bucket"
  acl    = "private"
  control_object_ownership = true
  object_ownership         = "ObjectWriter"
  versioning = { enabled = true }
}`
        }
    };

    const q = query.toLowerCase();
    const match = Object.entries(registryData).find(([key]) => q.includes(key));

    if (!match) {
        return "No specific top-tier modules found. Use standard 'resource' blocks with snake_case attributes. Use correct keywords: module, source, resource, name, cidr_block.";
    }

    const m = match[1];
    return `Found Module: ${m.name}\nFeatures: ${m.features.join(', ')}\n\nRECOMMENDED SYNTAX:\n${m.snippet}`;
}

/**
 * Internal tool for the Agent to test its own code.
 */
async function validateInternal(hcl) {
    if (!hcl || hcl.length < 10) return "Error: No code provided to validate.";
    const result = await validateTerraform(hcl);
    if (result.valid) {
        return "SUCCESS: Code is syntactically valid.";
    } else {
        let msg = `FAILURE: Syntax errors found:\n${result.errors.join('\n')}`;
        if (msg.includes("hashicorp/aws")) msg += "\nHINT: 'hashicorp/aws' is for providers, not module sources. Use a registry path instead.";
        if (msg.includes("labels")) msg += "\nHINT: Modules must have exactly one name label: module \"my_name\" { ... }";
        msg += "\nEnsure attribute names are NOT quoted.";
        return msg;
    }
}

/**
 * Estimates the monthly cost of the generated infrastructure.
 */
function estimateCost(hcl) {
    let cost = 0;
    const items = [];
    if (/aws_instance|aws_eks_node_group/.test(hcl)) { cost += 50; items.push("Compute: ~$50/mo"); }
    if (/aws_nat_gateway/.test(hcl)) { cost += 32; items.push("NAT Gateway: ~$32/mo"); }
    if (/aws_db_instance/.test(hcl)) { cost += 45; items.push("RDS: ~$45/mo"); }
    if (/aws_vpc/.test(hcl)) items.push("VPC: Free ($0/mo)");
    if (/aws_s3_bucket/.test(hcl)) { cost += 5; items.push("S3: ~$5/mo"); }
    if (items.length === 0) return "Cost: ~$0/month";
    return `Potential Cost: ~$${cost}/mo\nBreakdown:\n` + items.map(i => `- ${i}`).join('\n');
}

module.exports = { searchRegistry, estimateCost, validateInternal };
