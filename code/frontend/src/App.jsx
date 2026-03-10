import React, { useState } from 'react';
import PromptInput from './components/PromptInput';
import CodeDisplay from './components/CodeDisplay';
import ValidationPanel from './components/ValidationPanel';
import QualityReport from './components/QualityReport';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState('');
  const [model, setModel] = useState('');

  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState('');

  const [valLoading, setValLoading] = useState(false);
  const [valResult, setValResult] = useState(null);

  const [anaLoading, setAnaLoading] = useState(false);
  const [anaResult, setAnaResult] = useState(null);

  // ── Generate ────────────────────────────────────────────
  const handleGenerate = async () => {
    setGenLoading(true);
    setGenError('');
    setCode('');
    setValResult(null);
    setAnaResult(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || 'Generation failed');
      } else {
        setCode(data.code);
        setModel(data.model);
      }
    } catch (err) {
      setGenError('Cannot reach backend — is it running? (npm start in /backend)');
    } finally {
      setGenLoading(false);
    }
  };

  // ── Validate ─────────────────────────────────────────────
  const handleValidate = async () => {
    setValLoading(true);
    try {
      const res = await fetch('/api/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setValResult({ error: data.error });
      } else {
        setValResult(data);
      }
    } catch {
      setValResult({ error: 'Cannot reach backend' });
    } finally {
      setValLoading(false);
    }
  };

  // ── Analyse ──────────────────────────────────────────────
  const handleAnalyze = async () => {
    setAnaLoading(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, validationResult: valResult }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnaResult({ error: data.error });
      } else {
        setAnaResult(data);
      }
    } catch {
      setAnaResult({ error: 'Cannot reach backend' });
    } finally {
      setAnaLoading(false);
    }
  };

  return (
    <div className="app-wrapper">
      {/* Header */}
      <header className="app-header">
        <div className="badge">🎓 Dissertation Prototype</div>
        <h1>IaC Generator &amp; Validator</h1>
        <p>
          Describe cloud infrastructure in plain English — the AI generates Terraform code,
          validates syntax, and scores quality against best practices.
        </p>
      </header>

      {/* Error banner */}
      {genError && (
        <div className="status-banner error" style={{ marginBottom: 20 }}>
          ⚠️ {genError}
        </div>
      )}

      {/* Main grid */}
      <div className="main-grid">
        {/* Prompt — full width */}
        <div className="full-width">
          <PromptInput
            prompt={prompt}
            setPrompt={setPrompt}
            onGenerate={handleGenerate}
            loading={genLoading}
          />
        </div>

        {/* Code output — full width */}
        <div className="full-width">
          <CodeDisplay code={code} model={model} />
        </div>

        {/* Validation */}
        <ValidationPanel
          result={valResult}
          loading={valLoading}
          onValidate={handleValidate}
          hasCode={!!code}
        />

        {/* Quality report */}
        <QualityReport
          result={anaResult}
          loading={anaLoading}
          onAnalyze={handleAnalyze}
          hasCode={!!code}
        />
      </div>

      {/* Footer */}
      <footer style={{
        marginTop: 48, paddingTop: 24, borderTop: '1px solid var(--border)',
        textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)',
      }}>
        LLM-Assisted Infrastructure-as-Code Generation and Validation — Dissertation Prototype •{' '}
        Built with React + Node.js + Ollama + Terraform CLI
      </footer>
    </div>
  );
}
