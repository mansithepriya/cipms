import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  FolderKanban,
  CheckSquare,
  Award,
  Users,
  ExternalLink
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' or 'unread'

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications');
      if (res.success) {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = notifications.filter(n => {
    if (filter === 'unread') return !n.is_read;
    return true;
  });

  const getIcon = (type) => {
    switch (type) {
      case 'task': return CheckSquare;
      case 'review': return Award;
      case 'team': return Users;
      default: return FolderKanban;
    }
  };

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: '880px' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)' }}>
            Notification Center
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Alerts for task assignments, deadline warnings, team updates, and faculty evaluations
          </p>
        </div>

        {unreadCount > 0 && (
          <button onClick={handleMarkAllAsRead} className="btn btn-secondary btn-sm">
            <CheckCircle2 size={16} /> Mark All as Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="tabs-header" style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={() => setFilter('all')}
          className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
        >
          All Notifications ({notifications.length})
        </button>
        <button
          onClick={() => setFilter('unread')}
          className={`tab-btn ${filter === 'unread' ? 'active' : ''}`}
        >
          Unread Alerts ({unreadCount})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message="Retrieving your alerts..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No notifications to show"
          description={filter === 'unread' ? "You have read all your notifications." : "You have no notifications yet."}
          icon={Bell}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {filtered.map(n => {
            const Icon = getIcon(n.type);
            return (
              <div
                key={n.id}
                className="cipms-card"
                style={{
                  padding: '1.25rem 1.5rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  backgroundColor: n.is_read ? 'var(--color-surface)' : 'var(--color-primary-subtle)',
                  borderLeft: n.is_read ? '1px solid var(--color-border)' : '4px solid var(--color-primary)'
                }}
              >
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: n.is_read ? '#FAF9F8' : '#FFFFFF',
                    color: 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    border: '1px solid var(--color-border)'
                  }}>
                    <Icon size={18} />
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                      <h4 style={{ fontSize: '0.95rem', color: 'var(--color-primary-dark)' }}>
                        {n.title}
                      </h4>
                      {!n.is_read && (
                        <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>New</span>
                      )}
                    </div>

                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-main)', lineHeight: 1.5, marginBottom: '0.5rem' }}>
                      {n.message}
                    </p>

                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                      {n.created_at}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                  {n.link && (
                    <button
                      onClick={() => {
                        handleMarkAsRead(n.id);
                        navigate(n.link);
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                    >
                      <ExternalLink size={13} /> View
                    </button>
                  )}

                  {!n.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(n.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ fontSize: '0.75rem', padding: '0.3rem 0.6rem' }}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default NotificationsPage;
