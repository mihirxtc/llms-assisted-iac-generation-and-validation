const express = require('express');
const router = express.Router();
const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5-coder:7b';

/**
 * POST /api/generate
 * Body: { prompt: string }
 * Returns: { code: string, model: string, prompt: string }
 */
router.post('/', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
    return res.status(400).json({ error: 'prompt is required' });
  }

  const systemInstruction = `You are a Terraform expert. When given an infrastructure description, respond ONLY with valid Terraform HCL code. Do not include any explanation, markdown code fences, or prose — only raw Terraform code. Always include variable blocks for configurable values, output blocks for key attributes, and resource tags where applicable.`;

  const fullPrompt = `${systemInstruction}\n\nInfrastructure request: ${prompt.trim()}\n\nTerraform code:`;

  try {
    const response = await axios.post(
      `${OLLAMA_URL}/api/generate`,
      {
        model: OLLAMA_MODEL,
        prompt: fullPrompt,
        stream: false,
      },
      { timeout: 120000 }
    );

    let code = response.data?.response || '';
    // Strip any accidental markdown fences
    code = code.replace(/```(?:hcl|terraform)?/gi, '').replace(/```/g, '').trim();

    return res.json({ code, model: OLLAMA_MODEL, prompt: prompt.trim() });
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      return res.status(503).json({
        error: 'Ollama is not running. Start it with: ollama serve',
        detail: err.message,
      });
    }
    return res.status(500).json({ error: 'LLM generation failed', detail: err.message });
  }
});

module.exports = router;
