import React, { useState } from 'react';
import { Bot, Sparkles, Send, Headphones, Watch, Keyboard, RefreshCw, AlertCircle } from 'lucide-react';
import { AgentProgress } from '../components/chat/AgentProgress';
import { RecommendationCard } from '../components/products/RecommendationCard';
import { ApprovalCard } from '../components/checkout/ApprovalCard';
import { PaymentModal } from '../components/payment/PaymentModal';
import { api } from '../services/api';

export function Shopping({ onViewAudit }) {
  const [prompt, setPrompt] = useState('');
  const [stage, setStage] = useState('idle'); // idle | thinking | recommendation | approval
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const [agentResponse, setAgentResponse] = useState(null);
  const [currentOrder, setCurrentOrder] = useState(null);

  const [paymentStatus, setPaymentStatus] = useState('idle'); // idle | processing | success | failure
  const [razorpayOrder, setRazorpayOrder] = useState(null);

  const quickPrompts = [
    { label: 'Wireless headphones under ₹2000', icon: Headphones },
    { label: 'Best smartwatch under ₹2000', icon: Watch },
    { label: 'Mechanical gaming keyboard', icon: Keyboard },
  ];

  const handleSendPrompt = async (inputPrompt) => {
    const text = inputPrompt || prompt;
    if (!text.trim() || busy || currentOrder || stage === 'approval') return;

    setError(null);
    setStage('thinking');
    setAgentResponse(null);
    setCurrentOrder(null);

    try {
      const [response] = await Promise.all([
        api.sendAgentChat(text),
        new Promise((res) => setTimeout(res, 1200)), // 1.2s smooth thinking animation delay
      ]);

      setAgentResponse(response);

      if (response.action === 'ORDER_CREATED') {
        setCurrentOrder({
          orderId: response.orderId,
          amount: response.amount,
          status: response.status,
        });
      }

      setStage('recommendation');
    } catch (err) {
      console.error('Agent Chat Error:', err);
      setError(err.message || 'Failed to connect to AI Agent backend');
      setStage('idle');
    }
  };

  const handleProceedToApproval = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (!currentOrder) {
        const { id, price } = agentResponse.product;
        const { order } = await api.createOrder({ productId: id, quantity: 1, requestedPrice: price });
        setCurrentOrder(order);
      }
      setStage('approval');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleApproveOrder = async () => {
    if (busy || !currentOrder) return;
    setBusy(true);
    setError(null);
    try {
      if (currentOrder.status !== 'APPROVED') {
        await api.approveOrder(currentOrder.orderId);
        setCurrentOrder({ ...currentOrder, status: 'APPROVED' });
      }
      const { paymentInfo } = await api.createPaymentOrder(currentOrder.orderId);
      setRazorpayOrder(paymentInfo);
      setPaymentStatus('processing');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRejectOrder = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (currentOrder?.status === 'APPROVAL_REQUIRED') await api.rejectOrder(currentOrder.orderId);
      handleReset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const simulate = async (success) => {
    if (!currentOrder || !razorpayOrder?.simulated || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.verifyPayment({
        orderId: currentOrder.orderId,
        razorpayOrderId: razorpayOrder.razorpayOrderId,
        razorpayPaymentId: 'pay_test_' + Date.now(),
        razorpaySignature: success ? 'MOCK_SUCCESS_SIGNATURE' : 'INVALID_SIGNATURE_MOCK',
      });
      setPaymentStatus(result.success && result.status === 'PAID' ? 'success' : 'failure');
    } catch (err) {
      setPaymentStatus('unknown');
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    setError(null);
    setRazorpayOrder(null);
    setStage('idle');
    setPrompt('');
    setAgentResponse(null);
    setCurrentOrder(null);
    setPaymentStatus('idle');
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 20px' }}>

      {/* Top Banner Header */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div className="pill-badge badge-indigo" style={{ padding: '6px 16px', marginBottom: '12px' }}>
          <Sparkles size={14} />
          INTELLIGENT AGENTIC COMMERCE
        </div>
        <h1 style={{ fontSize: '2.4rem', fontWeight: 800, color: '#f8fafc', letterSpacing: '-0.02em', marginBottom: '8px' }}>
          What would you like to buy today?
        </h1>
        <p style={{ fontSize: '0.95rem', color: '#94a3b8', maxWidth: '540px', margin: '0 auto' }}>
          Describe what you're looking for. QuickCart AI will rank options, check stock, verify safety policies, and ask for your approval.
        </p>
      </div>

      {/* Error Alert if any */}
      {error && (
        <div style={{
          background: 'rgba(244, 63, 94, 0.1)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          padding: '14px 20px',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '24px',
          color: '#fda4af',
          fontSize: '0.85rem'
        }}>
          <AlertCircle size={20} color="#f43f5e" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero Prompt Input Box */}
      <div className="glass-panel-glow" style={{ padding: '8px', borderRadius: '20px', marginBottom: '28px' }}>
        <form onSubmit={(e) => { e.preventDefault(); handleSendPrompt(); }} style={{ display: 'flex', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1, padding: '0 16px', gap: '12px' }}>
            <Bot size={22} color="#a5b4fc" />
            <input
              type="text"
              placeholder='e.g., "Find good wireless headphones under ₹2,000"'
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={busy || !!currentOrder || stage === 'thinking' || stage === 'approval'}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                color: '#f8fafc',
                fontSize: '1rem',
                padding: '12px 0'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={busy || !prompt.trim() || stage === 'thinking' || stage === 'approval'}
            className="btn-primary"
            style={{ borderRadius: '14px', padding: '12px 24px' }}
          >
            <Send size={18} />
            <span>Find for me</span>
          </button>
        </form>
      </div>

      {/* Quick Prompts Pills */}
      {stage === 'idle' && (
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '40px' }}>
          {quickPrompts.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                onClick={() => { setPrompt(item.label); handleSendPrompt(item.label); }}
                className="btn-secondary"
                style={{ borderRadius: '9999px', padding: '8px 18px', fontSize: '0.8rem' }}
              >
                <Icon size={14} color="#a5b4fc" />
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Stage 2: Thinking & Progress */}
      {stage === 'thinking' && (
        <AgentProgress />
      )}

      {/* Stage 3: Recommendation Card */}
      {stage === 'recommendation' && agentResponse && (
        <div>
          {!agentResponse.product ? (
            <div className="glass-panel-glow animate-fade-in" style={{ padding: '28px', textAlign: 'center', margin: '0 auto 24px auto', maxWidth: '640px' }}>
              <p style={{ color: '#a5b4fc', fontSize: '1rem', lineHeight: '1.6' }}>{agentResponse.message}</p>
            </div>
          ) : (
            <RecommendationCard
              recommendation={agentResponse}
              onProceedToPurchase={handleProceedToApproval}
              busy={busy}
            />
          )}
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <button disabled={busy} onClick={handleRejectOrder} className="btn-secondary" style={{ fontSize: '0.85rem' }}>
              <RefreshCw size={14} />
              Start New Search
            </button>
          </div>
        </div>
      )}

      {/* Stage 4: Approval Card Gate */}
      {stage === 'approval' && agentResponse && (
        <ApprovalCard
          order={currentOrder}
          product={agentResponse.product}
          onApprove={handleApproveOrder}
          onReject={handleRejectOrder}
          isApproving={busy}
          spendingLimit={agentResponse.spendingLimit}
        />
      )}

      {/* Stage 5: Payment Modal */}
      <PaymentModal
        status={paymentStatus}
        orderId={currentOrder?.orderId}
        amount={currentOrder?.amount || agentResponse?.product?.price}
        paymentInfo={razorpayOrder}
        busy={busy}
        onSimulateSuccess={() => simulate(true)}
        onSimulateFailure={() => simulate(false)}
        onViewAudit={() => onViewAudit(currentOrder?.orderId)}
        onClose={handleReset}
      />
    </div>
  );
}
