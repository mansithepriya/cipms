import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  GraduationCap,
  FolderKanban,
  CheckSquare,
  Clock,
  UserPlus,
  BarChart3,
  Activity,
  Layers
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import { RoleBadge, StatusBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

export function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAdminData() {
      try {
        const res = await api.get('/analytics/dashboard');
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        console.error('Failed to load admin dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAdminData();
  }, []);

  if (loading) return <LoadingSpinner message="Loading institutional governance console..." />;

  const platform = data?.platform || {};
  const projectStats = platform.projects || {};
  const userStats = platform.users || {};
  const domainStats = platform.domainStats || [];
  const activities = platform.recentActivities || [];

  const domainChartData = domainStats.map(d => ({
    name: d.domain.length > 18 ? d.domain.substring(0, 16) + '...' : d.domain,
    count: parseInt(d.count || 0, 10)
  }));

  const userPieData = [
    { name: 'Students', value: parseInt(userStats.total_students || 0, 10), color: '#15803D' },
    { name: 'Team Leaders', value: parseInt(userStats.total_leaders || 0, 10), color: '#854D0E' },
    { name: 'Faculty', value: parseInt(userStats.total_faculty || 0, 10), color: '#D4AF37' },
    { name: 'Admins', value: parseInt(userStats.total_admins || 0, 10), color: '#6B1E2A' }
  ].filter(d => d.value > 0);

  return (
    <div className="page-container animate-fade-in">
      {/* Banner */}
      <div className="cipms-card" style={{
        background: 'linear-gradient(135deg, #FBF8F9 0%, #FFFFFF 100%)',
        borderLeft: '4px solid var(--color-error)',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-error)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            System Administrator Console
          </span>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)', marginTop: '0.2rem' }}>
            Governance Overview: {user?.name}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
            Institution-wide audit, user authentication management, and compliance metrics
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/admin/users" className="btn btn-primary btn-sm">
            <UserPlus size={16} />
            <span>Manage Users</span>
          </Link>
          <Link to="/reports" className="btn btn-secondary btn-sm">
            <BarChart3 size={16} />
            <span>Audit Reports</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard
          title="Total Users"
          value={userStats.total_users || 0}
          subtitle={`${userStats.total_students || 0} students, ${userStats.total_faculty || 0} faculty`}
          icon={Users}
          color="primary"
          to="/admin/users"
        />
        <StatCard
          title="Total Projects"
          value={projectStats.total_projects || 0}
          subtitle={`${projectStats.active_projects || 0} active, ${projectStats.completed_projects || 0} completed`}
          icon={FolderKanban}
          color="accent"
          to="/projects"
        />
        <StatCard
          title="Pending Reviews"
          value={projectStats.pending_review_projects || 0}
          subtitle="Awaiting coordinator evaluation"
          icon={Clock}
          color={projectStats.pending_review_projects > 0 ? 'warning' : 'success'}
          to="/reviews"
        />
        <StatCard
          title="System Security"
          value="100%"
          subtitle="RBAC & Passwords Hashed"
          icon={ShieldCheck}
          color="success"
        />
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Domain Distribution */}
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>
            Projects by Innovation Domain
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Academic focus areas distribution across enrolled teams
          </p>

          <div style={{ height: '240px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainChartData} margin={{ top: 10, right: 20, left: 0, bottom: 25 }}>
                <XAxis dataKey="name" stroke="var(--color-text-subtle)" fontSize={11} interval={0} angle={-20} textAnchor="end" />
                <YAxis allowDecimals={false} stroke="var(--color-text-subtle)" fontSize={11} />
                <Tooltip formatter={(value) => [`${value} projects`, 'Count']} />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Role Distribution */}
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>
            User Population by Role
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Authorized active accounts in the database
          </p>

          <div style={{ height: '200px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={userPieData} innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                  {userPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value} users`, name]} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1.25rem', fontSize: '0.8rem', marginTop: '0.5rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#15803D' }} />
                Students ({userStats.total_students || 0})
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#D4AF37' }} />
                Faculty ({userStats.total_faculty || 0})
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#6B1E2A' }} />
                Admins ({userStats.total_admins || 0})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Platform Activity Audit Trail */}
      <div className="cipms-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
              Institutional Activity Audit Log
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              Real-time audit trail of project creation, task completions, and evaluations
            </p>
          </div>
        </div>

        <div className="cipms-table-container">
          <table className="cipms-table">
            <thead>
              <tr>
                <th>Action Code</th>
                <th>Details</th>
                <th>Initiator</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--color-text-subtle)' }}>
                    No audit records available.
                  </td>
                </tr>
              ) : (
                activities.map(act => (
                  <tr key={act.id}>
                    <td>
                      <span className="badge badge-primary" style={{ fontFamily: 'monospace', fontSize: '0.725rem' }}>
                        {act.action}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{act.details}</td>
                    <td>{act.user_name}</td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                      {act.created_at}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
