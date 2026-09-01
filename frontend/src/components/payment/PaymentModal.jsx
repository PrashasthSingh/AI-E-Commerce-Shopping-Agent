import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, AlertTriangle, Loader2, ShieldCheck, History, ArrowRight, RefreshCw } from 'lucide-react';

export function PaymentModal({ status, orderId, amount, paymentInfo, onSimulateSuccess, onSimulateFailure, onViewAudit, onClose }) {
  useEffect(() => {
    if (status === 'success') {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {
        // Fallback if canvas-confetti unavailable
      }
    }
  }, [status]);

  if (!status || status === 'idle') return null;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      background: 'rgba(5, 8, 15, 0.85)',
      backdropFilter: 'blur(12px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div className="glass-panel-glow animate-fade-in" style={{ padding: '32px', maxWidth: '480px', width: '100%', textAlign: 'center' }}>
        
        {/* State 1: Processing */}
        {status === 'processing' && (
          <div>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(99, 102, 241, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px auto'
            }}>
              <Loader2 size={32} color="#a5b4fc" style={{ animation: 'spinSlow 1.5s linear infinite' }} />
            </div>

            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>
              Razorpay Test Payment
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '24px' }}>
              Initiating secure test transaction for <strong>₹{amount?.toLocaleString('en-IN')}</strong>...
            </p>

            {/* Test Mode Simulator Buttons */}
            <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '16px', borderRadius: '12px', marginBottom: '20px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#a5b4fc', display: 'block', marginBottom: '10px' }}>
                🧪 TEST GATEWAY SIMULATOR
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  onClick={onSimulateSuccess}
                  className="btn-primary"
                  style={{ padding: '10px', fontSize: '0.8rem', background: '#10b981' }}
                >
                  <ShieldCheck size={14} />
                  Simulate Success
                </button>

                <button
                  onClick={onSimulateFailure}
                  className="btn-secondary"
                  style={{ padding: '10px', fontSize: '0.8rem', borderColor: '#f43f5e', color: '#fda4af' }}
                >
                  <AlertTriangle size={14} color="#f43f5e" />
                  Simulate Failure
                </button>
              </div>
            </div>
          </div>
        )}

        {/* State 2: Payment Success */}
        {status === 'success' && (
          <div>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(16, 185, 129, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px auto',
              border: '2px solid #10b981'
            }}>
              <CheckCircle2 size={36} color="#10b981" />
            </div>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc', marginBottom: '6px' }}>
              PAYMENT SUCCESSFUL
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 600, marginBottom: '20px' }}>
              Your order is confirmed and stock has been allocated.
            </p>

            <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '16px', borderRadius: '12px', textAlign: 'left', marginBottom: '24px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#94a3b8' }}>Order ID:</span>
                <span style={{ color: '#f8fafc', fontWeight: 700 }}>{orderId}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#94a3b8' }}>Amount Paid:</span>
                <span style={{ color: '#10b981', fontWeight: 700 }}>₹{amount?.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Payment Status:</span>
                <span className="pill-badge badge-emerald">PAID ✓</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button onClick={onViewAudit} className="btn-primary" style={{ width: '100%' }}>
                <History size={16} />
                View Complete Audit Trail
                <ArrowRight size={16} />
              </button>

              <button onClick={onClose} className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                Continue Shopping
              </button>
            </div>
          </div>
        )}

        {/* State 3: Payment Failure */}
        {status === 'failure' && (
          <div>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(244, 63, 94, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px auto',
              border: '2px solid #f43f5e'
            }}>
              <AlertTriangle size={36} color="#f43f5e" />
            </div>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc', marginBottom: '6px' }}>
              PAYMENT FAILED
            </h3>
            <p style={{ fontSize: '0.85rem', color: '#fda4af', marginBottom: '20px' }}>
              The payment attempt was declined or cancelled.
            </p>

            <div style={{ background: 'rgba(244, 63, 94, 0.05)', border: '1px solid rgba(244, 63, 94, 0.2)', padding: '16px', borderRadius: '12px', textAlign: 'left', marginBottom: '24px', fontSize: '0.8rem' }}>
              <div style={{ color: '#6ee7b7', fontWeight: 600, marginBottom: '6px' }}>
                ✓ No duplicate payment was attempted
              </div>
              <div style={{ color: '#6ee7b7', fontWeight: 600, marginBottom: '10px' }}>
                ✓ Order has not been confirmed
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.75rem', borderTop: '1px dashed rgba(255, 255, 255, 0.1)', paddingTop: '8px' }}>
                Reason: Razorpay payment authorization declined. You can safely retry or cancel.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={onClose} className="btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                Cancel
              </button>
              <button onClick={onSimulateSuccess} className="btn-primary" style={{ flex: 2 }}>
                <RefreshCw size={16} />
                Try Again
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
