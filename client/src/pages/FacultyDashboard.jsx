import React, { useEffect, useState } from 'react';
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
  MessageSquare
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import ProgressBar from '../components/ProgressBar';
import { StatusBadge } from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

export function FacultyDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Modal evaluation state
  const [selectedProject, setSelectedProject] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [comments, setComments] = useState('');
  const [rating, setRating] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await api.get('/analytics/dashboard');
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load faculty dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleOpenReview = (project) => {
    setSelectedProject(project);
    setReviewStatus('Approved');
    setComments('');
    setRating(5);
    setReviewSuccess('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!comments.trim()) return;

    try {
      setSubmitting(true);
      await api.post(`/reviews/project/${selectedProject.id}`, {
        status: reviewStatus,
        comments,
        rating
      });
      setReviewSuccess('Review submitted successfully!');
      setTimeout(() => {
        setSelectedProject(null);
        loadDashboard();
      }, 1000);
    } catch (err) {
      alert(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading faculty evaluation workspace..." />;

  const assignedProjects = data?.roleSpecific?.assignedProjects || [];
  const awaitingCount = data?.roleSpecific?.awaitingReviewCount || 0;
  const activeCount = assignedProjects.filter(p => p.status === 'in_progress').length;
  const completedCount = assignedProjects.filter(p => p.status === 'completed').length;
  const revisionCount = assignedProjects.filter(p => p.status === 'revision_required').length;

  return (
    <div className="page-container animate-fade-in">
      {/* Banner */}
      <div className="cipms-card" style={{
        background: 'linear-gradient(135deg, #F8F9FA 0%, #FFFFFF 100%)',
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
            Faculty Mentorship Console
          </span>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)', marginTop: '0.2rem' }}>
            {user?.name}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
            {user?.department} • Academic Project Coordinator
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/reviews" className="btn btn-primary btn-sm">
            <Award size={16} />
            <span>Review Submissions Hub</span>
          </Link>
          <Link to="/reports" className="btn btn-secondary btn-sm">
            <FileText size={16} />
            <span>Generate Course Report</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <StatCard
          title="Assigned Projects"
          value={assignedProjects.length}
          subtitle="Mentorship portfolio"
          icon={FolderKanban}
          color="primary"
        />
        <StatCard
          title="Awaiting Review"
          value={awaitingCount}
          subtitle="Requires evaluation"
          icon={Clock}
          color={awaitingCount > 0 ? 'warning' : 'success'}
        />
        <StatCard
          title="Active Projects"
          value={activeCount}
          subtitle="Currently in development"
          icon={CheckSquare}
          color="info"
        />
        <StatCard
          title="Revision Required"
          value={revisionCount}
          subtitle="Action items requested"
          icon={AlertTriangle}
          color="error"
        />
      </div>

      {/* Mentored Projects Evaluation Table */}
      <div className="cipms-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
              Assigned Student Projects
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              Conduct milestone assessments, inspect progress, and submit evaluation rubrics
            </p>
          </div>
        </div>

        <div className="cipms-table-container">
          <table className="cipms-table">
            <thead>
              <tr>
                <th>Project Title</th>
                <th>Domain</th>
                <th>Team Leader</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Reviews</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignedProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-subtle)' }}>
                    No student projects currently assigned to you for mentorship.
                  </td>
                </tr>
              ) : (
                assignedProjects.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.title}</td>
                    <td>{p.domain}</td>
                    <td>
                      <div>{p.leader_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>{p.leader_email}</div>
                    </td>
                    <td style={{ minWidth: '130px' }}>
                      <ProgressBar percentage={p.progress_percentage} height={6} />
                    </td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>
                      <span className="badge badge-neutral">
                        {p.review_count} review{p.review_count === 1 ? '' : 's'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => handleOpenReview(p)}
                          className="btn btn-primary btn-sm"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                        >
                          <MessageSquare size={13} /> Evaluate
                        </button>
                        <Link
                          to={`/projects/${p.id}`}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                        >
                          <ExternalLink size={13} /> View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Evaluation Modal */}
      {selectedProject && (
        <Modal
          isOpen={!!selectedProject}
          onClose={() => setSelectedProject(null)}
          title={`Evaluate Project: ${selectedProject.title}`}
          maxWidth="580px"
        >
          {reviewSuccess ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <CheckCircle2 size={40} style={{ color: 'var(--color-success)', margin: '0 auto 1rem auto' }} />
              <h4 style={{ color: 'var(--color-success)', marginBottom: '0.5rem' }}>{reviewSuccess}</h4>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                The team leader and students have been notified of your evaluation.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview}>
              <div style={{ marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                Lead: <strong>{selectedProject.leader_name}</strong> • Current Progress: <strong>{selectedProject.progress_percentage}%</strong>
              </div>

              <div className="form-group">
                <label className="form-label">Review Evaluation Status</label>
                <select
                  className="form-select"
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value)}
                >
                  <option value="Approved">Approved (Progressing Satisfactorily)</option>
                  <option value="Revision Required">Revision Required (Action Items Demanded)</option>
                  <option value="Pending Review">Pending Review</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Rating (1 to 5 Stars)</label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      style={{
                        color: star <= rating ? 'var(--color-accent)' : 'var(--color-border)',
                        padding: '0.25rem',
                        transition: 'transform var(--transition-fast)'
                      }}
                    >
                      <Star size={24} fill={star <= rating ? 'var(--color-accent)' : 'none'} />
                    </button>
                  ))}
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, marginLeft: '0.5rem', color: 'var(--color-primary)' }}>
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Qualitative Mentorship Feedback</label>
                <textarea
                  className="form-textarea"
                  placeholder="Detail observations on technical feasibility, methodology, documentation, and specific revisions needed..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={4}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="btn btn-secondary btn-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Evaluation'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}

export default FacultyDashboard;
