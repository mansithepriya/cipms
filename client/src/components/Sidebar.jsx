import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Compass,
  CheckSquare,
  Users,
  Flag,
  Award,
  BarChart3,
  Bell,
  Settings,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Sidebar({ collapsed, setCollapsed, onNavClick, isMobile = false }) {
  const { user, isAdmin, isFaculty, isLeader } = useAuth();

  // Determine overview link based on role
  let overviewPath = '/dashboard/student';
  if (isAdmin) overviewPath = '/dashboard/admin';
  else if (isFaculty) overviewPath = '/dashboard/faculty';
  else if (isLeader) overviewPath = '/dashboard/leader';

  const navSections = [
    {
      title: 'WORKSPACE',
      items: [
        { label: 'Overview', to: overviewPath, icon: LayoutDashboard },
        { label: 'My Projects', to: '/projects?my_projects=true', icon: FolderKanban },
        { label: 'Explore Projects', to: '/projects', icon: Compass },
        { label: 'My Tasks', to: '/tasks', icon: CheckSquare }
      ]
    },
    {
      title: 'COLLABORATION',
      items: [
        { label: 'Team Management', to: '/teams', icon: Users },
        { label: 'Milestones', to: '/milestones', icon: Flag },
        { label: 'Faculty Reviews', to: '/reviews', icon: Award }
      ]
    },
    {
      title: 'GOVERNANCE & SYSTEM',
      items: [
        { label: 'Reports & Analytics', to: '/reports', icon: BarChart3 },
        ...(isAdmin ? [{ label: 'User Management', to: '/admin/users', icon: ShieldCheck }] : []),
        { label: 'Notifications', to: '/notifications', icon: Bell },
        { label: 'Settings', to: '/settings', icon: Settings }
      ]
    }
  ];

  return (
    <aside style={{
      width: isMobile ? '100%' : (collapsed ? '74px' : '264px'),
      height: '100%',
      backgroundColor: 'var(--color-surface)',
      borderRight: isMobile ? 'none' : '1px solid var(--color-border)',
      display: 'flex',
      flexDirection: 'column',
      transition: 'width var(--transition-normal)',
      flexShrink: 0,
      zIndex: 20
    }}>
      {/* Brand Header */}
      <div style={{
        height: '68px',
        padding: collapsed ? '0 1rem' : '0 1.25rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        borderBottom: '1px solid var(--color-border)',
        backgroundColor: '#FCFAF9'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', overflow: 'hidden' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-primary)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            boxShadow: '0 2px 6px rgba(107, 30, 42, 0.28)'
          }}>
            <GraduationCap size={22} />
          </div>

          {(!collapsed || isMobile) && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--color-primary-dark)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                CIPMS
              </span>
              <span style={{ fontSize: '0.625rem', color: 'var(--color-accent-dark)', fontWeight: 700, letterSpacing: '0.06em' }}>
                ACADEMIC PORTAL
              </span>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            onClick={onNavClick}
            style={{
              color: 'var(--color-text-muted)',
              padding: '0.35rem',
              borderRadius: 'var(--radius-xs)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Close Menu"
          >
            <X size={20} />
          </button>
        ) : (
          <button 
            onClick={() => setCollapsed(!collapsed)}
            style={{
              color: 'var(--color-text-muted)',
              padding: '0.35rem',
              borderRadius: 'var(--radius-xs)',
              display: collapsed ? 'none' : 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background var(--transition-fast)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            <ChevronLeft size={18} />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav style={{ flex: 1, padding: '1rem 0.65rem', overflowY: 'auto' }}>
        {navSections.map((section, idx) => (
          <div key={section.title} style={{ marginBottom: idx < navSections.length - 1 ? '1.25rem' : '0.5rem' }}>
            {(!collapsed || isMobile) && (
              <div style={{
                fontSize: '0.65rem',
                fontWeight: 700,
                color: 'var(--color-text-subtle)',
                letterSpacing: '0.06em',
                padding: '0.25rem 0.85rem 0.4rem 0.85rem',
                textTransform: 'uppercase'
              }}>
                {section.title}
              </div>
            )}
            {collapsed && !isMobile && idx > 0 && (
              <div style={{ height: '1px', backgroundColor: 'var(--color-border-subtle)', margin: '0.5rem 0.5rem 0.75rem 0.5rem' }} />
            )}

            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      onClick={() => {
                        if (onNavClick) onNavClick();
                      }}
                      style={({ isActive }) => ({
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.85rem',
                        padding: (collapsed && !isMobile) ? '0.75rem 0' : '0.65rem 0.85rem',
                        justifyContent: (collapsed && !isMobile) ? 'center' : 'flex-start',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.865rem',
                        fontWeight: isActive ? 600 : 500,
                        color: isActive ? 'var(--color-primary-dark)' : 'var(--color-text-secondary)',
                        backgroundColor: isActive ? 'var(--color-primary-subtle)' : 'transparent',
                        borderLeft: isActive ? '3px solid var(--color-primary)' : '3px solid transparent',
                        transition: 'all var(--transition-fast)'
                      })}
                      title={(collapsed && !isMobile) ? item.label : undefined}
                    >
                      <Icon size={18} style={{ flexShrink: 0, color: 'inherit' }} />
                      {(!collapsed || isMobile) && <span>{item.label}</span>}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Tagline footer */}
      {(!collapsed || isMobile) && (
        <div style={{
          padding: '1rem 1.25rem',
          borderTop: '1px solid var(--color-border)',
          backgroundColor: '#FAF9F7',
          fontSize: '0.7rem',
          color: 'var(--color-text-subtle)',
          textAlign: 'center',
          letterSpacing: '0.02em',
          lineHeight: 1.4
        }}>
          <strong style={{ color: 'var(--color-text-muted)' }}>IDEAS INTO ACTION.</strong><br />
          <span style={{ color: 'var(--color-accent-dark)', fontWeight: 600 }}>PROJECTS INTO PROGRESS.</span>
        </div>
      )}

      {collapsed && !isMobile && (
        <div style={{ padding: '0.75rem', textAlign: 'center', borderTop: '1px solid var(--color-border)' }}>
          <button 
            onClick={() => setCollapsed(false)}
            style={{
              color: 'var(--color-text-muted)',
              padding: '0.35rem',
              borderRadius: 'var(--radius-xs)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Expand Sidebar"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
