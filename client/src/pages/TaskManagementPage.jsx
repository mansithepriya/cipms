import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Search,
  Filter,
  PlusCircle,
  Clock,
  AlertTriangle,
  Kanban,
  List,
  Calendar,
  Trash2,
  Edit,
  ExternalLink,
  ArrowUpDown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function TaskManagementPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // View & Filters
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'table'
  const [search, setSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'
  const [myTasksOnly, setMyTasksOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Create Task Modal State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [modalProjectId, setModalProjectId] = useState('');
  const [projectMembers, setProjectMembers] = useState([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [creating, setCreating] = useState(false);

  // Edit Task Modal State
  const [editingTask, setEditingTask] = useState(null);
  const [editMembers, setEditMembers] = useState([]);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editAssignee, setEditAssignee] = useState('');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editDueDate, setEditDueDate] = useState('');
  const [editStatus, setEditStatus] = useState('Pending');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete Dialog State
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch tasks
  const loadTasks = async () => {
    try {
      setLoading(true);
      let query = '/tasks?';
      const params = [];

      if (myTasksOnly) params.push('my_tasks=true');
      if (overdueOnly) params.push('overdue=true');
      if (selectedProject) params.push(`project_id=${selectedProject}`);
      if (selectedStatus) params.push(`status=${selectedStatus}`);
      if (selectedPriority) params.push(`priority=${selectedPriority}`);
      if (search) params.push(`search=${encodeURIComponent(search)}`);
      params.push(`sort_by=due_date&sort_order=${sortOrder}`);

      query += params.join('&');
      const res = await api.get(query);
      if (res.success) {
        setTasks(res.tasks || []);
      }
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch projects list for filter & creation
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

  useEffect(() => {
    loadTasks();
  }, [myTasksOnly, overdueOnly, selectedProject, selectedStatus, selectedPriority, search, sortOrder]);

  // Load members when create modal project changes
  useEffect(() => {
    async function loadMembers() {
      if (!modalProjectId) return;
      try {
        const res = await api.get(`/teams/project/${modalProjectId}`);
        if (res.success && res.members) {
          setProjectMembers(res.members);
          if (res.members.length > 0) {
            setTaskAssignee(res.members[0].user_id.toString());
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadMembers();
  }, [modalProjectId]);

  const handleUpdateStatus = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      loadTasks();
    } catch (err) {
      alert(err.message || 'Failed to update task status.');
    }
  };

  const openEditModal = async (task) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditAssignee(task.assigned_to ? task.assigned_to.toString() : '');
    setEditPriority(task.priority || 'Medium');
    setEditDueDate(task.due_date || '');
    setEditStatus(task.status || 'Pending');

    try {
      const res = await api.get(`/teams/project/${task.project_id}`);
      if (res.success && res.members) {
        setEditMembers(res.members);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTask || !editTitle || !editAssignee || !editDueDate) return;

    try {
      setSavingEdit(true);
      await api.put(`/tasks/${editingTask.id}`, {
        title: editTitle,
        description: editDesc,
        assigned_to: parseInt(editAssignee, 10),
        priority: editPriority,
        due_date: editDueDate,
        status: editStatus
      });
      setEditingTask(null);
      loadTasks();
    } catch (err) {
      alert(err.message || 'Failed to update task.');
    } finally {
      setSavingEdit(false);
    }
  };

  const confirmDeleteTask = async () => {
    if (!deletingTask) return;
    try {
      setDeleting(true);
      await api.delete(`/tasks/${deletingTask.id}`);
      setDeletingTask(null);
      loadTasks();
    } catch (err) {
      alert(err.message || 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!modalProjectId || !taskTitle || !taskAssignee || !taskDueDate) return;

    try {
      setCreating(true);
      await api.post('/tasks', {
        project_id: parseInt(modalProjectId, 10),
        title: taskTitle,
        description: taskDesc,
        assigned_to: parseInt(taskAssignee, 10),
        priority: taskPriority,
        due_date: taskDueDate,
        status: 'Pending'
      });
      setShowTaskModal(false);
      setTaskTitle('');
      setTaskDesc('');
      loadTasks();
    } catch (err) {
      alert(err.message || 'Failed to create task.');
    } finally {
      setCreating(false);
    }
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
        marginBottom: '1.75rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)' }}>
            Task Management & Workflow Board
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Coordinate engineering deliverables, assign team members, and track status transitions
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={() => setShowTaskModal(true)} className="btn btn-primary">
            <PlusCircle size={17} />
            <span>Create New Task</span>
          </button>
        </div>
      </div>

      {/* Filter and View Toggle Controls */}
      <div className="cipms-card" style={{ padding: '1.25rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => { setMyTasksOnly(false); setOverdueOnly(false); }}
              className={`tab-btn ${!myTasksOnly && !overdueOnly ? 'active' : ''}`}
              style={{ padding: '0.35rem 0.75rem' }}
            >
              All Tasks
            </button>
            <button
              onClick={() => { setMyTasksOnly(true); setOverdueOnly(false); }}
              className={`tab-btn ${myTasksOnly ? 'active' : ''}`}
              style={{ padding: '0.35rem 0.75rem' }}
            >
              My Tasks Only
            </button>
            <button
              onClick={() => { setOverdueOnly(true); setMyTasksOnly(false); }}
              className={`tab-btn ${overdueOnly ? 'active' : ''}`}
              style={{ padding: '0.35rem 0.75rem', color: overdueOnly ? 'var(--color-error)' : undefined }}
            >
              Overdue Tasks Alert
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={() => setViewMode('kanban')}
              className={`btn btn-sm ${viewMode === 'kanban' ? 'btn-primary' : 'btn-secondary'}`}
            >
              <Kanban size={14} /> Kanban
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
            >
              <List size={14} /> Table
            </button>
          </div>
        </div>

        {/* Filter Inputs Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-subtle)' }} />
            <input
              type="text"
              placeholder="Search tasks..."
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>

          <select
            className="form-select"
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>

          <select
            className="form-select"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            className="form-select"
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <select
            className="form-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            title="Sort deliverables by deadline"
          >
            <option value="asc">Due Date: Earliest First</option>
            <option value="desc">Due Date: Latest First</option>
          </select>
        </div>
      </div>

      {/* Task Content: Table or Kanban */}
      {loading ? (
        <LoadingSpinner message="Loading task deliverables..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="There are no tasks matching your filters. Create a new task or reset your criteria."
          actionText="Create New Task"
          onAction={() => setShowTaskModal(true)}
        />
      ) : viewMode === 'table' ? (
        /* Table View */
        <div className="cipms-table-container">
          <table className="cipms-table">
            <thead>
              <tr>
                <th>Task Title</th>
                <th>Project</th>
                <th>Assignee</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Transition</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(t => (
                <tr
                  key={t.id}
                  style={{
                    backgroundColor: t.is_overdue ? '#FEF2F2' : undefined
                  }}
                >
                  <td>
                    <Link
                      to={`/tasks/${t.id}`}
                      style={{ fontWeight: 600, color: 'var(--color-primary-dark)', textDecoration: 'none' }}
                      onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                      onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
                    >
                      {t.title}
                    </Link>
                    {t.is_overdue === 1 && (
                      <span className="badge badge-error" style={{ fontSize: '0.65rem', marginTop: '0.2rem', display: 'block', width: 'fit-content' }}>
                        OVERDUE
                      </span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>
                    <Link to={`/projects/${t.project_id}`} style={{ color: 'var(--color-text-muted)' }}>
                      {t.project_title}
                    </Link>
                  </td>
                  <td>{t.assignee_name || 'Unassigned'}</td>
                  <td><PriorityBadge priority={t.priority} /></td>
                  <td><StatusBadge status={t.status} /></td>
                  <td style={{ color: t.is_overdue ? 'var(--color-error)' : 'inherit', fontWeight: t.is_overdue ? 600 : 400 }}>
                    {t.due_date}
                  </td>
                  <td>
                    <select
                      className="form-select"
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.775rem', width: 'auto' }}
                      value={t.status}
                      onChange={(e) => handleUpdateStatus(t.id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Link to={`/tasks/${t.id}`} className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.4rem' }} title="View Task Details">
                        <ExternalLink size={13} />
                      </Link>
                      {(user?.role === 'admin' || t.project_leader_id === user?.id || t.assigned_to === user?.id) && (
                        <button
                          onClick={() => openEditModal(t)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.2rem 0.4rem' }}
                          title="Edit Task"
                        >
                          <Edit size={13} />
                        </button>
                      )}
                      {(user?.role === 'admin' || t.project_leader_id === user?.id) && (
                        <button
                          onClick={() => setDeletingTask(t)}
                          style={{ color: 'var(--color-error)', padding: '0.25rem', background: 'none', border: 'none', cursor: 'pointer' }}
                          title="Delete Task"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Kanban Board View */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', alignItems: 'flex-start' }}>
          {['Pending', 'In Progress', 'Completed'].map(colStatus => {
            const colTasks = tasks.filter(t => t.status === colStatus);
            return (
              <div
                key={colStatus}
                style={{
                  backgroundColor: '#FAF9F8',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  minHeight: '450px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: colStatus === 'Completed' ? 'var(--color-success)' : colStatus === 'In Progress' ? 'var(--color-accent)' : 'var(--color-primary)'
                    }} />
                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--color-primary-dark)' }}>
                      {colStatus}
                    </span>
                  </div>
                  <span className="badge badge-neutral">{colTasks.length}</span>
                </div>

                {colTasks.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>
                    No {colStatus.toLowerCase()} tasks
                  </div>
                ) : (
                  colTasks.map(t => (
                    <div
                      key={t.id}
                      className="cipms-card"
                      style={{
                        padding: '1rem',
                        boxShadow: 'var(--shadow-sm)',
                        borderLeft: t.is_overdue ? '3px solid var(--color-error)' : undefined
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <PriorityBadge priority={t.priority} />
                        <span style={{
                          fontSize: '0.75rem',
                          color: t.is_overdue ? 'var(--color-error)' : 'var(--color-text-subtle)',
                          fontWeight: t.is_overdue ? 700 : 500,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.25rem'
                        }}>
                          <Calendar size={12} /> {t.due_date}
                        </span>
                      </div>

                      <h4 style={{ fontSize: '0.95rem', marginBottom: '0.35rem' }}>
                        <Link
                          to={`/tasks/${t.id}`}
                          style={{ color: 'var(--color-primary-dark)', textDecoration: 'none' }}
                          onMouseEnter={(e) => e.target.style.textDecoration = 'underline'}
                          onMouseLeave={(e) => e.target.style.textDecoration = 'none'}
                        >
                          {t.title}
                        </Link>
                      </h4>

                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>
                        Project: <strong>{t.project_title}</strong>
                      </div>

                      {t.description && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem', lineHeight: 1.4 }}>
                          {t.description}
                        </p>
                      )}

                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '0.65rem',
                        borderTop: '1px solid var(--color-border-subtle)',
                        fontSize: '0.75rem'
                      }}>
                        <span style={{ color: 'var(--color-text-main)', fontWeight: 500 }}>
                          {t.assignee_name}
                        </span>

                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          <button
                            onClick={() => openEditModal(t)}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '0.7rem', padding: '0.2rem 0.35rem' }}
                            title="Edit"
                          >
                            <Edit size={11} />
                          </button>

                          {colStatus !== 'Pending' && (
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'Pending')}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.35rem' }}
                            >
                              ←
                            </button>
                          )}
                          {colStatus !== 'In Progress' && (
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'In Progress')}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.35rem' }}
                            >
                              In Progress
                            </button>
                          )}
                          {colStatus !== 'Completed' && (
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'Completed')}
                              className="btn btn-primary btn-sm"
                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.35rem' }}
                            >
                              ✓ Done
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Task Modal */}
      <Modal
        isOpen={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        title="Create New Project Task"
      >
        <form onSubmit={handleCreateTask}>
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
            <label className="form-label">Task Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Implement JWT Refresh Tokens"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Task Description</label>
            <textarea
              className="form-textarea"
              placeholder="Detail task requirements, edge cases, acceptance criteria..."
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
              rows={3}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Assigned Member</label>
              <select
                className="form-select"
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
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
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Target Due Date</label>
            <input
              type="date"
              className="form-input"
              value={taskDueDate}
              onChange={(e) => setTaskDueDate(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setShowTaskModal(false)}
              className="btn btn-secondary btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create Task Deliverable'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Task Modal */}
      {editingTask && (
        <Modal
          isOpen={!!editingTask}
          onClose={() => setEditingTask(null)}
          title={`Edit Task: ${editingTask.title}`}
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
                rows={3}
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Assigned Member</label>
                <select
                  className="form-select"
                  value={editAssignee}
                  onChange={(e) => setEditAssignee(e.target.value)}
                  required
                >
                  {editMembers.map(m => (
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
                onClick={() => setEditingTask(null)}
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
        isOpen={!!deletingTask}
        onClose={() => setDeletingTask(null)}
        onConfirm={confirmDeleteTask}
        title="Delete Deliverable Task"
        message={`Are you sure you want to delete task "${deletingTask?.title}"? This action will permanently remove the task.`}
        confirmText="Delete Task"
        isDestructive={true}
        loading={deleting}
      />
    </div>
  );
}

export default TaskManagementPage;
