import React from 'react';

export default function ValidationPanel({ result, loading, onValidate, hasCode }) {
  if (!hasCode) {
    return (
      <div className="glass-card" style={{ minHeight: 200 }}>
        <div className="card-title"><span className="dot" style={{ background: 'var(--accent-amber)' }} />Validation</div>
        <div className="empty-code">
          <div className="empty-icon">🔍</div>
          <div>Generate code first to validate it</div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card">
      <div className="card-title">
        <span className="dot" style={{ background: 'var(--accent-amber)' }} />
        Terraform Validation
      </div>

      <button
        className="btn btn-secondary"
        onClick={onValidate}
        disabled={loading}
        style={{ marginBottom: 16 }}
      >
        {loading ? <><span className="spinner" /> Validating…</> : '🔄 Run Validation'}
      </button>

      {!result && !loading && (
        <div className="status-banner info">
          ℹ️ Click "Run Validation" to check syntax and formatting
        </div>
      )}

      {result && (
        <div className="validation-status">
          {/* Syntax */}
          <div className={`status-row ${result.valid ? 'pass' : 'fail'}`}>
            <span className="status-icon">{result.valid ? '✅' : '❌'}</span>
            <span>
              <strong>Terraform Validate:</strong>{' '}
              {result.valid ? 'Passed — syntax is valid' : 'Failed — syntax errors found'}
            </span>
          </div>

          {/* Formatting */}
          <div className={`status-row ${result.fmtClean ? 'pass' : 'warn'}`}>
            <span className="status-icon">{result.fmtClean ? '✅' : '⚠️'}</span>
            <span>
              <strong>Terraform fmt:</strong>{' '}
              {result.fmtClean ? 'Code is properly formatted' : 'Formatting issues detected — run terraform fmt'}
            </span>
          </div>

          {/* Errors list */}
          {result.errors && result.errors.length > 0 && (
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
                Error Details
              </div>
              <ul className="error-list">
                {result.errors.map((e, i) => <li key={i}>{e}</li>)}
              </ul>
            </div>
          )}

          {/* fmt diff */}
          {result.fmtDiff && result.fmtDiff.trim() && (
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
                Formatting Diff
              </div>
              <pre style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.75rem',
                background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '8px',
                color: 'var(--text-secondary)', overflow: 'auto', maxHeight: 150,
              }}>
                {result.fmtDiff}
              </pre>
            </div>
          )}

          {/* No errors */}
          {result.valid && result.fmtClean && (
            <div className="status-banner info">
              🎉 All validation checks passed!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
