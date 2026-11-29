import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  User,
  LogOut,
  Settings,
  Shield,
  CheckCircle2,
  Menu,
  GraduationCap,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './Badge';
import api from '../services/api';

export function Navbar({ onMobileMenuToggle }) {
  const { user, logout, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Fetch notifications
  useEffect(() => {
    if (!user) return;
    async function loadNotifications() {
      try {
        const data = await api.get('/notifications');
        if (data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch (err) {
        // Silently handle notification fetch
      }
    }
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000); // 30s poll
    return () => clearInterval(interval);
  }, [user]);

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleQuickSwitch = async (role) => {
    await demoLogin(role);
    setShowProfileMenu(false);
    if (role === 'admin') navigate('/dashboard/admin');
    else if (role === 'faculty') navigate('/dashboard/faculty');
    else if (role === 'leader') navigate('/dashboard/leader');
    else navigate('/dashboard/student');
  };

  return (
    <header style={{
      height: '68px',
      backgroundColor: 'rgba(255, 255, 255, 0.94)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--color-border)',
      padding: '0 2rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 30
    }}>
      {/* Left section: mobile hamburger & breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <button 
          onClick={onMobileMenuToggle} 
          style={{ display: 'none', color: 'var(--color-text-main)' }}
          className="mobile-menu-btn"
          title="Toggle Navigation Menu"
        >
          <Menu size={22} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.2rem 0.65rem',
            backgroundColor: 'var(--color-primary-subtle)',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--color-primary-border)',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: 'var(--color-primary)'
          }}>
            <Sparkles size={12} />
            <span>SESSION 2026-27</span>
          </div>

          <span style={{ color: 'var(--color-border-dark)' }}>•</span>

          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-secondary)', letterSpacing: '-0.01em' }}>
            Software Development Fundamentals (CSE Sem III)
          </span>
        </div>
      </div>

      {/* Right section: Notifications & User Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Notifications Popover */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              backgroundColor: 'var(--color-surface)',
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-primary)';
              e.currentTarget.style.backgroundColor = '#FAF9F7';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.backgroundColor = 'var(--color-surface)';
            }}
            title="Notifications"
          >
            <Bell size={18} style={{ color: 'var(--color-text-secondary)' }} />
            {unreadCount > 0 && (
              <span 
                className="pulse-badge"
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  backgroundColor: 'var(--color-error)',
                  color: '#FFFFFF',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  borderRadius: 'var(--radius-full)',
                  minWidth: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                  boxShadow: '0 1px 3px rgba(220, 38, 38, 0.4)'
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div 
              className="animate-fade-in"
              style={{
                position: 'absolute',
                top: '48px',
                right: 0,
                width: '360px',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-xl)',
                overflow: 'hidden',
                zIndex: 100
              }}
            >
              <div style={{
                padding: '0.85rem 1.15rem',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FAF9F7'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Bell size={16} style={{ color: 'var(--color-primary)' }} />
                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-primary-dark)' }}>
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="badge badge-error" style={{ fontSize: '0.7rem', padding: '0.1rem 0.45rem' }}>
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button 
                    onClick={handleMarkAllRead}
                    style={{ fontSize: '0.75rem', color: 'var(--color-primary)', fontWeight: 600 }}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                    No notifications yet. You're all caught up!
                  </div>
                ) : (
                  notifications.slice(0, 6).map(n => (
                    <div 
                      key={n.id}
                      style={{
                        padding: '0.85rem 1.15rem',
                        borderBottom: '1px solid var(--color-border-subtle)',
                        backgroundColor: n.is_read ? 'transparent' : 'var(--color-primary-subtle)',
                        cursor: 'pointer',
                        transition: 'background-color var(--transition-fast)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = n.is_read ? '#FDFBF9' : '#F2E5E8';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = n.is_read ? 'transparent' : 'var(--color-primary-subtle)';
                      }}
                      onClick={() => {
                        setShowNotifications(false);
                        if (n.link) navigate(n.link);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.2rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.835rem', color: 'var(--color-text-main)' }}>
                          {n.title}
                        </div>
                        {!n.is_read && (
                          <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--color-primary)', flexShrink: 0, marginTop: '4px' }} />
                        )}
                      </div>
                      <div style={{ fontSize: '0.775rem', color: 'var(--color-text-muted)', lineHeight: 1.4 }}>
                        {n.message}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div style={{ padding: '0.65rem', textAlign: 'center', borderTop: '1px solid var(--color-border)', backgroundColor: '#FAF9F7' }}>
                <Link 
                  to="/notifications" 
                  onClick={() => setShowNotifications(false)}
                  style={{ fontSize: '0.815rem', color: 'var(--color-primary)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  View All Notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.35rem 0.65rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-surface)',
              transition: 'all var(--transition-fast)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-primary)';
              e.currentTarget.style.backgroundColor = '#FAF9F7';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.backgroundColor = 'var(--color-surface)';
            }}
          >
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--color-primary)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(107, 30, 42, 0.25)'
            }}>
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>

            <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-main)', lineHeight: 1.2 }}>
                {user?.name || 'Guest User'}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)' }}>
                {user?.role === 'admin' ? 'Administrator' : (user?.role === 'faculty' ? 'Faculty Coordinator' : (user?.role === 'leader' ? 'Team Leader' : 'Student'))}
              </span>
            </div>

            <ChevronDown size={14} style={{ color: 'var(--color-text-subtle)', marginLeft: '0.2rem' }} />
          </button>

          {/* Profile Menu Dropdown */}
          {showProfileMenu && (
            <div 
              className="animate-fade-in"
              style={{
                position: 'absolute',
                top: '48px',
                right: 0,
                width: '280px',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-xl)',
                padding: '0.75rem',
                zIndex: 100
              }}
            >
              <div style={{ padding: '0.5rem 0.5rem 0.75rem 0.5rem', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--color-primary-dark)' }}>{user?.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>{user?.email}</div>
                <RoleBadge role={user?.role} />
              </div>

              {/* Demo Role Quick Switcher */}
              <div style={{ padding: '0.75rem 0.5rem', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ fontSize: '0.675rem', fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.45rem' }}>
                  Switch Demo Persona:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                  {[
                    { key: 'student', label: 'Student' },
                    { key: 'leader', label: 'Team Lead' },
                    { key: 'faculty', label: 'Faculty' },
                    { key: 'admin', label: 'Admin' }
                  ].map(p => {
                    const isCurrent = user?.role === p.key;
                    return (
                      <button 
                        key={p.key}
                        onClick={() => handleQuickSwitch(p.key)} 
                        className="btn btn-sm" 
                        style={{
                          fontSize: '0.75rem',
                          padding: '0.35rem 0.5rem',
                          backgroundColor: isCurrent ? 'var(--color-primary)' : 'var(--color-surface)',
                          color: isCurrent ? '#FFFFFF' : 'var(--color-text-main)',
                          border: isCurrent ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                          fontWeight: isCurrent ? 700 : 500
                        }}
                      >
                        {p.label} {isCurrent && '✓'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ padding: '0.5rem 0' }}>
                <Link
                  to="/profile"
                  onClick={() => setShowProfileMenu(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.65rem',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    color: 'var(--color-text-main)',
                    borderRadius: 'var(--radius-sm)',
                    transition: 'background var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAF9F7'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <User size={16} style={{ color: 'var(--color-text-muted)' }} /> My Profile
                </Link>

                <Link
                  to="/settings"
                  onClick={() => setShowProfileMenu(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.65rem',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    color: 'var(--color-text-main)',
                    borderRadius: 'var(--radius-sm)',
                    transition: 'background var(--transition-fast)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAF9F7'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <Settings size={16} style={{ color: 'var(--color-text-muted)' }} /> Account Settings
                </Link>

                <button
                  onClick={handleLogout}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.65rem',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    color: 'var(--color-error)',
                    width: '100%',
                    textAlign: 'left',
                    borderRadius: 'var(--radius-sm)',
                    transition: 'background var(--transition-fast)',
                    marginTop: '0.25rem'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-error-bg)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <LogOut size={16} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
