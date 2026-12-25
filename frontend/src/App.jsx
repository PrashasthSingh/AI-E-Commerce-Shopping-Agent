import React, { useState } from 'react';
import { Navbar } from './components/layout/Navbar';
import { Shopping } from './pages/Shopping';
import { Orders } from './pages/Orders';
import { Audit } from './pages/Audit';

export default function App() {
  const [activeTab, setActiveTab] = useState('shopping'); // shopping | orders | audit

  const [auditOrder, setAuditOrder] = useState('');
  const handleViewAudit = (orderId) => {
    setAuditOrder(orderId || '');
    setActiveTab('audit');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar activeTab={activeTab} setActiveTab={tab => { setAuditOrder(''); setActiveTab(tab); }} />

      <main style={{ flex: 1, paddingBottom: '40px' }}>
        {activeTab === 'shopping' && (
          <Shopping onViewAudit={handleViewAudit} />
        )}

        {activeTab === 'orders' && (
          <Orders onViewOrderAudit={handleViewAudit} />
        )}

        {activeTab === 'audit' && (
          <Audit initialOrderId={auditOrder} />
        )}
      </main>

      <footer style={{
        textAlign: 'center',
        padding: '20px',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        fontSize: '0.75rem',
        color: '#64748b'
      }}>
        QuickCart AI Commerce • Catalog recommendations and simulated checkout
      </footer>
    </div>
  );
}
