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
    const maxIterations = 6; 

    let history = [
        {
            role: 'system',
            content: `You are an Autonomous Terraform Expert. You follow the ReAct pattern (Reason/Action/Observation).

CRITICAL RULES:
1. NEVER quote attribute names (e.g., use cidr = "10.0.0.0/16", NOT "cidr" = "10.0.0.0/16"). Quoted keys are invalid in HCL.
2. If you use a module from searchRegistry, use the EXACT syntax provided in the snippet.
3. If you use a raw resource (e.g. aws_vpc), NEVER use module-style attributes like 'cidr' (use 'cidr_block' instead).
4. Always search the registry first.
5. After generating HCL, you MUST use validateInternal(hcl) to check for errors.
6. If validateInternal fails, analyze the error (especially if it mentions quoted keys) and FIX it.

Available Tools:
1. searchRegistry(query): Search for modules and see recommended syntax.
2. estimateCost(hcl): Estimate monthly cloud cost.
3. validateInternal(hcl): Test your HCL code for syntax errors.

Format:
THOUGHT: <reasoning>
ACTION: <tool_name>(<arguments>)
...or when 100% sure and VALIDATED:
THOUGHT: I have generated and successfully validated the code.
FINAL_HCL: <raw_hcl_code_only>`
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
            hcl = finalHclMatch[1].replace(/```(?:hcl|terraform)?/gi, '').replace(/```/g, '').trim();
            steps.push({ type: 'final', content: 'Autonomous verification complete.' });
            break;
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
                if (observation.includes("SUCCESS")) hcl = arg; 
            }
            else observation = "Error: Unknown tool.";

            steps.push({ type: 'observation', content: observation });
            history.push({ role: 'assistant', content });
            history.push({ role: 'user', content: `OBSERVATION: ${observation}` });
        } else {
            if (!content.includes('FINAL_HCL')) {
                steps.push({ type: 'error', content: 'Format violation. Forcing termination.' });
                break;
            }
        }
    }

    if (hcl) {
        steps.push({ type: 'thought', content: 'Finalizing with security audit...' });
        const auditPrompt = `Identify security risks in this Terraform code. Returns JSON list: [{"severity": "high/medium/low", "message": "..."}].\nCode:\n${hcl}`;
        try {
            const auditRes = await callLLM([{ role: 'user', content: auditPrompt }]);
            const jsonMatch = auditRes.match(/\[[\s\S]*\]/);
            steps.push({ type: 'audit', content: jsonMatch ? JSON.parse(jsonMatch[0]) : [] });
        } catch { steps.push({ type: 'audit', content: [] }); }
    }

    return { hcl, steps };
}

async function callLLM(messages) {
    try {
        const res = await axios.post(`${OLLAMA_URL}/api/chat`, { 
            model: OLLAMA_MODEL, 
            messages, 
            stream: false 
        }, { timeout: 150000 });
        return res.data?.message?.content || "";
    } catch (err) {
        console.error('LLM Call Error:', err.message);
        throw err;
    }
}

module.exports = { runAgent };
