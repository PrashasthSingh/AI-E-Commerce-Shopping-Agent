import React from 'react';
import { Bot, ShoppingBag, ShieldCheck, History } from 'lucide-react';

export function Navbar({ activeTab, setActiveTab }) {
  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 50,
      background: 'rgba(7, 10, 18, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      padding: '14px 24px'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => setActiveTab('shopping')}
          style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
        >
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(99, 102, 241, 0.4)'
          }}>
            <Bot size={24} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#f8fafc' }}>
                QuickCart
              </span>
              <span className="pill-badge badge-indigo" style={{ fontSize: '0.65rem' }}>
                AI AGENT
              </span>
            </div>
            <p style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Autonomous E-Commerce Assistant</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(15, 23, 42, 0.8)', padding: '4px', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
          <button
            onClick={() => setActiveTab('shopping')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: activeTab === 'shopping' ? '#ffffff' : '#94a3b8',
              background: activeTab === 'shopping' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
              border: activeTab === 'shopping' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent'
            }}
          >
            <Bot size={16} />
            AI Shopping
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: activeTab === 'orders' ? '#ffffff' : '#94a3b8',
              background: activeTab === 'orders' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
              border: activeTab === 'orders' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent'
            }}
          >
            <ShoppingBag size={16} />
            Orders
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: activeTab === 'audit' ? '#ffffff' : '#94a3b8',
              background: activeTab === 'audit' ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
              border: activeTab === 'audit' ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid transparent'
            }}
          >
            <History size={16} />
            Audit Trail
          </button>
        </nav>

        {/* Razorpay Test Mode Badge */}
        <div className="pill-badge badge-emerald" style={{ padding: '6px 14px', fontSize: '0.75rem' }}>
          <ShieldCheck size={14} />
          Razorpay Test Mode
        </div>
      </div>
    </header>
  );
}
