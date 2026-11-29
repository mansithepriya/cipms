import React from 'react';
import { FolderSearch } from 'lucide-react';
import { Link } from 'react-router-dom';

export function EmptyState({
  title = 'No records found',
  description = 'There are no items matching your criteria at this moment.',
  icon: Icon = FolderSearch,
  actionText,
  actionTo,
  onAction
}) {
  return (
    <div className="cipms-card" style={{
      textAlign: 'center',
      padding: '3.75rem 2rem',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      borderStyle: 'dashed',
      borderColor: 'var(--color-border-dark)',
      backgroundColor: '#FAF9F7'
    }}>
      <div style={{
        width: '60px',
        height: '60px',
        borderRadius: '50%',
        backgroundColor: 'var(--color-primary-subtle)',
        color: 'var(--color-primary)',
        border: '1px solid var(--color-primary-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '1.25rem',
        boxShadow: '0 2px 6px rgba(107, 30, 42, 0.08)'
      }}>
        <Icon size={28} />
      </div>

      <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '0.4rem', fontWeight: 700 }}>
        {title}
      </h3>
      <p style={{ maxWidth: '440px', fontSize: '0.875rem', color: 'var(--color-text-muted)', lineHeight: 1.55, marginBottom: actionText ? '1.5rem' : '0' }}>
        {description}
      </p>

      {actionText && actionTo && (
        <Link to={actionTo} className="btn btn-primary btn-sm">
          {actionText}
        </Link>
      )}

      {actionText && onAction && !actionTo && (
        <button onClick={onAction} className="btn btn-primary btn-sm">
          {actionText}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
