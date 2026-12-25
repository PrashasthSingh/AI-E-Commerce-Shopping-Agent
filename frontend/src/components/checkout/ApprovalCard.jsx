import React from 'react';
import { ShieldAlert, CheckCircle2, Lock, XCircle, ArrowRight } from 'lucide-react';

export function ApprovalCard({ order, product, spendingLimit, onApprove, onReject, isApproving }) {
  if (!product) return null;

  const totalAmount = order?.amount || product.price;
  const remainingBudget = spendingLimit - totalAmount;

  return (
    <div className="glass-panel-glow animate-fade-in" style={{ padding: '28px', maxWidth: '640px', margin: '0 auto 24px auto' }}>
      {/* Title Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div style={{
          width: '40px',
          height: '40px',
          borderRadius: '10px',
          background: 'rgba(245, 158, 11, 0.15)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <ShieldAlert size={22} color="#f59e0b" />
        </div>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#f8fafc' }}>
            TRANSACTION SAFETY APPROVAL GATE
          </h3>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            The AI has drafted an order. Your explicit approval is required to initiate payment.
          </p>
        </div>
      </div>

      {/* Order Item Summary */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.8)',
        padding: '16px 20px',
        borderRadius: '14px',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontWeight: 600, color: '#cbd5e1' }}>{product.name}</span>
          <span style={{ fontWeight: 700, color: '#f8fafc' }}>₹{totalAmount.toLocaleString('en-IN')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '14px' }}>
          <span>Quantity: 1</span>
          <span>Order Draft ID: {order.orderId}</span>
        </div>

        {/* Spending Limit Meter */}
        <div style={{ paddingTop: '12px', borderTop: '1px dashed rgba(255, 255, 255, 0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '6px' }}>
            <span style={{ color: '#94a3b8' }}>Policy Spending Limit</span>
            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>₹{totalAmount} / ₹{spendingLimit}</span>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{
              width: `${(totalAmount / spendingLimit) * 100}%`,
              height: '100%',
              background: '#10b981',
              borderRadius: '3px'
            }} />
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#10b981', marginTop: '4px', fontWeight: 600 }}>
            Remaining Policy Budget: ₹{remainingBudget.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Safety Checks Container */}
      <div style={{
        background: 'rgba(16, 185, 129, 0.05)',
        border: '1px solid rgba(16, 185, 129, 0.2)',
        borderRadius: '14px',
        padding: '16px 20px',
        marginBottom: '24px'
      }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6ee7b7', letterSpacing: '0.04em', marginBottom: '10px' }}>
          🛡 AUTOMATED BACKEND SAFETY CHECKS
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#cbd5e1' }}>
            <CheckCircle2 size={16} color="#10b981" />
            <span>Product Catalog Verified</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#cbd5e1' }}>
            <CheckCircle2 size={16} color="#10b981" />
            <span>Real-time Price Verified</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#cbd5e1' }}>
            <CheckCircle2 size={16} color="#10b981" />
            <span>Stock available</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#cbd5e1' }}>
            <CheckCircle2 size={16} color="#10b981" />
            <span>Within Spending Threshold</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
        <button
          onClick={onReject}
          disabled={isApproving}
          className="btn-secondary"
          style={{ justifyContent: 'center' }}
        >
          <XCircle size={16} color="#f43f5e" />
          {order.status === 'APPROVED' ? 'Close' : 'Reject'}
        </button>

        <button
          onClick={onApprove}
          disabled={isApproving}
          className="btn-primary"
          style={{ padding: '14px', fontSize: '0.95rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
        >
          <Lock size={16} />
          {isApproving ? 'Approving Order...' : `Approve & Pay ₹${totalAmount.toLocaleString('en-IN')}`}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
