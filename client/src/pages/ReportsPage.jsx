import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  PieChart as PieIcon,
  TrendingUp,
  FolderKanban,
  CheckSquare,
  AlertTriangle,
  Calendar,
  Filter,
  Printer
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

const COLORS = ['#6B1E2A', '#D4AF37', '#15803D', '#0284C7', '#78716C', '#DC2626'];

export function ReportsPage() {
  const [data, setData] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [filterProject, setFilterProject] = useState('');
  const [filterDomain, setFilterDomain] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');

  // Export States
  const [downloadingProjects, setDownloadingProjects] = useState(false);
  const [downloadingTasks, setDownloadingTasks] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [dashRes, projRes, taskRes] = await Promise.all([
          api.get('/analytics/dashboard'),
          api.get('/projects'),
          api.get('/tasks')
        ]);

        if (dashRes.success) setData(dashRes);
        if (projRes.success && projRes.projects) setAllProjects(projRes.projects);
        if (taskRes.success && taskRes.tasks) setAllTasks(taskRes.tasks);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleDownloadProjectsCSV = async () => {
    try {
      setDownloadingProjects(true);
      const blob = await api.get('/analytics/export/projects');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cipms_projects_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download projects CSV.');
    } finally {
      setDownloadingProjects(false);
    }
  };

  const handleDownloadTasksCSV = async () => {
    try {
      setDownloadingTasks(true);
      const blob = await api.get('/analytics/export/tasks');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cipms_tasks_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert('Failed to download tasks CSV.');
    } finally {
      setDownloadingTasks(false);
    }
  };

  const handlePrintReport = () => {
    window.print();
  };

  if (loading) return <LoadingSpinner message="Generating analytical models from database..." />;

  // Filter projects according to controls
  const filteredProjects = allProjects.filter(p => {
    if (filterProject && p.id.toString() !== filterProject) return false;
    if (filterDomain && p.domain !== filterDomain) return false;
    if (filterStatus && p.status !== filterStatus) return false;
    if (filterStartDate && new Date(p.start_date) < new Date(filterStartDate)) return false;
    if (filterEndDate && new Date(p.end_date) > new Date(filterEndDate)) return false;
    return true;
  });

  // Filter tasks based on filtered projects or direct criteria
  const filteredProjectIds = new Set(filteredProjects.map(p => p.id));
  const filteredTasks = allTasks.filter(t => {
    if (!filteredProjectIds.has(t.project_id)) return false;
    if (filterStartDate && t.due_date && new Date(t.due_date) < new Date(filterStartDate)) return false;
    if (filterEndDate && t.due_date && new Date(t.due_date) > new Date(filterEndDate)) return false;
    return true;
  });

  // Calculate filtered stats
  const totalProjects = filteredProjects.length;
  const activeProjects = filteredProjects.filter(p => p.status === 'in_progress').length;
  const completedProjects = filteredProjects.filter(p => p.status === 'completed').length;
  const underReviewProjects = filteredProjects.filter(p => p.status === 'under_review' || p.status === 'revision_required').length;
  const avgProgress = totalProjects > 0
    ? Math.round(filteredProjects.reduce((acc, p) => acc + (p.progress_percentage || 0), 0) / totalProjects)
    : 0;

  const totalTasks = filteredTasks.length;
  const completedTasks = filteredTasks.filter(t => t.status === 'Completed').length;
  const inProgressTasks = filteredTasks.filter(t => t.status === 'In Progress').length;
  const pendingTasks = filteredTasks.filter(t => t.status === 'Pending').length;
  const overdueTasks = filteredTasks.filter(t => t.is_overdue === 1 || (t.status !== 'Completed' && new Date(t.due_date) < new Date())).length;

  // Status breakdown
  const statusCounts = {};
  filteredProjects.forEach(p => {
    statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
  });
  const projectStatusPie = Object.keys(statusCounts).map((status, idx) => ({
    name: status.replace('_', ' ').toUpperCase(),
    value: statusCounts[status],
    color: COLORS[idx % COLORS.length]
  }));

  // Task distribution pie
  const taskPieData = [
    { name: 'Completed', value: completedTasks, color: '#15803D' },
    { name: 'In Progress', value: inProgressTasks, color: '#D4AF37' },
    { name: 'Pending', value: pendingTasks, color: '#6B1E2A' }
  ].filter(d => d.value > 0);

  // Domain breakdown
  const domainCounts = {};
  filteredProjects.forEach(p => {
    domainCounts[p.domain] = (domainCounts[p.domain] || 0) + 1;
  });
  const domainBarData = Object.keys(domainCounts).map(domain => ({
    name: domain.length > 20 ? domain.substring(0, 18) + '...' : domain,
    projects: domainCounts[domain]
  }));

  return (
    <div className="page-container animate-fade-in">
      {/* Header with CSV & Print Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.75rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)' }}>
            Institutional Reports & Innovation Analytics
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Quantitative evaluation metrics, task delivery velocity, and accredited CSV/PDF exports
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={handleDownloadProjectsCSV}
            className="btn btn-secondary btn-sm"
            disabled={downloadingProjects}
          >
            <Download size={14} />
            <span>{downloadingProjects ? 'Exporting...' : 'Export Projects CSV'}</span>
          </button>
          <button
            onClick={handleDownloadTasksCSV}
            className="btn btn-secondary btn-sm"
            disabled={downloadingTasks}
          >
            <FileSpreadsheet size={14} />
            <span>{downloadingTasks ? 'Exporting...' : 'Export Tasks CSV'}</span>
          </button>
          <button
            onClick={handlePrintReport}
            className="btn btn-primary btn-sm"
          >
            <Printer size={14} />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Interactive Filter Bar */}
      <div className="cipms-card" style={{ padding: '1.25rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-primary)' }}>
          <Filter size={15} /> Filter Analytics & Reports
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Project</label>
            <select
              className="form-select"
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
            >
              <option value="">All Projects</option>
              {allProjects.map(p => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Domain</label>
            <select
              className="form-select"
              value={filterDomain}
              onChange={(e) => setFilterDomain(e.target.value)}
            >
              <option value="">All Domains</option>
              <option value="Web & Mobile Applications">Web & Mobile Applications</option>
              <option value="AI & Machine Learning">AI & Machine Learning</option>
              <option value="Cloud & Distributed Systems">Cloud & Distributed Systems</option>
              <option value="IoT & Embedded Systems">IoT & Embedded Systems</option>
              <option value="Cybersecurity & Blockchain">Cybersecurity & Blockchain</option>
              <option value="Data Engineering & Analytics">Data Engineering & Analytics</option>
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Status</label>
            <select
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="under_review">Under Review</option>
              <option value="revision_required">Revision Required</option>
            </select>
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>Start Date From</label>
            <input
              type="date"
              className="form-input"
              value={filterStartDate}
              onChange={(e) => setFilterStartDate(e.target.value)}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>End Date Until</label>
            <input
              type="date"
              className="form-input"
              value={filterEndDate}
              onChange={(e) => setFilterEndDate(e.target.value)}
            />
          </div>
        </div>

        {(filterProject || filterDomain || filterStatus || filterStartDate || filterEndDate) && (
          <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              onClick={() => {
                setFilterProject('');
                setFilterDomain('');
                setFilterStatus('');
                setFilterStartDate('');
                setFilterEndDate('');
              }}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard
          title="Total Projects"
          value={totalProjects}
          subtitle={`${activeProjects} active • ${completedProjects} completed`}
          icon={FolderKanban}
          color="primary"
        />
        <StatCard
          title="Deliverables Tracked"
          value={totalTasks}
          subtitle={`${completedTasks} completed • ${pendingTasks} pending`}
          icon={CheckSquare}
          color="accent"
        />
        <StatCard
          title="Average Progress"
          value={`${avgProgress}%`}
          subtitle="Strict task completion formula"
          icon={TrendingUp}
          color="success"
        />
        <StatCard
          title="Overdue Tasks"
          value={overdueTasks}
          subtitle={overdueTasks > 0 ? 'Requires attention' : 'All deliverables on schedule'}
          icon={AlertTriangle}
          color={overdueTasks > 0 ? 'error' : 'success'}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Project Status Breakdown */}
        <div className="cipms-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <PieIcon size={18} color="var(--color-primary)" />
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)' }}>
              Project Lifecycle Distribution
            </h3>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Distribution across review and completion stages
          </p>

          {projectStatusPie.length > 0 ? (
            <div style={{ height: '240px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectStatusPie}
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {projectStatusPie.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} projects`, name]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)' }}>
              No project records matching current filters.
            </div>
          )}
        </div>

        {/* Task Completion Breakdown */}
        <div className="cipms-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <CheckSquare size={18} color="var(--color-accent)" />
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)' }}>
              Task Deliverable Status Breakdown
            </h3>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            Delivery execution states across filtered scope
          </p>

          {taskPieData.length > 0 ? (
            <div style={{ height: '240px', width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskPieData}
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {taskPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} tasks`, name]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)' }}>
              No deliverables found for active criteria.
            </div>
          )}
        </div>
      </div>

      {/* Domain Distribution Bar Chart */}
      <div className="cipms-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <BarChart3 size={18} color="var(--color-primary)" />
          <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)' }}>
            Domain Distribution & Capstone Concentrations
          </h3>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
          Project density across CSE academic specializations
        </p>

        {domainBarData.length > 0 ? (
          <div style={{ height: '260px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainBarData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" fontSize={11} stroke="var(--color-text-subtle)" />
                <YAxis allowDecimals={false} fontSize={11} stroke="var(--color-text-subtle)" />
                <Tooltip formatter={(value) => [`${value} projects`, 'Total Projects']} />
                <Bar dataKey="projects" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div style={{ height: '260px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-subtle)' }}>
            No domain information available for filtered projects.
          </div>
        )}
      </div>
    </div>
  );
}

export default ReportsPage;
