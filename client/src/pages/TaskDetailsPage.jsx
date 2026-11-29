import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckSquare,
  Clock,
  Calendar,
  AlertTriangle,
  FolderKanban,
  User,
  ArrowLeft,
  Edit,
  Trash2,
  CheckCircle2,
  ChevronRight,
  Activity,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function TaskDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [projectMembers, setProjectMembers] = useState([]);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAssignee, setEditAssignee] = useState('');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [editStatus, setEditStatus] = useState('Pending');
  const [saving, setSaving] = useState(false);

  // Delete Dialog State
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Status transition state
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadTask = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/tasks/${id}`);
      if (res.success && res.task) {
        setTask(res.task);
        setEditTitle(res.task.title || '');
        setEditDesc(res.task.description || '');
        setEditAssignee(res.task.assigned_to ? res.task.assigned_to.toString() : '');
        setEditPriority(res.task.priority || 'Medium');
        setEditDueDate(res.task.due_date || '');
        setEditStatus(res.task.status || 'Pending');
      } else {
        setError('Task could not be found.');
      }
    } catch (err) {
      setError(err.message || 'Failed to load task details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTask();
  }, [id]);

  // Load project members for edit modal
  useEffect(() => {
    async function loadMembers() {
      if (!task?.project_id) return;
      try {
        const res = await api.get(`/projects/${task.project_id}/members`);
        if (res.success && res.members) {
          setProjectMembers(res.members);
        }
      } catch (err) {
        console.error('Failed to load project members:', err);
      }
    }
    if (task?.project_id) {
      loadMembers();
    }
  }, [task?.project_id]);

  const handleUpdateStatus = async (newStatus) => {
    try {
      setUpdatingStatus(true);
      const res = await api.patch(`/tasks/${id}/status`, { status: newStatus });
      if (res.success) {
        loadTask();
      }
    } catch (err) {
      alert(err.message || 'Failed to update task status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTitle || !editAssignee || !editDueDate) return;

    try {
      setSaving(true);
      const res = await api.put(`/tasks/${id}`, {
        title: editTitle,
        description: editDesc,
        assigned_to: parseInt(editAssignee, 10),
        priority: editPriority,
        due_date: editDueDate,
        status: editStatus
      });
      if (res.success) {
        setShowEditModal(false);
        loadTask();
      }
    } catch (err) {
      alert(err.message || 'Failed to update task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setDeleting(true);
      const res = await api.delete(`/tasks/${id}`);
      if (res.success) {
        navigate('/tasks');
      }
    } catch (err) {
      alert(err.message || 'Failed to delete task.');
    } finally {
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading task details..." />;

  if (error || !task) {
    return (
      <div className="page-container animate-fade-in">
        <EmptyState
          title="Task Not Found"
          description={error || "The requested engineering task does not exist or has been removed."}
          actionText="Return to Tasks"
          actionTo="/tasks"
        />
      </div>
    );
  }

  const isAssignedToMe = user && user.id === task.assigned_to;
  const isLeaderOrAdmin = isAdmin || (user && user.id === task.project_leader_id);
  const canEdit = isLeaderOrAdmin || isAssignedToMe;

  return (
    <div className="page-container animate-fade-in">
      {/* Breadcrumb Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
        <Link to="/tasks" style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <ArrowLeft size={14} /> Back to Tasks
        </Link>
        <span style={{ color: 'var(--color-text-subtle)' }}>/</span>
        <Link to={`/projects/${task.project_id}`} style={{ color: 'var(--color-text-muted)' }}>
          {task.project_title}
        </Link>
        <span style={{ color: 'var(--color-text-subtle)' }}>/</span>
        <span style={{ color: 'var(--color-text-main)', fontWeight: 600 }}>Task #{task.id}</span>
      </div>

      {/* Overdue Warning Alert */}
      {task.is_overdue === 1 && task.status !== 'Completed' && (
        <div style={{
          backgroundColor: 'var(--color-error-bg)',
          border: '1px solid #FECACA',
          borderRadius: 'var(--radius-md)',
          padding: '1rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          color: 'var(--color-error)',
          marginBottom: '1.5rem'
        }}>
          <AlertTriangle size={20} />
          <div>
            <strong>Deliverable Overdue:</strong> This deliverable was scheduled for completion on <strong>{task.due_date}</strong>. Expedite execution to maintain project milestone velocity.
          </div>
        </div>
      )}

      {/* Main Header Card */}
      <div className="cipms-card" style={{ marginBottom: '1.75rem', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ flex: 1, minWidth: '280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              <span className="badge badge-primary">{task.project_domain || 'Software Engineering'}</span>
              <PriorityBadge priority={task.priority} />
              <StatusBadge status={task.status} />
              {task.is_overdue === 1 && (
                <span className="badge badge-error">Overdue</span>
              )}
            </div>

            <h1 style={{ fontSize: '1.75rem', color: 'var(--color-primary-dark)', marginBottom: '0.5rem', lineHeight: 1.3 }}>
              {task.title}
            </h1>

            <p style={{ fontSize: '0.925rem', color: 'var(--color-text-muted)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {task.description || 'No detailed specifications or acceptance criteria provided for this task.'}
            </p>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {canEdit && (
              <button onClick={() => setShowEditModal(true)} className="btn btn-secondary btn-sm">
                <Edit size={14} /> Edit Task
              </button>
            )}
            {isLeaderOrAdmin && (
              <button onClick={() => setShowDeleteDialog(true)} className="btn btn-danger btn-sm">
                <Trash2 size={14} /> Delete
              </button>
            )}
          </div>
        </div>

        {/* Quick Status Bar */}
        <div style={{
          marginTop: '1.75rem',
          paddingTop: '1.25rem',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.825rem', fontWeight: 600, color: 'var(--color-text-main)' }}>
              Update Execution Status:
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['Pending', 'In Progress', 'Completed'].map(st => (
                <button
                  key={st}
                  disabled={updatingStatus || task.status === st}
                  onClick={() => handleUpdateStatus(st)}
                  className={`btn btn-sm ${task.status === st ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ opacity: task.status === st ? 1 : 0.85 }}
                >
                  {st === 'Completed' && <CheckCircle2 size={14} />}
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>
            Last updated: {new Date(task.updated_at || task.created_at).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid-3" style={{ marginBottom: '1.75rem' }}>
        {/* Project Card */}
        <div className="cipms-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', color: 'var(--color-primary)' }}>
            <FolderKanban size={18} />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Associated Project</h3>
          </div>
          <p style={{ fontWeight: 600, fontSize: '1.05rem', color: 'var(--color-primary-dark)', marginBottom: '0.25rem' }}>
            {task.project_title}
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
            Domain: {task.project_domain} • Status: {task.project_status}
          </p>
          <Link to={`/projects/${task.project_id}`} className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
            <ExternalLink size={14} /> Open Project Workspace
          </Link>
        </div>

        {/* Assignee Card */}
        <div className="cipms-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', color: 'var(--color-accent)' }}>
            <User size={18} />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Assigned Engineer</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary-subtle)',
              color: 'var(--color-primary)',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem'
            }}>
              {task.assignee_name ? task.assignee_name.charAt(0) : 'U'}
            </div>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>
                {task.assignee_name || 'Unassigned'}
              </div>
              <div style={{ fontSize: '0.775rem', color: 'var(--color-text-subtle)' }}>
                {task.assignee_email || 'No contact email'}
              </div>
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', borderTop: '1px solid var(--color-border-subtle)', paddingTop: '0.5rem' }}>
            Created by: <strong>{task.creator_name || 'System Admin'}</strong>
          </div>
        </div>

        {/* Schedule & Due Date Card */}
        <div className="cipms-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', color: 'var(--color-info)' }}>
            <Calendar size={18} />
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Delivery Timeline</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Target Due Date:</span>
              <strong style={{ color: task.is_overdue === 1 ? 'var(--color-error)' : 'var(--color-text-main)' }}>
                {task.due_date}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Start Date:</span>
              <span>{task.start_date || 'Not specified'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Completed On:</span>
              <span style={{ color: task.completed_at ? 'var(--color-success)' : 'inherit' }}>
                {task.completed_at ? new Date(task.completed_at).toLocaleDateString() : 'Pending'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Task Activity & Audit Trail */}
      <div className="cipms-card" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
          <Activity size={18} color="var(--color-primary)" />
          <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
            Task Activity & Audit History
          </h3>
        </div>

        {task.activities && task.activities.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {task.activities.map(act => (
              <div
                key={act.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 1rem',
                  backgroundColor: '#FAF9F8',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border-subtle)',
                  fontSize: '0.825rem'
                }}
              >
                <div>
                  <span style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{act.user_name}</span>: {act.details}
                </div>
                <div style={{ color: 'var(--color-text-subtle)', fontSize: '0.75rem', whiteSpace: 'nowrap', marginLeft: '1rem' }}>
                  {new Date(act.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-subtle)' }}>
            No recent activity logged specifically for this task item.
          </p>
        )}
      </div>

      {/* Edit Task Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Engineering Task"
      >
        <form onSubmit={handleSaveEdit}>
          <div className="form-group">
            <label className="form-label">Task Title</label>
            <input
              type="text"
              className="form-input"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Task Description</label>
            <textarea
              className="form-textarea"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              rows={4}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select
                className="form-select"
                value={editAssignee}
                onChange={(e) => setEditAssignee(e.target.value)}
                required
              >
                {projectMembers.map(m => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name} ({m.project_role})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-input"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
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
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="btn btn-secondary btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Deliverable Task"
        message={`Are you sure you want to delete task "${task.title}"? This will permanently remove the item and recalculate project completion percentages.`}
        confirmText="Delete Task"
        isDestructive={true}
        loading={deleting}
      />
    </div>
  );
}

export default TaskDetailsPage;
