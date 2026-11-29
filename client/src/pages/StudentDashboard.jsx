import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  CheckSquare,
  Clock,
  AlertCircle,
  PlusCircle,
  Compass,
  ArrowRight,
  TrendingUp,
  Calendar
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import { StatusBadge, PriorityBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const res = await api.get('/analytics/dashboard');
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        console.error('Failed to load student dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner message="Loading your student workspace..." />;

  const myProjects = data?.roleSpecific?.myProjects || [];
  const taskStats = data?.roleSpecific?.myTaskStats || {
    assigned_tasks: 0,
    completed_tasks: 0,
    pending_tasks: 0,
    in_progress_tasks: 0,
    overdue_tasks: 0
  };
  const upcomingDeadlines = data?.roleSpecific?.upcomingDeadlines || [];
  const weeklyTaskActivity = data?.roleSpecific?.weeklyTaskActivity || [];
  const activities = data?.platform?.recentActivities || [];

  // Chart dataset for task completion donut
  const taskPieData = [
    { name: 'Completed', value: parseInt(taskStats.completed_tasks || 0, 10), color: '#15803D' },
    { name: 'In Progress', value: parseInt(taskStats.in_progress_tasks || 0, 10), color: '#D4AF37' },
    { name: 'Pending', value: parseInt(taskStats.pending_tasks || 0, 10), color: '#6B1E2A' }
  ].filter(d => d.value > 0);

  // Chart dataset for project progress comparison
  const projectBarData = myProjects.map(p => ({
    name: p.title.length > 20 ? p.title.substring(0, 18) + '...' : p.title,
    progress: p.progress_percentage || 0
  }));

  return (
    <div className="page-container animate-fade-in">
      {/* Welcome Banner */}
      <div className="cipms-card" style={{
        background: 'linear-gradient(135deg, #FAF7F6 0%, #FFFFFF 100%)',
        borderLeft: '4px solid var(--color-primary)',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Student Workspace
          </span>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)', marginTop: '0.2rem' }}>
            Welcome back, {user?.name}!
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
            {user?.department} • {user?.academic_year}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/projects/new" className="btn btn-primary btn-sm">
            <PlusCircle size={16} />
            <span>Create New Project</span>
          </Link>
          <Link to="/projects" className="btn btn-secondary btn-sm">
            <Compass size={16} />
            <span>Explore Projects</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard
          title="Projects Joined"
          value={myProjects.length}
          subtitle="Active academic projects"
          icon={FolderKanban}
          color="primary"
          to="/projects?my_projects=true"
        />
        <StatCard
          title="Assigned Tasks"
          value={taskStats.assigned_tasks || 0}
          subtitle={`${taskStats.completed_tasks || 0} completed`}
          icon={CheckSquare}
          color="accent"
          to="/tasks"
        />
        <StatCard
          title="Pending Tasks"
          value={(parseInt(taskStats.pending_tasks || 0, 10) + parseInt(taskStats.in_progress_tasks || 0, 10))}
          subtitle="In progress & pending"
          icon={Clock}
          color="info"
          to="/tasks"
        />
        <StatCard
          title="Overdue Tasks"
          value={taskStats.overdue_tasks || 0}
          subtitle={taskStats.overdue_tasks > 0 ? 'Requires immediate action' : 'All deadlines on track'}
          icon={AlertCircle}
          color={taskStats.overdue_tasks > 0 ? 'error' : 'success'}
          to="/tasks"
        />
      </div>

      {/* Visual Charts & Progress */}
      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Task Distribution Donut */}
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>
            Task Completion Distribution
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Personal task breakdown by completion status
          </p>

          {taskPieData.length > 0 ? (
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskPieData}
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {taskPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} tasks`, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '1.25rem', fontSize: '0.8rem', marginTop: '0.5rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#15803D' }} />
                  Completed ({taskStats.completed_tasks})
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#D4AF37' }} />
                  In Progress ({taskStats.in_progress_tasks})
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#6B1E2A' }} />
                  Pending ({taskStats.pending_tasks})
                </span>
              </div>
            </div>
          ) : (
            <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)', fontSize: '0.875rem' }}>
              No tasks currently assigned.
            </div>
          )}
        </div>

        {/* Project Progress Comparison */}
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>
            My Projects Progress
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Calculated automatically via (Completed Tasks / Total Tasks) × 100
          </p>

          {projectBarData.length > 0 ? (
            <div style={{ height: '220px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={projectBarData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <XAxis type="number" domain={[0, 100]} unit="%" stroke="var(--color-text-subtle)" fontSize={11} />
                  <YAxis type="category" dataKey="name" stroke="var(--color-text-subtle)" fontSize={11} width={100} />
                  <Tooltip formatter={(value) => [`${value}%`, 'Progress']} />
                  <Bar dataKey="progress" fill="var(--color-primary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)', fontSize: '0.875rem' }}>
              You haven't joined any projects yet.
            </div>
          )}
        </div>
      </div>

      {/* Weekly Task Activity Bar Chart */}
      <div className="cipms-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Calendar size={18} color="var(--color-primary)" />
          <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)' }}>
            Weekly Task Activity
          </h3>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
          Personal deliverable velocity across the past 7 days (Completed vs Pending Deadlines)
        </p>

        {weeklyTaskActivity.length > 0 ? (
          <div style={{ height: '220px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyTaskActivity} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="day" stroke="var(--color-text-subtle)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="var(--color-text-subtle)" fontSize={11} />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" name="Completed Tasks" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending Deadlines" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)', fontSize: '0.875rem' }}>
            No task activity logged for this week.
          </div>
        )}
      </div>

      {/* Bottom Section: Upcoming Deadlines & Recent Activities */}
      <div className="grid-2">
        {/* Upcoming Deadlines */}
        <div className="cipms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)' }}>Upcoming Deadlines</h3>
            <Link to="/tasks" style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              View All Tasks →
            </Link>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-subtle)', padding: '1rem 0' }}>
              No upcoming pending deadlines. Excellent work!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {upcomingDeadlines.map(task => (
                <div
                  key={task.id}
                  style={{
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-text-main)' }}>
                      {task.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      Project: {task.project_title}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <PriorityBadge priority={task.priority} />
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar size={12} />
                      {task.due_date}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Platform Activities */}
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)', marginBottom: '1rem' }}>
            Recent Activity Feed
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {activities.slice(0, 5).map(act => (
              <div
                key={act.id}
                style={{
                  padding: '0.65rem 0.75rem',
                  borderBottom: '1px solid var(--color-border-subtle)',
                  fontSize: '0.825rem'
                }}
              >
                <div style={{ color: 'var(--color-text-main)', fontWeight: 500 }}>
                  {act.details}
                </div>
                <div style={{ fontSize: '0.725rem', color: 'var(--color-text-subtle)', marginTop: '0.15rem' }}>
                  {act.created_at}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;
