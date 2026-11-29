import React from 'react';
import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ message = 'Loading records...' }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '4.5rem 1rem',
      gap: '0.85rem',
      color: 'var(--color-text-muted)'
    }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={34} style={{ color: 'var(--color-primary)', animation: 'spin 1s linear infinite' }} />
        <span style={{
          position: 'absolute',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-accent)'
        }} />
      </div>
      <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-text-secondary)', letterSpacing: '-0.01em' }}>
        {message}
      </span>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default LoadingSpinner;
