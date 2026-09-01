import React, { useState, useEffect } from 'react';
import { ShoppingBag, CheckCircle2, AlertTriangle, Clock, ArrowRight, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export function Orders({ onViewOrderAudit }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      // Fetch audit logs to compile list of recent order IDs
      const auditData = await api.getAuditLogs();
      const logs = auditData.logs || [];
      
      const orderIds = [...new Set(logs.map(l => l.order_id).filter(Boolean))];
      
      const fetchedOrders = [];
      for (const id of orderIds) {
        try {
          const res = await api.getOrderById(id);
          if (res.order) fetchedOrders.push(res.order);
        } catch (e) {
          // ignore error for single order
        }
      }

      setOrders(fetchedOrders);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PAID':
        return <span className="pill-badge badge-emerald"><CheckCircle2 size={12} /> PAID</span>;
      case 'APPROVAL_REQUIRED':
        return <span className="pill-badge badge-amber"><Clock size={12} /> APPROVAL REQUIRED</span>;
      case 'PAYMENT_FAILED':
        return <span className="pill-badge badge-rose"><AlertTriangle size={12} /> PAYMENT FAILED</span>;
      case 'CANCELLED':
        return <span className="pill-badge badge-rose">CANCELLED</span>;
      default:
        return <span className="pill-badge badge-indigo">{status}</span>;
    }
  };

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', padding: '32px 20px' }}>
      
      {/* Top Banner Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
        <div>
          <div className="pill-badge badge-indigo" style={{ padding: '6px 14px', marginBottom: '8px' }}>
            <ShoppingBag size={14} />
            TRANSACTION REPOSITORY
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em' }}>
            Your Orders
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            List of transactions requested and executed by the AI Agent.
          </p>
        </div>

        <button onClick={fetchOrders} className="btn-secondary" style={{ padding: '10px 16px' }}>
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Orders List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
          Loading orders history...
        </div>
      ) : orders.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
          No orders created yet. Try asking the AI Agent to buy something!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {orders.map((order) => (
            <div key={order.id} className="glass-panel animate-fade-in" style={{ padding: '24px', borderRadius: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#f8fafc' }}>
                      {order.id}
                    </span>
                    {getStatusBadge(order.status)}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    Created: {new Date(order.created_at).toLocaleString('en-IN')}
                  </span>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#10b981' }}>
                    ₹{order.total_amount?.toLocaleString('en-IN')}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Snapshot Price Verified</span>
                </div>
              </div>

              {/* Items List */}
              {order.items && order.items.length > 0 && (
                <div style={{
                  background: 'rgba(15, 23, 42, 0.7)',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                  marginBottom: '16px'
                }}>
                  {order.items.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <span style={{ color: '#cbd5e1' }}>{item.product_name || 'Product'} × {item.quantity}</span>
                      <span style={{ color: '#f8fafc', fontWeight: 600 }}>₹{item.total_price?.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => onViewOrderAudit(order.id)}
                  className="btn-secondary"
                  style={{ fontSize: '0.8rem', padding: '8px 14px' }}
                >
                  View Audit Timeline
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
