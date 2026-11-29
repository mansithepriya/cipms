import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
  FileText,
  Star,
  ExternalLink,
  MessageSquare,
  Users,
  Flag,
  Calendar,
  Search,
  Eye,
  TrendingUp,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import { StatusBadge, PriorityBadge } from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function FacultyDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Table filter & search state
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Review Evaluation Modal state
  const [selectedProject, setSelectedProject] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [comments, setComments] = useState('');
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [reviewError, setReviewError] = useState('');

  // Team & Milestone Inspection Modal state
  const [inspectProject, setInspectProject] = useState(null);
  const [inspectTab, setInspectTab] = useState('team'); // 'team' | 'milestones'

  const loadDashboard = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await api.get('/analytics/dashboard');
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load faculty dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleOpenReview = (project) => {
    setSelectedProject(project);
    setReviewStatus(project.status === 'revision_required' ? 'Revision Required' : 'Approved');
    setComments('');
    setRating(5);
    setReviewSuccess('');
    setReviewError('');
  };

  const handleOpenInspect = (project, defaultTab = 'team') => {
    setInspectProject(project);
    setInspectTab(defaultTab);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!comments.trim()) {
      setReviewError('Feedback comments are required.');
      return;
    }

    try {
      setSubmitting(true);
      setReviewError('');
      await api.post(`/reviews/project/${selectedProject.id}`, {
        status: reviewStatus,
        comments: comments.trim(),
        rating
      });
      setReviewSuccess('Evaluation rubric submitted successfully! Project status has been updated.');
      setTimeout(() => {
        setSelectedProject(null);
        loadDashboard(true);
      }, 1200);
    } catch (err) {
      setReviewError(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  // Extract metrics & lists
  const assignedProjects = useMemo(() => data?.roleSpecific?.assignedProjects || [], [data]);
  const awaitingCount = data?.roleSpecific?.awaitingReviewCount ?? assignedProjects.filter(p => p.status === 'under_review' || p.status === 'revision_required').length;
  const activeCount = data?.roleSpecific?.activeCount ?? assignedProjects.filter(p => p.status === 'in_progress').length;
  const completedCount = data?.roleSpecific?.completedCount ?? assignedProjects.filter(p => p.status === 'completed').length;
  const attentionCount = data?.roleSpecific?.requiringAttentionCount ?? assignedProjects.filter(
    p => p.status === 'under_review' || p.status === 'revision_required' || (p.overdue_task_count && p.overdue_task_count > 0)
  ).length;

  const upcomingDeadlines = useMemo(() => data?.roleSpecific?.upcomingDeadlines || [], [data]);
  const upcomingMilestones = useMemo(() => data?.roleSpecific?.upcomingMilestones || [], [data]);
  const recentReviews = useMemo(() => data?.roleSpecific?.recentReviews || [], [data]);

  // Filtered assigned projects
  const filteredProjects = useMemo(() => {
    return assignedProjects.filter(p => {
      // Status filter
      if (activeFilter === 'under_review') {
        if (p.status !== 'under_review' && p.status !== 'revision_required') return false;
      } else if (activeFilter === 'in_progress') {
        if (p.status !== 'in_progress') return false;
      } else if (activeFilter === 'completed') {
        if (p.status !== 'completed') return false;
      } else if (activeFilter === 'attention') {
        const needsAttn = p.status === 'under_review' || p.status === 'revision_required' || (p.overdue_task_count && p.overdue_task_count > 0);
        if (!needsAttn) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = p.title?.toLowerCase().includes(query);
        const matchesDomain = p.domain?.toLowerCase().includes(query);
        const matchesLeader = p.leader_name?.toLowerCase().includes(query) || p.leader_email?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDomain && !matchesLeader) return false;
      }

      return true;
    });
  }, [assignedProjects, activeFilter, searchQuery]);

  if (loading) return <LoadingSpinner message="Loading faculty evaluation workspace..." />;

  return (
    <div className="page-container animate-fade-in">
      {/* Header Banner */}
      <div className="cipms-card" style={{
        background: 'linear-gradient(135deg, #FAF8F5 0%, #FFFFFF 100%)',
        borderLeft: '4px solid var(--color-primary)',
        marginBottom: '2rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: 'var(--color-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              backgroundColor: 'rgba(107, 30, 42, 0.08)',
              padding: '0.2rem 0.5rem',
              borderRadius: 'var(--radius-sm)'
            }}>
              Faculty Mentorship Console
            </span>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
              Semester Academic Year 2026-2027
            </span>
          </div>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)', margin: 0, fontWeight: 700 }}>
            {user?.name}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            {user?.department || 'Computer Science & Engineering'} • Academic Project Coordinator & Mentor
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            onClick={() => loadDashboard(true)}
            className="btn btn-secondary btn-sm"
            title="Refresh metrics"
            disabled={refreshing}
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Syncing...' : 'Sync'}</span>
          </button>
          <Link to="/reviews" className="btn btn-primary btn-sm">
            <Award size={15} />
            <span>Review Submissions Hub</span>
          </Link>
          <Link to="/reports" className="btn btn-secondary btn-sm">
            <FileText size={15} />
            <span>Course Reports</span>
          </Link>
          <Link to="/projects" className="btn btn-secondary btn-sm">
            <ExternalLink size={15} />
            <span>All Projects</span>
          </Link>
        </div>
      </div>

      {/* 5 KPI StatCards (Master Spec Requirement) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div onClick={() => setActiveFilter('all')} style={{ cursor: 'pointer' }}>
          <StatCard
            title="Assigned Projects"
            value={assignedProjects.length}
            subtitle="Total mentorship portfolio"
            icon={FolderKanban}
            color="primary"
          />
        </div>
        <div onClick={() => setActiveFilter('under_review')} style={{ cursor: 'pointer' }}>
          <StatCard
            title="Awaiting Review"
            value={awaitingCount}
            subtitle={awaitingCount > 0 ? "Pending faculty verdict" : "All evaluations up to date"}
            icon={Clock}
            color={awaitingCount > 0 ? "warning" : "neutral"}
          />
        </div>
        <div onClick={() => setActiveFilter('in_progress')} style={{ cursor: 'pointer' }}>
          <StatCard
            title="Currently Active"
            value={activeCount}
            subtitle="In active sprint cycles"
            icon={TrendingUp}
            color="info"
          />
        </div>
        <div onClick={() => setActiveFilter('attention')} style={{ cursor: 'pointer' }}>
          <StatCard
            title="Requires Attention"
            value={attentionCount}
            subtitle="Overdue or revision needed"
            icon={AlertTriangle}
            color={attentionCount > 0 ? "error" : "neutral"}
          />
        </div>
        <div onClick={() => setActiveFilter('completed')} style={{ cursor: 'pointer' }}>
          <StatCard
            title="Projects Completed"
            value={completedCount}
            subtitle="Successfully defended"
            icon={CheckCircle2}
            color="success"
          />
        </div>
      </div>

      {/* Mentored Projects Evaluation & Inspection Table */}
      <div className="cipms-card" style={{ marginBottom: '2rem' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', color: 'var(--color-primary-dark)', margin: 0, fontWeight: 700 }}>
                Assigned Student Projects
              </h3>
              <span className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'}
              </span>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '0.2rem', margin: 0 }}>
              Inspect team rosters, monitor milestone deliverables, and submit structured evaluation rubrics
            </p>
          </div>

          {/* Search bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ position: 'relative', minWidth: '240px' }}>
              <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-subtle)' }} />
              <input
                type="text"
                className="form-input"
                style={{ paddingLeft: '2.2rem', fontSize: '0.825rem', height: '36px' }}
                placeholder="Search title, domain, leader..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {searchQuery && (
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSearchQuery('')}
                style={{ height: '36px' }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '1px solid var(--color-border)',
          paddingBottom: '0.75rem',
          marginBottom: '1.25rem',
          overflowX: 'auto'
        }}>
          {[
            { id: 'all', label: 'All Projects', count: assignedProjects.length },
            { id: 'under_review', label: 'Awaiting Review', count: awaitingCount },
            { id: 'in_progress', label: 'In Progress', count: activeCount },
            { id: 'attention', label: 'Requires Attention', count: attentionCount },
            { id: 'completed', label: 'Completed', count: completedCount }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              style={{
                padding: '0.35rem 0.75rem',
                fontSize: '0.825rem',
                fontWeight: activeFilter === tab.id ? 600 : 500,
                color: activeFilter === tab.id ? 'var(--color-primary)' : 'var(--color-text-muted)',
                backgroundColor: activeFilter === tab.id ? 'rgba(107, 30, 42, 0.08)' : 'transparent',
                borderRadius: 'var(--radius-sm)',
                border: activeFilter === tab.id ? '1px solid var(--color-primary-light)' : '1px solid transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.15s ease'
              }}
            >
              <span>{tab.label}</span>
              <span style={{
                fontSize: '0.7rem',
                padding: '0.1rem 0.4rem',
                borderRadius: '999px',
                backgroundColor: activeFilter === tab.id ? 'var(--color-primary)' : 'var(--color-surface-sunken)',
                color: activeFilter === tab.id ? '#FFFFFF' : 'var(--color-text-subtle)'
              }}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="cipms-table-container">
          <table className="cipms-table">
            <thead>
              <tr>
                <th>Project Details</th>
                <th>Team & Leader</th>
                <th>Sprint Progress</th>
                <th>Milestones</th>
                <th>Status</th>
                <th>Reviews</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                    <EmptyState
                      icon={FolderKanban}
                      title="No matching projects found"
                      description={
                        searchQuery
                          ? `No assigned projects match the search query "${searchQuery}".`
                          : "No projects match the selected filter criteria."
                      }
                      actionLabel={searchQuery ? "Clear Search" : "Show All Projects"}
                      onAction={() => {
                        setSearchQuery('');
                        setActiveFilter('all');
                      }}
                    />
                  </td>
                </tr>
              ) : (
                filteredProjects.map(p => {
                  const hasOverdue = p.overdue_task_count > 0;
                  return (
                    <tr key={p.id}>
                      <td style={{ maxWidth: '240px' }}>
                        <Link
                          to={`/projects/${p.id}`}
                          style={{
                            fontWeight: 600,
                            color: 'var(--color-text)',
                            textDecoration: 'none',
                            display: 'block',
                            marginBottom: '0.2rem'
                          }}
                          className="hover-primary"
                        >
                          {p.title}
                        </Link>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                            {p.domain}
                          </span>
                          {hasOverdue && (
                            <span className="badge badge-error" style={{ fontSize: '0.7rem' }} title={`${p.overdue_task_count} overdue tasks`}>
                              {p.overdue_task_count} overdue
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 500, fontSize: '0.85rem' }}>{p.leader_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', marginBottom: '0.35rem' }}>
                          {p.leader_email}
                        </div>
                        <button
                          onClick={() => handleOpenInspect(p, 'team')}
                          className="btn btn-secondary btn-sm"
                          style={{
                            padding: '0.15rem 0.45rem',
                            fontSize: '0.725rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}
                          title="Inspect team member roster"
                        >
                          <Users size={12} />
                          <span>{p.members?.length || p.member_count || 1} Members</span>
                        </button>
                      </td>

                      <td style={{ minWidth: '140px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem', color: 'var(--color-text-muted)' }}>
                          <span>{p.completed_task_count || 0}/{p.task_count || 0} tasks</span>
                          <span style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{p.progress_percentage}%</span>
                        </div>
                        <ProgressBar percentage={p.progress_percentage} height={6} />
                      </td>

                      <td>
                        <button
                          onClick={() => handleOpenInspect(p, 'milestones')}
                          className="btn btn-secondary btn-sm"
                          style={{
                            padding: '0.2rem 0.5rem',
                            fontSize: '0.75rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem'
                          }}
                          title="Monitor project milestones"
                        >
                          <Flag size={12} style={{ color: 'var(--color-accent)' }} />
                          <span>
                            {p.completed_milestone_count || 0}/{p.milestone_count || 0} Met
                          </span>
                        </button>
                      </td>

                      <td>
                        <StatusBadge status={p.status} />
                      </td>

                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          {p.avg_rating ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text)' }}>
                              <Star size={13} fill="var(--color-accent)" color="var(--color-accent)" />
                              {p.avg_rating}
                            </span>
                          ) : null}
                          <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                            {p.review_count || 0} rev
                          </span>
                        </div>
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleOpenReview(p)}
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                            title="Submit feedback and evaluation rubric"
                          >
                            <MessageSquare size={13} />
                            <span>Evaluate</span>
                          </button>
                          <button
                            onClick={() => handleOpenInspect(p, 'team')}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
                            title="Inspect project team & milestones"
                          >
                            <Eye size={13} />
                          </button>
                          <Link
                            to={`/projects/${p.id}`}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.25rem 0.45rem', fontSize: '0.75rem' }}
                            title="Open full project workspace"
                          >
                            <ExternalLink size={13} />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Two-Column Master Layout: Upcoming Deadlines & Recent Submissions */}
      <div className="grid-2" style={{ gap: '1.5rem', marginBottom: '2rem' }}>
        {/* Left Column: Upcoming Deliverables & Milestones */}
        <div className="cipms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={18} style={{ color: 'var(--color-primary)' }} />
              <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)', margin: 0, fontWeight: 700 }}>
                Upcoming Project Deadlines
              </h3>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
              Next deliverables
            </span>
          </div>

          {upcomingDeadlines.length === 0 && upcomingMilestones.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-subtle)' }}>
              <Clock size={32} style={{ margin: '0 auto 0.5rem auto', opacity: 0.4 }} />
              <p style={{ margin: 0, fontSize: '0.875rem' }}>No pending deadlines across assigned student projects.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {upcomingDeadlines.slice(0, 4).map(t => (
                <div
                  key={`task-${t.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: '3px solid var(--color-accent)'
                  }}
                >
                  <div style={{ maxWidth: '65%' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      Project: <strong>{t.project_title}</strong> {t.assigned_to_name ? `• ${t.assigned_to_name}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                      Due {t.due_date}
                    </div>
                    <PriorityBadge priority={t.priority} />
                  </div>
                </div>
              ))}

              {upcomingMilestones.slice(0, 3).map(m => (
                <div
                  key={`ms-${m.id}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: '3px solid var(--color-primary)'
                  }}
                >
                  <div style={{ maxWidth: '65%' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Flag size={13} style={{ color: 'var(--color-primary)' }} />
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                        {m.title}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      Project: <strong>{m.project_title}</strong>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                      Target: {m.target_date}
                    </div>
                    <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                      {m.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Recent Submissions & Feedback Feed */}
        <div className="cipms-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={18} style={{ color: 'var(--color-accent)' }} />
              <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)', margin: 0, fontWeight: 700 }}>
                Recent Reviews & Submissions
              </h3>
            </div>
            <Link to="/reviews" style={{ fontSize: '0.775rem', color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'none' }}>
              View All Reviews →
            </Link>
          </div>

          {recentReviews.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-subtle)' }}>
              <MessageSquare size={32} style={{ margin: '0 auto 0.5rem auto', opacity: 0.4 }} />
              <p style={{ margin: 0, fontSize: '0.875rem' }}>No evaluations submitted yet for assigned projects.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {recentReviews.map(r => (
                <div
                  key={r.id}
                  style={{
                    padding: '0.875rem',
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.35rem' }}>
                    <div>
                      <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                        {r.project_title}
                      </span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                        Lead: {r.leader_name} • Reviewed by {r.faculty_name} on {r.review_date}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span className={`badge ${
                        r.status === 'Approved' ? 'badge-success' :
                        r.status === 'Revision Required' ? 'badge-error' : 'badge-warning'
                      }`} style={{ fontSize: '0.7rem' }}>
                        {r.status}
                      </span>
                    </div>
                  </div>

                  {/* Rating stars */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginBottom: '0.4rem' }}>
                    {[1, 2, 3, 4, 5].map(star => (
                      <Star
                        key={star}
                        size={12}
                        fill={star <= (r.rating || 5) ? 'var(--color-accent)' : 'none'}
                        color={star <= (r.rating || 5) ? 'var(--color-accent)' : 'var(--color-border)'}
                      />
                    ))}
                    <span style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--color-primary)', marginLeft: '0.25rem' }}>
                      {r.rating || 5}/5 Stars
                    </span>
                  </div>

                  <p style={{
                    fontSize: '0.825rem',
                    color: 'var(--color-text-muted)',
                    margin: 0,
                    fontStyle: 'italic',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    "{r.comments}"
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Evaluation Modal */}
      {selectedProject && (
        <Modal
          isOpen={!!selectedProject}
          onClose={() => {
            if (!submitting) setSelectedProject(null);
          }}
          title={`Evaluate Project: ${selectedProject.title}`}
          maxWidth="600px"
        >
          {reviewSuccess ? (
            <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
              <CheckCircle2 size={44} style={{ color: 'var(--color-success)', margin: '0 auto 1rem auto' }} />
              <h4 style={{ color: 'var(--color-success)', marginBottom: '0.5rem', fontSize: '1.2rem' }}>
                Evaluation Recorded
              </h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', maxWidth: '400px', margin: '0 auto' }}>
                {reviewSuccess}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview}>
              <div style={{
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--color-surface-subtle)',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.25rem',
                fontSize: '0.85rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span>Team Leader: <strong>{selectedProject.leader_name}</strong></span>
                  <span>Domain: <strong>{selectedProject.domain}</strong></span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Current Status: <StatusBadge status={selectedProject.status} /></span>
                  <span>Progress: <strong>{selectedProject.progress_percentage}%</strong></span>
                </div>
              </div>

              {reviewError && (
                <div className="alert alert-error" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={16} />
                  <span>{reviewError}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Evaluation Status Verdict</label>
                <select
                  className="form-select"
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value)}
                  disabled={submitting}
                >
                  <option value="Approved">Approved (Progressing Satisfactorily)</option>
                  <option value="Revision Required">Revision Required (Demands Action Items)</option>
                  <option value="Under Review">Under Review (Under Faculty Inspection)</option>
                </select>
                <span className="form-hint">
                  {reviewStatus === 'Approved' && 'Marks the project as in-progress and authorizes current deliverables.'}
                  {reviewStatus === 'Revision Required' && 'Flags project status as revision required so students must address remarks.'}
                  {reviewStatus === 'Under Review' && 'Maintains project in faculty review queue pending further inspection.'}
                </span>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Performance Rating (1 to 5 Stars)</label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      disabled={submitting}
                      onClick={() => setRating(star)}
                      style={{
                        color: star <= rating ? 'var(--color-accent)' : 'var(--color-border)',
                        padding: '0.25rem',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease'
                      }}
                    >
                      <Star size={26} fill={star <= rating ? 'var(--color-accent)' : 'none'} />
                    </button>
                  ))}
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, marginLeft: '0.5rem', color: 'var(--color-primary)' }}>
                    {rating} / 5 Stars
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 600 }}>Qualitative Mentorship Feedback *</label>
                <textarea
                  className="form-textarea"
                  placeholder="Detail observations on technical implementation, architecture, test coverage, methodology, and specific required revisions..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={4}
                  required
                  disabled={submitting}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="btn btn-secondary btn-sm"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting Verdict...' : 'Submit Evaluation'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {/* Team Roster & Milestone Inspection Modal (Master Spec Requirement) */}
      {inspectProject && (
        <Modal
          isOpen={!!inspectProject}
          onClose={() => setInspectProject(null)}
          title={`Project Inspection: ${inspectProject.title}`}
          maxWidth="680px"
        >
          <div>
            {/* Modal Subheader */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem 1rem',
              backgroundColor: 'var(--color-surface-subtle)',
              borderRadius: 'var(--radius-md)',
              marginBottom: '1rem',
              fontSize: '0.85rem'
            }}>
              <div>
                <span style={{ color: 'var(--color-text-subtle)' }}>Domain:</span> <strong>{inspectProject.domain}</strong>
                <span style={{ margin: '0 0.5rem' }}>•</span>
                <span style={{ color: 'var(--color-text-subtle)' }}>Lead:</span> <strong>{inspectProject.leader_name}</strong>
              </div>
              <div>
                <StatusBadge status={inspectProject.status} />
              </div>
            </div>

            {/* Modal Tabs */}
            <div style={{
              display: 'flex',
              gap: '0.5rem',
              borderBottom: '1px solid var(--color-border)',
              paddingBottom: '0.5rem',
              marginBottom: '1rem'
            }}>
              <button
                onClick={() => setInspectTab('team')}
                style={{
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  backgroundColor: inspectTab === 'team' ? 'rgba(107, 30, 42, 0.08)' : 'transparent',
                  color: inspectTab === 'team' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                <Users size={15} />
                <span>Team Roster ({inspectProject.members?.length || 1})</span>
              </button>
              <button
                onClick={() => setInspectTab('milestones')}
                style={{
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  backgroundColor: inspectTab === 'milestones' ? 'rgba(107, 30, 42, 0.08)' : 'transparent',
                  color: inspectTab === 'milestones' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                <Flag size={15} />
                <span>Milestones ({inspectProject.milestones?.length || 0})</span>
              </button>
            </div>

            {/* Tab 1: Team Roster */}
            {inspectTab === 'team' && (
              <div>
                <div style={{ marginBottom: '0.75rem', fontSize: '0.825rem', color: 'var(--color-text-muted)' }}>
                  Enrolled students collaborating on this academic project:
                </div>
                {(!inspectProject.members || inspectProject.members.length === 0) ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-subtle)' }}>
                    No additional team members listed beyond project leader {inspectProject.leader_name}.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                    {inspectProject.members.map((m, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.75rem 1rem',
                          backgroundColor: 'var(--color-surface-subtle)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--color-border)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--color-primary)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.825rem'
                          }}>
                            {m.name.charAt(0)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.name}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                              {m.email} • {m.department || 'CSE'}
                            </div>
                          </div>
                        </div>
                        <span className="badge badge-primary" style={{ fontSize: '0.75rem' }}>
                          {m.project_role || 'Team Member'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Milestones */}
            {inspectTab === 'milestones' && (
              <div>
                <div style={{ marginBottom: '0.75rem', fontSize: '0.825rem', color: 'var(--color-text-muted)' }}>
                  Project deliverable checkpoints and completion timelines:
                </div>
                {(!inspectProject.milestones || inspectProject.milestones.length === 0) ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-subtle)' }}>
                    No milestones defined yet by the project leader.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                    {inspectProject.milestones.map((ms) => (
                      <div
                        key={ms.id}
                        style={{
                          padding: '0.75rem 1rem',
                          backgroundColor: 'var(--color-surface-subtle)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--color-border)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Flag size={14} style={{ color: ms.status === 'Completed' ? 'var(--color-success)' : 'var(--color-primary)' }} />
                            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ms.title}</span>
                          </div>
                          <span className={`badge ${
                            ms.status === 'Completed' ? 'badge-success' :
                            ms.status === 'In Progress' ? 'badge-info' : 'badge-neutral'
                          }`} style={{ fontSize: '0.7rem' }}>
                            {ms.status}
                          </span>
                        </div>
                        {ms.description && (
                          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0.25rem 0' }}>
                            {ms.description}
                          </p>
                        )}
                        <div style={{ fontSize: '0.725rem', color: 'var(--color-text-subtle)', marginTop: '0.25rem' }}>
                          Target Date: <strong>{ms.target_date}</strong> {ms.completion_date ? `• Completed on ${ms.completion_date}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', borderTop: '1px solid var(--color-border)', paddingTop: '1rem' }}>
              <button
                type="button"
                onClick={() => setInspectProject(null)}
                className="btn btn-secondary btn-sm"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = inspectProject;
                  setInspectProject(null);
                  handleOpenReview(p);
                }}
                className="btn btn-primary btn-sm"
              >
                <MessageSquare size={14} />
                <span>Evaluate This Project</span>
              </button>
              <Link
                to={`/projects/${inspectProject.id}`}
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={14} />
                <span>Full Details</span>
              </Link>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default FacultyDashboard;
