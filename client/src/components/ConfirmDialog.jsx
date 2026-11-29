import React from 'react';
import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Operation',
  message = 'Are you sure you want to perform this action? This operation cannot be undone.',
  confirmText = 'Delete',
  isDestructive = true,
  loading = false
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="460px">
      <div style={{ display: 'flex', gap: '1.15rem', alignItems: 'flex-start' }}>
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          backgroundColor: isDestructive ? 'var(--color-error-bg)' : 'var(--color-warning-bg)',
          color: isDestructive ? 'var(--color-error)' : 'var(--color-warning)',
          border: isDestructive ? '1px solid var(--color-error-border)' : '1px solid var(--color-warning-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}>
          <AlertTriangle size={22} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: '0.925rem', color: 'var(--color-text-main)', marginBottom: '1.65rem', lineHeight: 1.55 }}>
            {message}
          </p>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button 
              type="button" 
              onClick={onClose} 
              className="btn btn-secondary btn-sm"
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="button" 
              onClick={onConfirm} 
              className={`btn btn-sm ${isDestructive ? 'btn-danger' : 'btn-primary'}`}
              disabled={loading}
            >
              {loading ? 'Processing...' : confirmText}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default ConfirmDialog;
