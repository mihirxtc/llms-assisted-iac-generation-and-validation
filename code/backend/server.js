const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');
require('dotenv').config();

// Terraform Plugin Cache setup
const PLUGIN_CACHE_DIR = path.join(os.homedir(), '.terraform.d', 'plugin-cache');
if (!fs.existsSync(PLUGIN_CACHE_DIR)) {
  fs.mkdirSync(PLUGIN_CACHE_DIR, { recursive: true });
  console.log(`📁 Created Terraform plugin cache: ${PLUGIN_CACHE_DIR}`);
}
process.env.TF_PLUGIN_CACHE_DIR = PLUGIN_CACHE_DIR;


const generateRoute = require('./routes/generate');
const validateRoute = require('./routes/validate');
const analyzeRoute = require('./routes/analyze');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Routes
app.use('/api/generate', generateRoute);
app.use('/api/validate', validateRoute);
app.use('/api/analyze', analyzeRoute);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root info
app.get('/', (req, res) => {
  res.json({
    name: 'IaC Generation & Validation API',
    version: '1.0.0',
    endpoints: [
      'POST /api/generate  — generate Terraform code from natural language',
      'POST /api/validate  — validate Terraform code syntax and format',
      'POST /api/analyze   — score code quality against best practices',
      'GET  /api/health    — health check',
    ],
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', detail: err.message });
});

app.listen(PORT, () => {
  console.log(`\n🚀 IaC Backend running at http://localhost:${PORT}`);
  console.log(`   POST /api/generate  — generate Terraform code`);
  console.log(`   POST /api/validate  — validate Terraform code`);
  console.log(`   POST /api/analyze   — score code quality\n`);
});

module.exports = app;
