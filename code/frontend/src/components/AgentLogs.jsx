import React from 'react';

export default function AgentLogs({ steps, loading }) {
  if (!loading && (!steps || steps.length === 0)) return null;

  return (
    <div className="glass-card agent-logs" style={{ marginTop: 24 }}>
      <div className="card-title">
        <span className="dot" style={{ background: 'var(--accent-cyan)' }} />
        Agent Reasoning Loop
      </div>
      <div className="logs-container">
        {steps.map((step, i) => (
          <div key={i} className={`log-entry ${step.type}`}>
            <span className="log-icon">
              {step.type === 'thought' && '🧠'}
              {step.type === 'action' && '🛠️'}
              {step.type === 'observation' && '👁️'}
              {step.type === 'audit' && '🛡️'}
              {step.type === 'final' && '✅'}
              {step.type === 'error' && '❌'}
            </span>
            <div className="log-content">
              <div className="log-label">{step.type.toUpperCase()}</div>
              <div className="log-text">
                {step.type === 'audit' ? (
                  <ul className="audit-list">
                    {step.content.length === 0 ? (
                      <li className="pass">No security issues detected by AI Auditor.</li>
                    ) : (
                      step.content.map((issue, j) => (
                        <li key={j} className={issue.severity}>
                          <strong>[{issue.severity.toUpperCase()}]</strong> {issue.message}
                        </li>
                      ))
                    )}
                  </ul>
                ) : (
                  step.content
                )}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="log-entry thought">
            <span className="log-icon spinner-small" />
            <div className="log-content">
              <div className="log-label">THINKING</div>
              <div className="log-text">Agent is reasoning about the next step...</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
