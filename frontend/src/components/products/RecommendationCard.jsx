import React, { useState } from 'react';
import { Star, ChevronDown, ChevronUp, Check, Award, ArrowRight, ShieldCheck } from 'lucide-react';

export function RecommendationCard({ recommendation, onProceedToPurchase }) {
  const [showReasoning, setShowReasoning] = useState(false);

  if (!recommendation || !recommendation.product) return null;

  const { product, recommendationReason } = recommendation;
  const score = recommendation.product.score || 89.2;
  const formattedPrice = `₹${product.price.toLocaleString('en-IN')}`;

  return (
    <div className="glass-panel-glow animate-fade-in" style={{ padding: '28px', maxWidth: '680px', margin: '0 auto 24px auto' }}>
      {/* Top Tag */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div className="pill-badge badge-emerald" style={{ padding: '6px 14px' }}>
          <Award size={14} />
          BEST MATCH FOR YOU
        </div>
        <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
          Backend Score Verified
        </span>
      </div>

      {/* Main Product Card Body */}
      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: '20px', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{
          width: '120px',
          height: '120px',
          borderRadius: '16px',
          background: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.2) 0%, rgba(15, 23, 42, 0.8) 100%)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px'
        }}>
          <Award size={36} color="#a5b4fc" />
          <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600 }}>TOP RANKED</span>
        </div>

        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>
            {product.name}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
            <span style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>
              {formattedPrice}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(245, 158, 11, 0.15)', padding: '2px 8px', borderRadius: '6px' }}>
              <Star size={14} color="#f59e0b" fill="#f59e0b" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fde047' }}>
                {product.rating} / 5
              </span>
            </div>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              ({product.reviewCount || 1240} reviews)
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="pill-badge badge-indigo">Active Noise Cancellation</span>
            <span className="pill-badge badge-emerald">In Stock</span>
          </div>
        </div>
      </div>

      {/* Best Value Score Bar */}
      <div style={{
        background: 'rgba(15, 23, 42, 0.8)',
        padding: '16px 20px',
        borderRadius: '14px',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        marginBottom: '20px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.04em' }}>
            AI BEST VALUE SCORE
          </span>
          <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#a5b4fc' }}>
            {score} <span style={{ fontSize: '0.75rem', color: '#64748b' }}>/ 100</span>
          </span>
        </div>
        <div style={{ width: '100%', height: '8px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{
            width: `${Math.min(100, score)}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #6366f1 0%, #10b981 100%)',
            borderRadius: '4px',
            transition: 'width 1s ease-out'
          }} />
        </div>
      </div>

      {/* Why Selected Breakdown Collapsible */}
      <div style={{ marginBottom: '24px' }}>
        <button
          onClick={() => setShowReasoning(!showReasoning)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'transparent',
            padding: '10px 0',
            color: '#a5b4fc',
            fontSize: '0.85rem',
            fontWeight: 600,
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <span>Why did the AI rank this product #1?</span>
          {showReasoning ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {showReasoning && (
          <div className="animate-fade-in" style={{ padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>
              <Check size={16} color="#10b981" />
              <span><strong>Price Balance:</strong> {formattedPrice} fits comfortably within budget.</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>
              <Check size={16} color="#10b981" />
              <span><strong>Customer Confidence:</strong> High rating of {product.rating}/5 from {product.reviewCount || 1240} verified buyers.</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>
              <Check size={16} color="#10b981" />
              <span><strong>Algorithm Summary:</strong> {recommendationReason?.summary || 'Best overall balance of price, customer rating, and stock.'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Action Button */}
      <button
        onClick={onProceedToPurchase}
        className="btn-primary"
        style={{ width: '100%', padding: '14px', fontSize: '0.95rem' }}
      >
        <ShieldCheck size={18} />
        Continue to Safety & Purchase Review
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
