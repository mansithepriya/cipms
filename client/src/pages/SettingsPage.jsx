import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Lock,
  Bell,
  Server,
  CheckCircle2,
  AlertCircle,
  Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export function SettingsPage() {
  const { user } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Preference switches
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [taskReminders, setTaskReminders] = useState(true);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordSuccess('');
    setPasswordError('');

    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    try {
      setUpdatingPassword(true);
      await api.put(`/users/${user.id}`, { password });
      setPasswordSuccess('Password successfully updated!');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: '820px' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)' }}>
          Platform Settings & Security
        </h2>
        <p style={{ fontSize: '0.875rem' }}>
          Configure authentication credentials, notification triggers, and inspect system architecture
        </p>
      </div>

      {/* Security: Password Update */}
      <div className="cipms-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-primary-subtle)',
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Lock size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>Change Password</h3>
            <p style={{ fontSize: '0.8rem' }}>Update your bcrypt-hashed authentication password</p>
          </div>
        </div>

        {passwordSuccess && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem',
            backgroundColor: 'var(--color-success-bg)',
            color: 'var(--color-success)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1rem',
            fontSize: '0.85rem'
          }}>
            <CheckCircle2 size={16} />
            <span>{passwordSuccess}</span>
          </div>
        )}

        {passwordError && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem',
            backgroundColor: 'var(--color-error-bg)',
            color: 'var(--color-error)',
            borderRadius: 'var(--radius-sm)',
            marginBottom: '1rem',
            fontSize: '0.85rem'
          }}>
            <AlertCircle size={16} />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Re-type new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={updatingPassword}
            >
              {updatingPassword ? 'Saving Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Notification Preferences */}
      <div className="cipms-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-accent-subtle)',
            color: '#856404',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Bell size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>Notification Triggers</h3>
            <p style={{ fontSize: '0.8rem' }}>Control what events dispatch in-app notifications</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: '#FAF9F8', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Task Assignment & Deadline Warnings</div>
              <div style={{ fontSize: '0.775rem', color: 'var(--color-text-muted)' }}>Receive alerts when team leaders assign tasks or when due dates approach</div>
            </div>
            <input
              type="checkbox"
              checked={taskReminders}
              onChange={(e) => setTaskReminders(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)', width: '18px', height: '18px' }}
            />
          </label>

          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: '#FAF9F8', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Faculty Evaluation Directives</div>
              <div style={{ fontSize: '0.775rem', color: 'var(--color-text-muted)' }}>Instant notifications when faculty coordinators submit reviews or request revisions</div>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => setEmailAlerts(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)', width: '18px', height: '18px' }}
            />
          </label>
        </div>
      </div>

      {/* System Information Card */}
      <div className="cipms-card" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-info-bg)',
            color: 'var(--color-info)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Server size={18} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>Academic System Specifications</h3>
            <p style={{ fontSize: '0.8rem' }}>Runtime environment and deployment metadata</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', fontSize: '0.85rem' }}>
          <div style={{ backgroundColor: '#FAF9F8', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.75rem' }}>Course & Cohort</div>
            <div style={{ fontWeight: 600 }}>Software Development Fundamentals • Sem III</div>
          </div>
          <div style={{ backgroundColor: '#FAF9F8', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.75rem' }}>Primary Database Driver</div>
            <div style={{ fontWeight: 600 }}>MySQL 8.0+ / mysql2 (with embedded test fallback)</div>
          </div>
          <div style={{ backgroundColor: '#FAF9F8', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.75rem' }}>Authentication Protocol</div>
            <div style={{ fontWeight: 600 }}>JWT via Secure HTTP-Only Cookies</div>
          </div>
          <div style={{ backgroundColor: '#FAF9F8', padding: '0.75rem', borderRadius: 'var(--radius-sm)' }}>
            <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.75rem' }}>Frontend Framework</div>
            <div style={{ fontWeight: 600 }}>React 18 + Vite + Recharts</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
