import React from 'react';

const EXAMPLES = [
  'Create an AWS VPC with two public subnets',
  'Set up an EC2 instance with nginx and security groups',
  'Create an S3 bucket with versioning and encryption',
  'Deploy an RDS MySQL database with automated backups',
  'Create an EKS cluster with a managed node group',
];

export default function PromptInput({ prompt, setPrompt, onGenerate, loading }) {
  return (
    <div className="glass-card">
      <div className="card-title">
        <span className="dot" />
        Infrastructure Description
      </div>

      <textarea
        className="prompt-textarea"
        placeholder="Describe the infrastructure you want to create&#10;e.g. Create an AWS VPC with public and private subnets…"
        value={prompt}
        onChange={e => setPrompt(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !loading) onGenerate();
        }}
        rows={5}
      />

      <div className="prompt-examples">
        {EXAMPLES.map(ex => (
          <span
            key={ex}
            className="example-chip"
            onClick={() => setPrompt(ex)}
            title="Click to use this example"
          >
            {ex}
          </span>
        ))}
      </div>

      <div className="action-row" style={{ marginTop: 14 }}>
        <button
          className="btn btn-primary"
          onClick={onGenerate}
          disabled={loading || !prompt.trim()}
        >
          {loading ? <><span className="spinner" /> Generating…</> : <>⚡ Generate Terraform</>}
        </button>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Ctrl + Enter to generate
        </span>
      </div>
    </div>
  );
}
