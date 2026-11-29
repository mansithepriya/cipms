import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export function AppShell() {
  const { user, loading } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner message="Authenticating session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="app-layout">
      {/* Desktop Sidebar */}
      <div className="sidebar-desktop">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      </div>

      {/* Mobile Sidebar Off-Canvas Drawer */}
      {mobileOpen && (
        <>
          <div 
            className="sidebar-mobile-backdrop" 
            onClick={() => setMobileOpen(false)} 
            aria-label="Close navigation overlay"
          />
          <div className="sidebar-mobile-drawer">
            <Sidebar 
              collapsed={false} 
              setCollapsed={() => {}} 
              onNavClick={() => setMobileOpen(false)} 
              isMobile={true} 
            />
          </div>
        </>
      )}

      {/* Main Content Area */}
      <div className="main-content">
        <Navbar onMobileMenuToggle={() => setMobileOpen(!mobileOpen)} />
        <main style={{ flex: 1, minWidth: 0 }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppShell;
