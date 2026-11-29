import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flag,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  PlusCircle,
  ExternalLink,
  Edit,
  Trash2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function MilestonesPage() {
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Milestone Modal
  const [showModal, setShowModal] = useState(false);
  const [modalProjectId, setModalProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit Milestone Modal
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editStatus, setEditStatus] = useState('Upcoming');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Dialog
  const [deletingMilestone, setDeletingMilestone] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await api.get('/projects');
        if (res.success && res.projects) {
          setProjects(res.projects);
          if (res.projects.length > 0) {
            setModalProjectId(res.projects[0].id.toString());
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadProjects();
  }, []);

  const loadMilestones = async () => {
    try {
      setLoading(true);
      if (selectedProjectId) {
        const res = await api.get(`/projects/${selectedProjectId}`);
        if (res.success && res.project) {
          setMilestones((res.project.milestones || []).map(m => ({
            ...m,
            project_title: res.project.title,
            leader_id: res.project.leader_id
          })));
        }
      } else {
        const res = await api.get('/projects');
        if (res.success && res.projects) {
          const allMs = [];
          for (const p of res.projects) {
            const pRes = await api.get(`/projects/${p.id}`);
            if (pRes.success && pRes.project && pRes.project.milestones) {
              pRes.project.milestones.forEach(m => {
                allMs.push({ ...m, project_title: p.title, leader_id: p.leader_id });
              });
            }
          }
          setMilestones(allMs);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMilestones();
  }, [selectedProjectId]);

  const handleUpdateStatus = async (milestoneId, newStatus) => {
    try {
      await api.put(`/milestones/${milestoneId}`, { status: newStatus });
      loadMilestones();
    } catch (err) {
      alert(err.message || 'Failed to update milestone.');
    }
  };

  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    if (!modalProjectId || !title || !targetDate) return;

    try {
      setSubmitting(true);
      await api.post(`/milestones/project/${modalProjectId}`, {
        title,
        description: desc,
        target_date: targetDate,
        status: 'Upcoming'
      });
      setShowModal(false);
      setTitle('');
      setDesc('');
      loadMilestones();
    } catch (err) {
      alert(err.message || 'Failed to schedule milestone.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (ms) => {
    setEditingMilestone(ms);
    setEditTitle(ms.title);
    setEditDesc(ms.description || '');
    setEditTargetDate(ms.target_date);
    setEditStatus(ms.status);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingMilestone || !editTitle || !editTargetDate) return;

    try {
      setSavingEdit(true);
      await api.put(`/milestones/${editingMilestone.id}`, {
        title: editTitle,
        description: editDesc,
        target_date: editTargetDate,
        status: editStatus
      });
      setEditingMilestone(null);
      loadMilestones();
    } catch (err) {
      alert(err.message || 'Failed to update milestone.');
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeleteMilestone = async () => {
    if (!deletingMilestone) return;
    try {
      setDeleting(true);
      await api.delete(`/milestones/${deletingMilestone.id}`);
      setDeletingMilestone(null);
      loadMilestones();
    } catch (err) {
      alert(err.message || 'Failed to delete milestone.');
    } finally {
      setDeleting(false);
    }
  };

  // Helper to determine approaching or overdue
  const getDeadlineFlag = (targetDate, status) => {
    if (status === 'Completed') return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(targetDate);
    const diffTime = target - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { type: 'overdue', label: 'Overdue' };
    }
    if (diffDays <= 7) {
      return { type: 'approaching', label: `Approaching (${diffDays}d)` };
    }
    return null;
  };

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
            Project Milestone Timeline
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Track academic evaluation gates, demonstration checkpoints, and delivery targets
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <select
            className="form-select"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            style={{ width: 'auto', minWidth: '220px' }}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>

          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            <PlusCircle size={16} /> Schedule Milestone
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading milestones..." />
      ) : milestones.length === 0 ? (
        <EmptyState
          title="No milestones scheduled"
          description="Schedule checkpoints for prototype demos, code reviews, and course submissions."
          actionText="Schedule Milestone"
          onAction={() => setShowModal(true)}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {milestones.map((ms, index) => {
            const flag = getDeadlineFlag(ms.target_date, ms.status);
            const canManage = isAdmin || (user && user.id === ms.leader_id);

            return (
              <div
                key={ms.id}
                className="cipms-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  padding: '1.5rem',
                  borderLeft: `4px solid ${
                    ms.status === 'Completed'
                      ? 'var(--color-success)'
                      : flag?.type === 'overdue'
                      ? 'var(--color-error)'
                      : ms.status === 'In Progress'
                      ? 'var(--color-accent)'
                      : 'var(--color-primary)'
                  }`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    backgroundColor: ms.status === 'Completed' ? 'var(--color-success-bg)' : 'var(--color-primary-subtle)',
                    color: ms.status === 'Completed' ? 'var(--color-success)' : 'var(--color-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    flexShrink: 0
                  }}>
                    {index + 1}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        {ms.project_title}
                      </span>
                      {flag?.type === 'overdue' && (
                        <span className="badge badge-error" style={{ fontSize: '0.65rem' }}>
                          OVERDUE
                        </span>
                      )}
                      {flag?.type === 'approaching' && (
                        <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>
                          {flag.label}
                        </span>
                      )}
                    </div>

                    <h3 style={{ fontSize: '1.1rem', color: 'var(--color-primary-dark)', marginTop: '0.2rem', marginBottom: '0.35rem' }}>
                      {ms.title}
                    </h3>
                    {ms.description && (
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5 }}>
                        {ms.description}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>Target Checkpoint</div>
                    <div style={{
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      color: flag?.type === 'overdue' ? 'var(--color-error)' : 'var(--color-text-main)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}>
                      <Calendar size={13} /> {ms.target_date}
                    </div>
                  </div>

                  <StatusBadge status={ms.status} />

                  {/* Transition dropdown */}
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
                    value={ms.status}
                    onChange={(e) => handleUpdateStatus(ms.id, e.target.value)}
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Delayed">Delayed</option>
                  </select>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Link to={`/projects/${ms.project_id}`} className="btn btn-secondary btn-sm" title="Go to Project">
                      <ExternalLink size={14} />
                    </Link>

                    {canManage && (
                      <>
                        <button
                          onClick={() => openEditModal(ms)}
                          className="btn btn-secondary btn-sm"
                          title="Edit Milestone"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => setDeletingMilestone(ms)}
                          className="btn btn-danger btn-sm"
                          title="Delete Milestone"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Milestone Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Schedule Project Milestone"
      >
        <form onSubmit={handleCreateMilestone}>
          <div className="form-group">
            <label className="form-label">Project</label>
            <select
              className="form-select"
              value={modalProjectId}
              onChange={(e) => setModalProjectId(e.target.value)}
              required
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Milestone Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. System Architecture Sign-off"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Checkpoint Scope & Deliverables</label>
            <textarea
              className="form-textarea"
              placeholder="Describe what deliverables are evaluated during this checkpoint..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Target Completion Date</label>
            <input
              type="date"
              className="form-input"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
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
              {submitting ? 'Scheduling...' : 'Schedule Milestone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Milestone Modal */}
      {editingMilestone && (
        <Modal
          isOpen={!!editingMilestone}
          onClose={() => setEditingMilestone(null)}
          title={`Edit Milestone: ${editingMilestone.title}`}
        >
          <form onSubmit={handleSaveEdit}>
            <div className="form-group">
              <label className="form-label">Milestone Title</label>
              <input
                type="text"
                className="form-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Checkpoint Scope & Deliverables</label>
              <textarea
                className="form-textarea"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                rows={3}
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editTargetDate}
                  onChange={(e) => setEditTargetDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Delayed">Delayed</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setEditingMilestone(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={savingEdit}
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingMilestone}
        onClose={() => setDeletingMilestone(null)}
        onConfirm={confirmDeleteMilestone}
        title="Delete Project Milestone"
        message={`Are you sure you want to delete milestone checkpoint "${deletingMilestone?.title}"?`}
        confirmText="Delete Milestone"
        isDestructive={true}
        loading={deleting}
      />
    </div>
  );
}

export default MilestonesPage;
