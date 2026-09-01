import React from 'react';
import { CheckCircle2, Loader2, Circle, Sparkles } from 'lucide-react';

export function AgentProgress({ steps = [] }) {
  const defaultSteps = [
    { label: 'Understanding your request', status: 'completed' },
    { label: 'Searching QuickCart catalog', status: 'completed' },
    { label: 'Calculating price & rating value score', status: 'active' },
    { label: 'Checking stock availability & policies', status: 'pending' },
  ];

  const currentSteps = steps.length > 0 ? steps : defaultSteps;

  return (
    <div className="glass-panel-glow animate-fade-in" style={{ padding: '20px 24px', maxWidth: '640px', margin: '0 auto 24px auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <Sparkles size={18} color="#a5b4fc" className="pulse-glow" />
        <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.01em' }}>
          AI Agent Thinking & Verification
        </h4>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {currentSteps.map((step, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {step.status === 'completed' && (
              <CheckCircle2 size={18} color="#10b981" />
            )}
            {step.status === 'active' && (
              <Loader2 size={18} color="#6366f1" style={{ animation: 'spinSlow 1.5s linear infinite' }} />
            )}
            {step.status === 'pending' && (
              <Circle size={18} color="#64748b" />
            )}
            <span style={{
              fontSize: '0.85rem',
              fontWeight: step.status === 'active' ? 600 : 500,
              color: step.status === 'completed' ? '#10b981' : step.status === 'active' ? '#a5b4fc' : '#64748b'
            }}>
              {step.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
