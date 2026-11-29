import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  Users,
  CheckSquare,
  Flag,
  Award,
  Activity,
  Calendar,
  Edit,
  Trash2,
  PlusCircle,
  Clock,
  Star,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Kanban,
  List
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProgressBar from '../components/ProgressBar';
import { StatusBadge, PriorityBadge, RoleBadge } from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isFaculty } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [taskViewMode, setTaskViewMode] = useState('table'); // 'table' or 'kanban'

  // Modals
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Add Task Modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState('Medium');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);

  // Add Member Modal
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [memberRole, setMemberRole] = useState('Team Member');
  const [addingMember, setAddingMember] = useState(false);

  // Add Milestone Modal
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');
  const [milestoneDate, setMilestoneDate] = useState('');
  const [creatingMilestone, setCreatingMilestone] = useState(false);

  // Faculty Review Modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewStatus, setReviewStatus] = useState('Approved');
  const [reviewComments, setReviewComments] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProjectDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/projects/${id}`);
      if (res.success) {
        setProject(res.project);
        if (res.project.members && res.project.members.length > 0) {
          setTaskAssignee(res.project.members[0].user_id.toString());
        }
      }
    } catch (err) {
      console.error('Failed to load project:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjectDetails();
  }, [id]);

  // Load students for team addition
  useEffect(() => {
    async function loadStudents() {
      try {
        const res = await api.get('/users?role=student_and_leader');
        if (res.success) {
          setAllStudents(res.users || []);
          if (res.users && res.users.length > 0) {
            setSelectedStudentId(res.users[0].id.toString());
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    if (showMemberModal) loadStudents();
  }, [showMemberModal]);

  const isLeader = project && user && project.leader_id === user.id;
  const canManage = isLeader || isAdmin;

  // Task Creation Handler
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle || !taskAssignee || !taskDueDate) return;

    try {
      setCreatingTask(true);
      await api.post('/tasks', {
        project_id: project.id,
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
      loadProjectDetails();
    } catch (err) {
      alert(err.message || 'Failed to create task.');
    } finally {
      setCreatingTask(false);
    }
  };

  // Quick Task Status Toggle
  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      loadProjectDetails();
    } catch (err) {
      alert(err.message || 'Failed to update task status.');
    }
  };

  // Add Member Handler
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;

    try {
      setAddingMember(true);
      await api.post(`/teams/project/${project.id}`, {
        user_id: parseInt(selectedStudentId, 10),
        project_role: memberRole
      });
      setShowMemberModal(false);
      loadProjectDetails();
    } catch (err) {
      alert(err.message || 'Failed to add member.');
    } finally {
      setAddingMember(false);
    }
  };

  // Remove Member Handler
  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this team member?')) return;
    try {
      await api.delete(`/teams/project/${project.id}/${userId}`);
      loadProjectDetails();
    } catch (err) {
      alert(err.message || 'Failed to remove member.');
    }
  };

  // Add Milestone Handler
  const handleCreateMilestone = async (e) => {
    e.preventDefault();
    if (!milestoneTitle || !milestoneDate) return;

    try {
      setCreatingMilestone(true);
      await api.post(`/milestones/project/${project.id}`, {
        title: milestoneTitle,
        description: milestoneDesc,
        target_date: milestoneDate,
        status: 'Upcoming'
      });
      setShowMilestoneModal(false);
      setMilestoneTitle('');
      setMilestoneDesc('');
      loadProjectDetails();
    } catch (err) {
      alert(err.message || 'Failed to create milestone.');
    } finally {
      setCreatingMilestone(false);
    }
  };

  // Submit Review Handler
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewComments.trim()) return;

    try {
      setSubmittingReview(true);
      await api.post(`/reviews/project/${project.id}`, {
        status: reviewStatus,
        comments: reviewComments,
        rating: reviewRating
      });
      setShowReviewModal(false);
      setReviewComments('');
      loadProjectDetails();
    } catch (err) {
      alert(err.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  // Delete Project Handler
  const handleDeleteProject = async () => {
    try {
      setDeleting(true);
      await api.delete(`/projects/${project.id}`);
      navigate('/projects');
    } catch (err) {
      alert(err.message || 'Failed to delete project.');
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading project workspace..." />;
  if (!project) return <EmptyState title="Project Not Found" description="The requested project does not exist." actionText="Back to Projects" actionTo="/projects" />;

  const tasks = project.tasks || [];
  const members = project.members || [];
  const milestones = project.milestones || [];
  const reviews = project.reviews || [];
  const activities = project.activities || [];

  return (
    <div className="page-container animate-fade-in">
      {/* Project Header Card */}
      <div className="cipms-card" style={{ marginBottom: '1.5rem', padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <span className="badge badge-primary">{project.domain}</span>
              <StatusBadge status={project.status} />
              <span className="badge badge-neutral">{project.visibility.toUpperCase()}</span>
            </div>

            <h1 style={{ fontSize: '1.85rem', color: 'var(--color-primary-dark)', marginBottom: '0.35rem' }}>
              {project.title}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.825rem', color: 'var(--color-text-muted)' }}>
              <span>Leader: <strong>{project.leader_name}</strong></span>
              <span>Mentor: <strong>{project.faculty_name || 'Unassigned'}</strong></span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Calendar size={13} /> {project.start_date} to {project.end_date}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {canManage && (
              <Link to={`/projects/${project.id}/edit`} className="btn btn-secondary btn-sm">
                <Edit size={14} /> Edit
              </Link>
            )}
            {canManage && (
              <button onClick={() => setShowDeleteConfirm(true)} className="btn btn-danger btn-sm">
                <Trash2 size={14} /> Delete
              </button>
            )}
            {(isFaculty || isAdmin) && (
              <button onClick={() => setShowReviewModal(true)} className="btn btn-primary btn-sm">
                <Award size={14} /> Evaluate
              </button>
            )}
          </div>
        </div>

        {/* Progress bar calculation summary */}
        <div style={{
          backgroundColor: '#FAF9F8',
          padding: '1rem 1.25rem',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--color-border)',
          marginTop: '1rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', fontSize: '0.85rem' }}>
            <span style={{ fontWeight: 600, color: 'var(--color-primary-dark)' }}>
              Project Completion Progress
            </span>
            <span style={{ color: 'var(--color-text-muted)' }}>
              {tasks.filter(t => t.status === 'Completed').length} of {tasks.length} tasks completed ({project.progress_percentage}%)
            </span>
          </div>
          <ProgressBar percentage={project.progress_percentage} showLabel={false} height={8} />
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="tabs-header">
        <button
          onClick={() => setActiveTab('overview')}
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
        >
          Overview & Scope
        </button>
        <button
          onClick={() => setActiveTab('tasks')}
          className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
        >
          Tasks ({tasks.length})
        </button>
        <button
          onClick={() => setActiveTab('team')}
          className={`tab-btn ${activeTab === 'team' ? 'active' : ''}`}
        >
          Team Members ({members.length})
        </button>
        <button
          onClick={() => setActiveTab('milestones')}
          className={`tab-btn ${activeTab === 'milestones' ? 'active' : ''}`}
        >
          Milestones ({milestones.length})
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
        >
          Faculty Reviews ({reviews.length})
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          className={`tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
        >
          Activity Log
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid-2">
          <div className="cipms-card">
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '0.75rem' }}>
              Project Description
            </h3>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              {project.description}
            </p>

            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '0.75rem' }}>
              Problem Statement
            </h3>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, backgroundColor: '#FAF9F8', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
              {project.problem_statement}
            </p>
          </div>

          <div className="cipms-card">
            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '0.75rem' }}>
              Project Objectives
            </h3>
            <div style={{ fontSize: '0.9rem', lineHeight: 1.6, whiteSpace: 'pre-line', marginBottom: '1.5rem' }}>
              {project.objectives}
            </div>

            <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '0.75rem' }}>
              Technology Stack
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {project.tech_stack.split(',').map((tech, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: 'var(--color-primary-subtle)',
                    color: 'var(--color-primary)',
                    padding: '0.35rem 0.75rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.825rem',
                    fontWeight: 600
                  }}
                >
                  {tech.trim()}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Tasks */}
      {activeTab === 'tasks' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setTaskViewMode('table')}
                className={`btn btn-sm ${taskViewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <List size={14} /> Table View
              </button>
              <button
                onClick={() => setTaskViewMode('kanban')}
                className={`btn btn-sm ${taskViewMode === 'kanban' ? 'btn-primary' : 'btn-secondary'}`}
              >
                <Kanban size={14} /> Kanban Board
              </button>
            </div>

            {canManage && (
              <button onClick={() => setShowTaskModal(true)} className="btn btn-primary btn-sm">
                <PlusCircle size={15} /> Create Task
              </button>
            )}
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              title="No tasks created yet"
              description="Break your project down into achievable tasks to track progress."
              actionText={canManage ? "Create First Task" : null}
              onAction={() => setShowTaskModal(true)}
            />
          ) : taskViewMode === 'table' ? (
            <div className="cipms-table-container">
              <table className="cipms-table">
                <thead>
                  <tr>
                    <th>Task Title</th>
                    <th>Assignee</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due Date</th>
                    <th>Quick Transition</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(t => (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 600 }}>{t.title}</td>
                      <td>{t.assignee_name || 'Unassigned'}</td>
                      <td><PriorityBadge priority={t.priority} /></td>
                      <td><StatusBadge status={t.status} /></td>
                      <td>{t.due_date}</td>
                      <td>
                        <select
                          className="form-select"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.775rem', width: 'auto' }}
                          value={t.status}
                          onChange={(e) => handleUpdateTaskStatus(t.id, e.target.value)}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            /* Kanban Board View */
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
              {['Pending', 'In Progress', 'Completed'].map(colStatus => {
                const colTasks = tasks.filter(t => t.status === colStatus);
                return (
                  <div
                    key={colStatus}
                    style={{
                      backgroundColor: '#FAF9F8',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      minHeight: '380px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-primary-dark)' }}>
                        {colStatus}
                      </span>
                      <span className="badge badge-neutral">{colTasks.length}</span>
                    </div>

                    {colTasks.map(t => (
                      <div
                        key={t.id}
                        className="cipms-card"
                        style={{ padding: '1rem', boxShadow: 'var(--shadow-sm)' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                          <PriorityBadge priority={t.priority} />
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                            {t.due_date}
                          </span>
                        </div>
                        <h4 style={{ fontSize: '0.9rem', marginBottom: '0.35rem' }}>{t.title}</h4>
                        <div style={{ fontSize: '0.775rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem' }}>
                          Assigned to: <strong>{t.assignee_name}</strong>
                        </div>

                        {/* Transition buttons */}
                        <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'flex-end' }}>
                          {colStatus !== 'Pending' && (
                            <button
                              onClick={() => handleUpdateTaskStatus(t.id, 'Pending')}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                            >
                              ← Pending
                            </button>
                          )}
                          {colStatus !== 'In Progress' && (
                            <button
                              onClick={() => handleUpdateTaskStatus(t.id, 'In Progress')}
                              className="btn btn-secondary btn-sm"
                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                            >
                              In Progress
                            </button>
                          )}
                          {colStatus !== 'Completed' && (
                            <button
                              onClick={() => handleUpdateTaskStatus(t.id, 'Completed')}
                              className="btn btn-primary btn-sm"
                              style={{ fontSize: '0.7rem', padding: '0.2rem 0.4rem' }}
                            >
                              ✓ Done
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Team Members */}
      {activeTab === 'team' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
                Project Engineering Team
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                {members.length} of {project.max_team_size} maximum members configured
              </p>
            </div>

            {canManage && members.length < project.max_team_size && (
              <button onClick={() => setShowMemberModal(true)} className="btn btn-primary btn-sm">
                <PlusCircle size={15} /> Add Team Member
              </button>
            )}
          </div>

          <div className="grid-3">
            {members.map(m => (
              <div key={m.id} className="cipms-card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--color-primary-subtle)',
                    color: 'var(--color-primary)',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {m.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span>{m.name}</span>
                      {m.user_id === project.leader_id && (
                        <span className="badge badge-accent" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                          Team Leader
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>{m.email}</div>
                  </div>
                </div>

                <div style={{ backgroundColor: '#FAF9F8', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '0.75rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>Project Role</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-primary)' }}>{m.project_role}</div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                  <span>{m.department}</span>
                  {canManage && m.user_id !== project.leader_id && (
                    <button
                      onClick={() => handleRemoveMember(m.user_id)}
                      style={{ color: 'var(--color-error)', fontWeight: 500 }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Milestones */}
      {activeTab === 'milestones' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
                Milestone Deliverable Timeline
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                Key institutional checkpoints, prototype demonstrations, and launch deadlines
              </p>
            </div>

            {canManage && (
              <button onClick={() => setShowMilestoneModal(true)} className="btn btn-primary btn-sm">
                <PlusCircle size={15} /> Add Milestone
              </button>
            )}
          </div>

          {milestones.length === 0 ? (
            <EmptyState
              title="No milestones set"
              description="Define target completion milestones for faculty review and demo checkpoints."
              actionText={canManage ? "Add First Milestone" : null}
              onAction={() => setShowMilestoneModal(true)}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {milestones.map((ms, index) => (
                <div
                  key={ms.id}
                  className="cipms-card"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1.25rem',
                    borderLeft: `4px solid ${ms.status === 'Completed' ? 'var(--color-success)' : 'var(--color-primary)'}`
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: ms.status === 'Completed' ? 'var(--color-success-bg)' : 'var(--color-primary-subtle)',
                      color: ms.status === 'Completed' ? 'var(--color-success)' : 'var(--color-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700
                    }}>
                      {index + 1}
                    </div>
                    <div>
                      <h4 style={{ fontSize: '1rem', color: 'var(--color-primary-dark)', marginBottom: '0.2rem' }}>
                        {ms.title}
                      </h4>
                      <p style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)' }}>
                        {ms.description}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <StatusBadge status={ms.status} />
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar size={13} /> Target: {ms.target_date}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: Faculty Reviews */}
      {activeTab === 'reviews' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div>
              <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)' }}>
                Faculty Mentorship Reviews & Evaluations
              </h3>
              <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                Formal evaluations submitted by designated faculty coordinators
              </p>
            </div>

            {(isFaculty || isAdmin) && (
              <button onClick={() => setShowReviewModal(true)} className="btn btn-primary btn-sm">
                <Award size={15} /> Submit Evaluation
              </button>
            )}
          </div>

          {reviews.length === 0 ? (
            <EmptyState
              title="No faculty evaluations recorded yet"
              description="Project review assessments will appear here once submitted by the mentor."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {reviews.map(r => (
                <div key={r.id} className="cipms-card" style={{ padding: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--color-primary-dark)' }}>
                        {r.faculty_name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                        Reviewed on {r.review_date}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', gap: '0.15rem', color: 'var(--color-accent)' }}>
                        {[...Array(r.rating || 5)].map((_, i) => (
                          <Star key={i} size={15} fill="var(--color-accent)" />
                        ))}
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  </div>

                  <p style={{ fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--color-text-main)', backgroundColor: '#FAF9F8', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)' }}>
                    "{r.comments}"
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Activity Log */}
      {activeTab === 'activity' && (
        <div className="cipms-card">
          <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '1rem' }}>
            Project Audit Activity
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {activities.length === 0 ? (
              <p style={{ color: 'var(--color-text-subtle)', fontSize: '0.85rem' }}>No recent activities logged.</p>
            ) : (
              activities.map(act => (
                <div
                  key={act.id}
                  style={{
                    padding: '0.75rem',
                    borderBottom: '1px solid var(--color-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{act.user_name}</span>: {act.details}
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
                    {act.created_at}
                  </span>
                </div>
              ))
            )}
          </div>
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
            <label className="form-label">Task Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Design relational database schema"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              placeholder="Provide deliverable instructions..."
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Assign To Team Member</label>
              <select
                className="form-select"
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
                required
              >
                {members.map(m => (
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
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Due Date</label>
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
              disabled={creatingTask}
            >
              {creatingTask ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal
        isOpen={showMemberModal}
        onClose={() => setShowMemberModal(false)}
        title="Add Member to Project Team"
      >
        <form onSubmit={handleAddMember}>
          <div className="form-group">
            <label className="form-label">Select Registered Student</label>
            <select
              className="form-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              required
            >
              {allStudents
                .filter(s => !members.some(m => m.user_id === s.id))
                .map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.email}) - {s.department}
                  </option>
                ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Assigned Project Role</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Lead Frontend Architect, Hardware Engineer"
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setShowMemberModal(false)}
              className="btn btn-secondary btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={addingMember}
            >
              {addingMember ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Milestone Modal */}
      <Modal
        isOpen={showMilestoneModal}
        onClose={() => setShowMilestoneModal(false)}
        title="Schedule Project Milestone"
      >
        <form onSubmit={handleCreateMilestone}>
          <div className="form-group">
            <label className="form-label">Milestone Title</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Mid-Term Prototype Demonstration"
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description & Checkpoint Scope</label>
            <textarea
              className="form-textarea"
              placeholder="Describe what deliverables must be ready for this milestone..."
              value={milestoneDesc}
              onChange={(e) => setMilestoneDesc(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Target Completion Date</label>
            <input
              type="date"
              className="form-input"
              value={milestoneDate}
              onChange={(e) => setMilestoneDate(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setShowMilestoneModal(false)}
              className="btn btn-secondary btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={creatingMilestone}
            >
              {creatingMilestone ? 'Scheduling...' : 'Schedule Milestone'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Faculty Review Modal */}
      <Modal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        title="Submit Faculty Evaluation"
      >
        <form onSubmit={handleSubmitReview}>
          <div className="form-group">
            <label className="form-label">Evaluation Verdict</label>
            <select
              className="form-select"
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
            >
              <option value="Approved">Approved</option>
              <option value="Revision Required">Revision Required</option>
              <option value="Under Review">Under Review</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Rating (1 to 5 Stars)</label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setReviewRating(s)}
                  style={{
                    color: s <= reviewRating ? 'var(--color-accent)' : 'var(--color-border)',
                    padding: '0.2rem'
                  }}
                >
                  <Star size={24} fill={s <= reviewRating ? 'var(--color-accent)' : 'none'} />
                </button>
              ))}
              <span style={{ fontSize: '0.85rem', fontWeight: 600, marginLeft: '0.5rem', color: 'var(--color-primary)' }}>
                {reviewRating} / 5
              </span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Coordinator Feedback & Directives</label>
            <textarea
              className="form-textarea"
              placeholder="Detail observations on technical progress, system architecture, and required revisions..."
              value={reviewComments}
              onChange={(e) => setReviewComments(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setShowReviewModal(false)}
              className="btn btn-secondary btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={submittingReview}
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteProject}
        title="Delete Project"
        message={`Are you sure you want to permanently delete "${project.title}"? All associated tasks, milestones, and member allocations will be deleted.`}
        confirmText="Permanently Delete Project"
        loading={deleting}
      />
    </div>
  );
}

export default ProjectDetailsPage;
