const express = require('express');
const router = express.Router();
const { runAgent } = require('../utils/agent');

/**
 * POST /api/generate
 * Body: { prompt: string }
 * Returns: { code: string, model: string, steps: [] }
 */
router.post('/', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
    return res.status(400).json({ error: 'prompt is required' });
  }

  try {
    const { hcl, steps } = await runAgent(prompt.trim());
    return res.json({ code: hcl, steps, model: 'Agentic-Qwen-2.5-Coder' });
  } catch (err) {
    console.error('Agent Error:', err);
    return res.status(500).json({ error: 'Agent execution failed', detail: err.message });
  }
});

module.exports = router;
