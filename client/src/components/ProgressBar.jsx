import React from 'react';

export function ProgressBar({ percentage = 0, showLabel = true, height = 8, label = 'Progress' }) {
  const safePercentage = Math.min(100, Math.max(0, Math.round(percentage || 0)));

  let fillClass = '';
  let statusColor = 'var(--color-primary)';
  if (safePercentage === 100) {
    fillClass = 'complete';
    statusColor = 'var(--color-success)';
  } else if (safePercentage >= 50) {
    fillClass = 'in-progress';
    statusColor = 'var(--color-accent-dark)';
  }

  return (
    <div style={{ width: '100%' }}>
      {showLabel && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', marginBottom: '0.35rem', fontWeight: 600 }}>
          <span style={{ color: 'var(--color-text-muted)' }}>{label}</span>
          <span style={{ color: statusColor, fontVariantNumeric: 'tabular-nums' }}>
            {safePercentage}%
          </span>
        </div>
      )}
      <div className="progress-container" style={{ height: `${height}px` }}>
        <div 
          className={`progress-bar-fill ${fillClass}`} 
          style={{ width: `${safePercentage}%` }} 
        />
      </div>
    </div>
  );
}

export default ProgressBar;
