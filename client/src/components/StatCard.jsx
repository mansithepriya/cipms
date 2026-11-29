import React from 'react';
import { Link } from 'react-router-dom';

export function StatCard({ title, value, subtitle, icon: Icon, color = 'primary', to, trend }) {
  const CardWrapper = to ? Link : 'div';

  const iconColors = {
    primary: {
      bg: 'linear-gradient(135deg, #F7EFF1 0%, #EEDBE0 100%)',
      color: 'var(--color-primary)',
      border: '1px solid #E8D0D5'
    },
    accent: {
      bg: 'linear-gradient(135deg, #FAF6E8 0%, #F5ECC9 100%)',
      color: 'var(--color-accent-dark)',
      border: '1px solid #F0E2AA'
    },
    success: {
      bg: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)',
      color: 'var(--color-success)',
      border: '1px solid var(--color-success-border)'
    },
    warning: {
      bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
      color: 'var(--color-warning)',
      border: '1px solid var(--color-warning-border)'
    },
    error: {
      bg: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
      color: 'var(--color-error)',
      border: '1px solid var(--color-error-border)'
    },
    info: {
      bg: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
      color: 'var(--color-info)',
      border: '1px solid var(--color-info-border)'
    }
  };

  const style = iconColors[color] || iconColors.primary;

  return (
    <CardWrapper 
      to={to} 
      className="cipms-card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        textDecoration: 'none',
        cursor: to ? 'pointer' : 'default',
        padding: '1.4rem 1.5rem',
        borderRadius: 'var(--radius-md)'
      }}
    >
      <div style={{ flex: 1, minWidth: 0, paddingRight: '0.75rem' }}>
        <div style={{
          fontSize: '0.75rem',
          fontWeight: 700,
          color: 'var(--color-text-muted)',
          marginBottom: '0.4rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          {title}
        </div>
        
        <div style={{
          fontSize: '1.95rem',
          fontWeight: 800,
          color: 'var(--color-primary-dark)',
          lineHeight: 1.1,
          letterSpacing: '-0.03em'
        }}>
          {value}
        </div>
        
        {(subtitle || trend) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.4rem' }}>
            {trend && (
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: trend.startsWith('+') ? 'var(--color-success)' : 'var(--color-text-muted)'
              }}>
                {trend}
              </span>
            )}
            {subtitle && (
              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>
                {subtitle}
              </span>
            )}
          </div>
        )}
      </div>

      {Icon && (
        <div style={{
          width: '50px',
          height: '50px',
          borderRadius: 'var(--radius-md)',
          background: style.bg,
          color: style.color,
          border: style.border,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: 'var(--shadow-xs)'
        }}>
          <Icon size={24} />
        </div>
      )}
    </CardWrapper>
  );
}

export default StatCard;
