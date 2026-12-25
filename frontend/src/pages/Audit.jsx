import React, { useState, useEffect } from 'react';
import { History, ShieldCheck, User, Bot, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export function Audit({ initialOrderId = '' }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterOrderId, setFilterOrderId] = useState(initialOrderId);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    api.getAuditLogs(filterOrderId.trim() || null)
      .then(data => { if (current) setLogs(data.logs || []); })
      .catch(err => { if (current) setError(err.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [filterOrderId, revision]);

  const refresh = (id) => {
    setFilterOrderId(id);
    setError('');
    setLoading(true);
    setRevision(value => value + 1);
  };

  const getActorBadge = (actor) => {
    switch (actor) {
      case 'USER':
        return <span className="pill-badge badge-indigo"><User size={12} /> USER</span>;
      case 'AI_AGENT':
        return <span className="pill-badge badge-amber"><Bot size={12} /> AI AGENT</span>;
      case 'BACKEND_POLICY':
        return <span className="pill-badge badge-emerald"><ShieldCheck size={12} /> POLICY ENGINE</span>;
      case 'RAZORPAY':
        return <span className="pill-badge badge-rose"><ShieldCheck size={12} /> RAZORPAY</span>;
      default:
        return <span className="pill-badge badge-indigo">{actor}</span>;
    }
  };

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', padding: '32px 20px' }}>
      
      {/* Top Banner Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <div>
          <div className="pill-badge badge-indigo" style={{ padding: '6px 14px', marginBottom: '8px' }}>
            <History size={14} />
            TRANSPARENT AUDIT LOG
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
            System Audit Trail
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            Immutably recording every AI intent, policy check, user authorization, and payment event.
          </p>
        </div>

        <button onClick={() => refresh(filterOrderId)} className="btn-secondary" style={{ padding: '10px 16px' }}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Filter Bar */}
      <div className="glass-panel" style={{ padding: '12px 20px', borderRadius: '14px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600 }}>Filter by Order ID:</span>
        <input
          type="text"
          placeholder="e.g. ORD_1788240236136"
          value={filterOrderId}
          onChange={(e) => refresh(e.target.value)}
          style={{
            background: 'rgba(15, 23, 42, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            color: '#f8fafc',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '0.85rem',
            flex: 1
          }}
        />
        {filterOrderId && (
          <button onClick={() => refresh('')} style={{ background: 'transparent', color: '#94a3b8', fontSize: '0.8rem' }}>
            Clear
          </button>
        )}
      </div>

      {/* Audit Timeline */}
      {error ? <p role="alert">{error}</p> : loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
          Loading audit logs...
        </div>
      ) : logs.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
          No audit logs recorded yet. Try creating an order on the AI Shopping page!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {logs.map((log) => (
            <div key={log.id} className="glass-panel animate-fade-in" style={{ padding: '18px 24px', borderRadius: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {getActorBadge(log.actor)}
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f8fafc' }}>
                    {log.action}
                  </span>
                  {log.order_id && (
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                      ({log.order_id})
                    </span>
                  )}
                </div>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  {new Date(log.created_at.replace(' ', 'T') + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>

              {log.details && (
                <div style={{
                  background: 'rgba(7, 10, 18, 0.8)',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontFamily: 'monospace',
                  color: '#a5b4fc',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                  overflowX: 'auto'
                }}>
                  {JSON.stringify(log.details, null, 2)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
