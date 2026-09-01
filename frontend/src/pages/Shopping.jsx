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
    if (!text.trim()) return;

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

  const handleProceedToApproval = () => {
    setStage('approval');
  };

  const handleApproveOrder = async () => {
    setError(null);
    setPaymentStatus('processing');

    try {
      let orderIdToApprove = currentOrder?.orderId;

      // If order draft was not created during intent parsing, create order draft now
      if (!orderIdToApprove && agentResponse?.product) {
        const orderRes = await api.createOrder({
          productId: agentResponse.product.id,
          quantity: 1,
          requestedPrice: agentResponse.product.price,
        });
        orderIdToApprove = orderRes.order.orderId;
        setCurrentOrder({
          orderId: orderRes.order.orderId,
          amount: orderRes.order.amount,
          status: orderRes.order.status,
        });
      }

      if (!orderIdToApprove) {
        throw new Error('No product selected for approval.');
      }

      // 1. Approve Order in backend
      await api.approveOrder(orderIdToApprove);

      // 2. Create Razorpay Payment Order
      const paymentRes = await api.createPaymentOrder(orderIdToApprove);
      setRazorpayOrder(paymentRes.paymentInfo);
    } catch (err) {
      console.error('Payment approval error:', err);
      setError(err.message || 'Approval failed');
      setPaymentStatus('idle');
    }
  };

  const handleRejectOrder = async () => {
    if (currentOrder) {
      try {
        await api.rejectOrder(currentOrder.orderId);
      } catch (e) {
        // ignore
      }
    }
    setStage('idle');
    setPrompt('');
    setAgentResponse(null);
    setCurrentOrder(null);
  };

  const handleSimulatePaymentSuccess = async () => {
    if (!currentOrder || !razorpayOrder) return;

    try {
      await api.verifyPayment({
        orderId: currentOrder.orderId,
        razorpayOrderId: razorpayOrder.razorpayOrderId,
        razorpayPaymentId: 'pay_test_' + Date.now(),
        razorpaySignature: 'MOCK_SUCCESS_SIGNATURE',
      });
      setPaymentStatus('success');
    } catch (err) {
      setError(err.message);
      setPaymentStatus('failure');
    }
  };

  const handleSimulatePaymentFailure = async () => {
    if (!currentOrder || !razorpayOrder) return;

    try {
      await api.verifyPayment({
        orderId: currentOrder.orderId,
        razorpayOrderId: razorpayOrder.razorpayOrderId,
        razorpayPaymentId: 'pay_test_' + Date.now(),
        razorpaySignature: 'INVALID_SIGNATURE_MOCK',
      });
    } catch (e) {
      // expected failure
    }
    setPaymentStatus('failure');
  };

  const handleReset = () => {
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
              disabled={stage === 'thinking'}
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
            disabled={!prompt.trim() || stage === 'thinking'}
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
          {agentResponse.action === 'NO_MATCH' ? (
            <div className="glass-panel-glow animate-fade-in" style={{ padding: '28px', textAlign: 'center', margin: '0 auto 24px auto', maxWidth: '640px' }}>
              <p style={{ color: '#a5b4fc', fontSize: '1rem', lineHeight: '1.6' }}>{agentResponse.message}</p>
            </div>
          ) : (
            <RecommendationCard
              recommendation={agentResponse}
              onProceedToPurchase={handleProceedToApproval}
            />
          )}
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <button onClick={handleReset} className="btn-secondary" style={{ fontSize: '0.85rem' }}>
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
          isApproving={paymentStatus === 'processing'}
        />
      )}

      {/* Stage 5: Payment Modal */}
      <PaymentModal
        status={paymentStatus}
        orderId={currentOrder?.orderId}
        amount={currentOrder?.amount || agentResponse?.product?.price}
        paymentInfo={razorpayOrder}
        onSimulateSuccess={handleSimulatePaymentSuccess}
        onSimulateFailure={handleSimulatePaymentFailure}
        onViewAudit={() => { setPaymentStatus('idle'); onViewAudit(); }}
        onClose={handleReset}
      />
    </div>
  );
}
