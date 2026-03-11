const axios = require('axios');
const { searchRegistry, estimateCost, validateInternal } = require('./tools');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b';

/**
 * ReAct Agent Loop for IaC Generation & Validation (v3 Autonomous).
 */
async function runAgent(userPrompt) {
    const steps = [];
    let hcl = '';
    let iteration = 0;
    const maxIterations = 10; 

    let isValidated = false;
    let lastBadHcl = '';

    let history = [
        {
            role: 'system',
            content: `Autonomous Terraform Expert. Follow the ReAct pattern.

CRITICAL SYNTAX RULES:
1. MODULES: Must have EXACTLY one label. Correct: module "name" { ... }. Incorrect: module "type" "name" { ... }.
2. MODULE SOURCE: 'source = "hashicorp/aws"' is INVALID for modules. For official AWS modules, use paths like "terraform-aws-modules/vpc/aws".
3. RESOURCES: Use 'cidr_block', NOT 'cidr'.
4. ATTRIBUTES: NEVER quote keys. Correct: name = "val". Incorrect: "name" = "val".
5. OUTPUT: Pure raw HCL only. No tags like ‹kw› or «K».

Plan:
- Search Registry first.
- Generate HCL based on the snippet.
- Validate using validateInternal(hcl).
- If validation fails, read the ERROR carefully and fix it.
- Only output FINAL_HCL after receiving a SUCCESS observation.

Format:
THOUGHT: <reasoning>
ACTION: <tool>(<args>)
...wait for observation...
FINAL_HCL: <raw_hcl>`
        }
    ];

    history.push({ role: 'user', content: `Request: ${userPrompt}` });

    while (iteration < maxIterations) {
        iteration++;
        const response = await callLLM(history);
        const content = response.trim();
        const thoughtMatch = content.match(/THOUGHT: (.*)/);
        const actionMatch = content.match(/ACTION: (\w+)\(([\s\S]*?)\)/);
        const finalHclMatch = content.match(/FINAL_HCL:\s*([\s\S]*)/);

        if (thoughtMatch) steps.push({ type: 'thought', content: thoughtMatch[1] });

        if (finalHclMatch) {
            const proposedHcl = finalHclMatch[1].replace(/```(?:hcl|terraform)?/gi, '').replace(/```/g, '').trim();
            
            if (isValidated && proposedHcl === hcl) {
                steps.push({ type: 'final', content: 'Autonomous verification complete.' });
                break;
            } else {
                steps.push({ type: 'thought', content: 'Checking code quality...' });
                const observation = await validateInternal(proposedHcl);
                steps.push({ type: 'observation', content: observation });
                
                if (observation.includes("SUCCESS")) {
                    hcl = proposedHcl;
                    isValidated = true;
                    // We don't break yet, we let the LLM see the success and decide to finish
                } else {
                    isValidated = false;
                    if (proposedHcl === lastBadHcl) {
                        history.push({ role: 'user', content: `CRITICAL: You just repeated the same invalid code. STOP. Analyze the error: ${observation}. You must change the structure. Check for extra quotes or missing braces.` });
                    }
                    lastBadHcl = proposedHcl;
                }
                
                history.push({ role: 'assistant', content });
                history.push({ role: 'user', content: `OBSERVATION: ${observation}. Status: ${observation.includes("SUCCESS") ? "READY" : "REJECTED. Fix and try again."}` });
                continue; 
            }
        }

        if (actionMatch) {
            const toolName = actionMatch[1];
            let arg = actionMatch[2].trim();
            if (arg.startsWith('`') || arg.startsWith('"')) arg = arg.replace(/^['"`]|['"`]$/g, '');
            steps.push({ type: 'action', content: `Using tool: ${toolName}` });

            let observation = "";
            if (toolName === 'searchRegistry') observation = searchRegistry(arg);
            else if (toolName === 'estimateCost') observation = estimateCost(hcl || arg);
            else if (toolName === 'validateInternal') {
                observation = await validateInternal(arg);
                if (observation.includes("SUCCESS")) {
                    hcl = arg; 
                    isValidated = true;
                } else {
                    isValidated = false;
                }
            }
            else observation = "Error: Unknown tool. Available tools: searchRegistry(query), estimateCost(hcl), validateInternal(hcl). ALWAYS use the ACTION: toolName(args) format.";

            steps.push({ type: 'observation', content: observation });
            history.push({ role: 'assistant', content });
            history.push({ role: 'user', content: `OBSERVATION: ${observation}` });
        } else {
            if (!content.includes('FINAL_HCL')) {
                steps.push({ type: 'error', content: 'Format violation.' });
                break;
            }
        }
    }

    if (hcl) {
        steps.push({ type: 'thought', content: 'Auditing...' });
        const auditPrompt = `Summarize security risks in JSON list: [{"severity": "high/med/low", "message": "..."}]. Code:\n${hcl}`;
        try {
            const auditRes = await callLLM([{ role: 'user', content: auditPrompt }]);
            const jsonMatch = auditRes.match(/\[[\s\S]*\]/);
            steps.push({ type: 'audit', content: jsonMatch ? JSON.parse(jsonMatch[0]) : [] });
        } catch { steps.push({ type: 'audit', content: [] }); }
    }

    if (!hcl) {
        hcl = `# AGENT GENERATION FAILURE\n# The agent reached the maximum iteration limit without achieving 100% valid HCL.\n\n# LAST SEEN ERRORS:\n/*\n${lastBadHcl ? "Validation failed for this code. See logs above." : "No code was successfully generated."}\n*/\n\n# Possible Reasons:\n# 1. Hardware/LLM Latency: The LLM timed out or was too slow on CPU.\n# 2. Syntax Hallucination: The LLM struggled to correct its HCL structure within the limit.\n# 3. Reference Errors: The LLM used incorrect attributes not supported by the module.`;
    }

    return { hcl, steps };
}

async function callLLM(messages) {
    try {
        const res = await axios.post(`${OLLAMA_URL}/api/chat`, { model: OLLAMA_MODEL, messages, stream: false }, { timeout: 150000 });
        return res.data?.message?.content || "";
    } catch (err) {
        console.error('LLM Call Error:', err.message);
        throw err;
    }
}

module.exports = { runAgent };
