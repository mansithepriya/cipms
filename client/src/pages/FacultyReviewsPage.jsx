import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Star,
  CheckCircle2,
  AlertTriangle,
  Clock,
  PlusCircle,
  ExternalLink,
  MessageSquare,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/Badge';
import Modal from '../components/Modal';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function FacultyReviewsPage() {
  const { user, isFaculty, isAdmin } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verdictFilter, setVerdictFilter] = useState('All');

  // Submit Review Modal
  const [showModal, setShowModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [status, setStatus] = useState('Approved');
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = async () => {
    try {
      setLoading(true);
      const [revRes, projRes] = await Promise.all([
        api.get('/reviews'),
        api.get('/projects')
      ]);

      if (revRes.success) {
        setReviews(revRes.reviews || []);
      }
      if (projRes.success && projRes.projects) {
        setProjects(projRes.projects);
        if (projRes.projects.length > 0) {
          setSelectedProjectId(projRes.projects[0].id.toString());
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedProjectId || !comments.trim()) return;

    try {
      setSubmitting(true);
      await api.post(`/reviews/project/${selectedProjectId}`, {
        status,
        rating,
        comments
      });
      setShowModal(false);
      setComments('');
      loadReviews();
    } catch (err) {
      alert(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredReviews = reviews.filter(r => {
    if (verdictFilter === 'All') return true;
    return r.status === verdictFilter;
  });

  return (
    <div className="page-container animate-fade-in">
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
            Faculty Evaluations & Mentorship Feedback
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Structured qualitative reviews, scoring rubrics, and project approval directives
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {(isFaculty || isAdmin) && (
            <button onClick={() => setShowModal(true)} className="btn btn-primary">
              <PlusCircle size={16} /> Submit Evaluation
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="cipms-card" style={{ padding: '0.75rem 1.25rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['All', 'Approved', 'Revision Required', 'Pending Review'].map(v => (
            <button
              key={v}
              onClick={() => setVerdictFilter(v)}
              className={`tab-btn ${verdictFilter === v ? 'active' : ''}`}
              style={{ padding: '0.4rem 0.85rem' }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading review assessments..." />
      ) : filteredReviews.length === 0 ? (
        <EmptyState
          title="No evaluations found"
          description="There are no reviews matching the selected filter criteria."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {filteredReviews.map(r => (
            <div key={r.id} className="cipms-card" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                    <span className="badge badge-primary">{r.project_domain}</span>
                    <StatusBadge status={r.status} />
                  </div>

                  <h3 style={{ fontSize: '1.25rem', color: 'var(--color-primary-dark)' }}>
                    <Link to={`/projects/${r.project_id}`} style={{ color: 'inherit' }}>
                      {r.project_title}
                    </Link>
                  </h3>

                  <div style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                    Leader: <strong>{r.leader_name}</strong> • Faculty Evaluator: <strong>{r.faculty_name}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '0.15rem', color: 'var(--color-accent)', justifyContent: 'flex-end', marginBottom: '0.2rem' }}>
                      {[...Array(r.rating || 5)].map((_, i) => (
                        <Star key={i} size={16} fill="var(--color-accent)" />
                      ))}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                      Evaluated on {r.review_date}
                    </div>
                  </div>

                  <Link to={`/projects/${r.project_id}`} className="btn btn-secondary btn-sm">
                    <ExternalLink size={14} /> View Hub
                  </Link>
                </div>
              </div>

              <div style={{
                backgroundColor: '#FAF9F8',
                padding: '1.15rem 1.25rem',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--color-border)',
                lineHeight: 1.6,
                fontSize: '0.9rem',
                color: 'var(--color-text-main)'
              }}>
                <strong style={{ color: 'var(--color-primary-dark)' }}>Mentorship Feedback: </strong>
                "{r.comments}"
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Review Submission Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Submit Project Evaluation"
      >
        <form onSubmit={handleSubmitReview}>
          <div className="form-group">
            <label className="form-label">Select Project</label>
            <select
              className="form-select"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              required
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.domain})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Review Verdict</label>
            <select
              className="form-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="Approved">Approved (Progressing Satisfactorily)</option>
              <option value="Revision Required">Revision Required (Action Items Demanded)</option>
              <option value="Under Review">Under Review (Under Faculty Inspection)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Score Rating (1-5 Stars)</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  style={{
                    color: s <= rating ? 'var(--color-accent)' : 'var(--color-border)',
                    padding: '0.2rem'
                  }}
                >
                  <Star size={24} fill={s <= rating ? 'var(--color-accent)' : 'none'} />
                </button>
              ))}
              <span style={{ fontSize: '0.85rem', fontWeight: 600, marginLeft: '0.5rem', color: 'var(--color-primary)' }}>
                {rating} / 5
              </span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Detailed Qualitative Feedback</label>
            <textarea
              className="form-textarea"
              placeholder="Detail technical observations, strengths, code quality, and specific action items needed..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setShowModal(false)}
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
      </Modal>
    </div>
  );
}

export default FacultyReviewsPage;
