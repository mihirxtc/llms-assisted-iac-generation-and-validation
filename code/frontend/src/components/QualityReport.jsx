import React from 'react';

const CIRC = 2 * Math.PI * 40; // circumference of r=40 circle

function gradeColor(grade) {
  switch (grade) {
    case 'A': return '#68d391';
    case 'B': return '#4dd0e1';
    case 'C': return '#f6ad55';
    case 'D': return '#fc8181';
    default:  return '#fc8181';
  }
}

export default function QualityReport({ result, loading, onAnalyze, hasCode }) {
  if (!hasCode) {
    return (
      <div className="glass-card" style={{ minHeight: 200 }}>
        <div className="card-title"><span className="dot" style={{ background: 'var(--accent-purple)' }} />Quality Report</div>
        <div className="empty-code">
          <div className="empty-icon">📊</div>
          <div>Generate code first to score its quality</div>
        </div>
      </div>
    );
  }

  const color = result ? gradeColor(result.grade) : 'var(--accent-cyan)';
  const score = result ? result.score : 0;
  const offset = CIRC - (score / 100) * CIRC;

  return (
    <div className="glass-card">
      <div className="card-title">
        <span className="dot" style={{ background: 'var(--accent-purple)' }} />
        Quality Report
      </div>

      <button
        className="btn btn-success"
        onClick={onAnalyze}
        disabled={loading}
        style={{ marginBottom: 16 }}
      >
        {loading ? <><span className="spinner" /> Analysing…</> : '📊 Analyse Quality'}
      </button>

      {!result && !loading && (
        <div className="status-banner info">
          ℹ️ Click "Analyse Quality" to score the generated code
        </div>
      )}

      {result && (
        <>
          {/* Score ring */}
          <div className="score-ring-wrapper">
            <div className="score-circle">
              <svg viewBox="0 0 100 100">
                <circle className="track" cx="50" cy="50" r="40" />
                <circle
                  className="bar"
                  cx="50" cy="50" r="40"
                  stroke={color}
                  strokeDasharray={CIRC}
                  strokeDashoffset={offset}
                />
              </svg>
              <div className="score-number" style={{ color }}>
                {score}
                <div className="score-grade">Grade {result.grade}</div>
              </div>
            </div>
            <div className="score-meta">
              <h3 style={{ color }}>Score: {score}/100</h3>
              <p>{result.summary}</p>
              {result.resourceTypes && result.resourceTypes.length > 0 && (
                <p style={{ marginTop: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Resources: {result.resourceTypes.join(', ')}
                </p>
              )}
            </div>
          </div>

          {/* Score breakdown */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <span>Static checks: <strong style={{ color: 'var(--text-primary)' }}>{result.staticScore}</strong>/75</span>
            <span>·</span>
            <span>Validation: <strong style={{ color: 'var(--text-primary)' }}>{result.validationScore}</strong>/25</span>
          </div>

          {/* Issues */}
          {result.issues && result.issues.length > 0 && (
            <div className="issues-section">
              <h4>Issues Detected ({result.issues.length})</h4>
              {result.issues.map((issue, i) => (
                <div key={i} className={`issue-item ${issue.severity}`}>
                  <span className="issue-sev">{issue.severity}</span>
                  <span>{issue.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* Passed checks */}
          {result.passed && result.passed.length > 0 && (
            <div className="passed-section">
              <h4>Passed Checks ({result.passed.length})</h4>
              {result.passed.map((p, i) => (
                <div key={i} className="passed-item">{p}</div>
              ))}
            </div>
          )}

          {/* Registry hints */}
          {result.registryHints && result.registryHints.length > 0 && (
            <div className="registry-hints">
              <h4>📦 Terraform Registry Alternatives</h4>
              {result.registryHints.map((hint, i) => (
                <div key={i} className="registry-hint-item">
                  → <a href={`https://registry.terraform.io/modules/${hint}`} target="_blank" rel="noreferrer">
                    {hint}
                  </a>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
