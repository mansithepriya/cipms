import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Users,
  CheckSquare,
  AlertTriangle,
  PlusCircle,
  Flag,
  BarChart3,
  TrendingUp,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import { StatusBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

export function LeaderDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await api.get('/analytics/dashboard');
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        console.error('Failed to load leader dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner message="Loading team leadership workspace..." />;

  const leaderProjects = data?.leaderProjects || [];

  // Aggregated KPIs
  const totalProjects = leaderProjects.length;
  const totalMembers = leaderProjects.reduce((acc, p) => acc + parseInt(p.member_count || 1, 10), 0);
  const totalTasks = leaderProjects.reduce((acc, p) => acc + parseInt(p.total_tasks || 0, 10), 0);
  const completedTasks = leaderProjects.reduce((acc, p) => acc + parseInt(p.completed_tasks || 0, 10), 0);
  const activeTasks = totalTasks - completedTasks;
  const avgProgress = totalProjects > 0
    ? Math.round(leaderProjects.reduce((acc, p) => acc + (p.progress_percentage || 0), 0) / totalProjects)
    : 0;

  const chartData = leaderProjects.map(p => ({
    name: p.title.length > 22 ? p.title.substring(0, 20) + '...' : p.title,
    progress: p.progress_percentage || 0,
    tasks: parseInt(p.total_tasks || 0, 10)
  }));

  return (
    <div className="page-container animate-fade-in">
      {/* Banner */}
      <div className="cipms-card" style={{
        background: 'linear-gradient(135deg, #FFFDF8 0%, #FFFFFF 100%)',
        borderLeft: '4px solid var(--color-accent)',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#856404', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Team Leader Workspace
          </span>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)', marginTop: '0.2rem' }}>
            Leadership Console: {user?.name}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
            Orchestrating {totalProjects} student-led engineering project{totalProjects === 1 ? '' : 's'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/projects/new" className="btn btn-primary btn-sm">
            <PlusCircle size={16} />
            <span>Create Project</span>
          </Link>
          <Link to="/teams" className="btn btn-secondary btn-sm">
            <Users size={16} />
            <span>Manage Team</span>
          </Link>
          <Link to="/reports" className="btn btn-secondary btn-sm">
            <BarChart3 size={16} />
            <span>Reports</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard
          title="Projects Created"
          value={totalProjects}
          subtitle="Under your leadership"
          icon={FolderKanban}
          color="primary"
          to="/projects?my_projects=true"
        />
        <StatCard
          title="Team Members"
          value={totalMembers}
          subtitle="Collaborators across teams"
          icon={Users}
          color="accent"
          to="/teams"
        />
        <StatCard
          title="Active Tasks"
          value={activeTasks}
          subtitle={`${completedTasks} completed out of ${totalTasks}`}
          icon={CheckSquare}
          color="info"
          to="/tasks"
        />
        <StatCard
          title="Avg Completion"
          value={`${avgProgress}%`}
          subtitle="Across your projects"
          icon={TrendingUp}
          color="success"
          to="/reports"
        />
      </div>

      {/* Chart & Projects Table */}
      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>
            Project Completion Percentages
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Mathematical task completion rate: (Completed Tasks / Total Tasks) × 100
          </p>

          {chartData.length > 0 ? (
            <div style={{ height: '240px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-subtle)" />
                  <XAxis dataKey="name" stroke="var(--color-text-subtle)" fontSize={11} interval={0} angle={-15} textAnchor="end" />
                  <YAxis domain={[0, 100]} unit="%" stroke="var(--color-text-subtle)" fontSize={11} />
                  <Tooltip formatter={(value) => [`${value}%`, 'Progress']} />
                  <Bar dataKey="progress" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)' }}>
              No projects created yet.
            </div>
          )}
        </div>

        {/* Quick Operations Panel */}
        <div className="cipms-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>
              Leadership Shortcuts
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              Frequently used actions for team management and progress coordination
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link to="/tasks" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckSquare size={16} /> Manage Task Allocation & Kanban
                </span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/milestones" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Flag size={16} /> Update Milestone Timeline
                </span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/teams" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Users size={16} /> Add or Transfer Team Members
                </span>
                <ArrowRight size={14} />
              </Link>
              <Link to="/reports" className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <BarChart3 size={16} /> Export Project CSV Audit Records
                </span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div style={{
            marginTop: '1.5rem',
            padding: '0.85rem',
            backgroundColor: '#FAF9F8',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--color-border)',
            fontSize: '0.8rem',
            color: 'var(--color-text-muted)'
          }}>
            <strong>Course Advice:</strong> Ensure all task due dates precede faculty review deadlines to maintain high evaluation scores.
          </div>
        </div>
      </div>

      {/* Projects Led Table */}
      <div className="cipms-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>Managed Projects</h3>
          <Link to="/projects?my_projects=true" style={{ fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600 }}>
            View Full List →
          </Link>
        </div>

        <div className="cipms-table-container">
          <table className="cipms-table">
            <thead>
              <tr>
                <th>Project Title</th>
                <th>Domain</th>
                <th>Team Roster</th>
                <th>Tasks</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaderProjects.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.title}</td>
                  <td>{p.domain}</td>
                  <td>{p.member_count} / {p.max_team_size} members</td>
                  <td>{p.completed_tasks} / {p.total_tasks} completed</td>
                  <td style={{ minWidth: '140px' }}>
                    <ProgressBar percentage={p.progress_percentage} height={6} />
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td>
                    <Link to={`/projects/${p.id}`} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem 0.5rem' }}>
                      <ExternalLink size={14} />
                      <span>Details</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default LeaderDashboard;
