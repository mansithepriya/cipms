import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Shield,
  FolderKanban,
  CheckSquare,
  AlertCircle,
  ExternalLink,
  Trash2,
  Crown,
  Edit
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

export function TeamManagementPage() {
  const { user, isAdmin } = useAuth();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Member Modal State
  const [activeProject, setActiveProject] = useState(null);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [memberRole, setMemberRole] = useState('Frontend Engineer');
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Transfer Leadership Modal State
  const [transferProject, setTransferProject] = useState(null);
  const [selectedNewLeaderId, setSelectedNewLeaderId] = useState('');
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

  // Edit Role Modal State
  const [editingMember, setEditingMember] = useState(null); // { project, member }
  const [updatedRoleTitle, setUpdatedRoleTitle] = useState('');
  const [submittingRole, setSubmittingRole] = useState(false);

  // Remove Member Confirm Dialog State
  const [removingMember, setRemovingMember] = useState(null); // { projectId, userId, name }
  const [removing, setRemoving] = useState(false);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const res = await api.get('/teams');
      if (res.success) {
        setTeams(res.teams || []);
      }
    } catch (err) {
      console.error('Failed to load teams:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeams();
  }, []);

  const handleOpenAddMember = async (project) => {
    setActiveProject(project);
    try {
      const res = await api.get('/users?role=student_and_leader');
      if (res.success && res.users) {
        setAllStudents(res.users);
        const available = res.users.filter(s => !project.members.some(m => m.user_id === s.id));
        if (available.length > 0) {
          setSelectedStudentId(available[0].id.toString());
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedStudentId || !activeProject) return;

    try {
      setSubmittingAdd(true);
      await api.post(`/projects/${activeProject.id}/members`, {
        user_id: parseInt(selectedStudentId, 10),
        project_role: memberRole
      });
      setActiveProject(null);
      loadTeams();
    } catch (err) {
      alert(err.message || 'Failed to add team member.');
    } finally {
      setSubmittingAdd(false);
    }
  };

  const handleOpenTransfer = (project) => {
    setTransferProject(project);
    const otherMembers = project.members.filter(m => m.user_id !== project.leader_id);
    if (otherMembers.length > 0) {
      setSelectedNewLeaderId(otherMembers[0].user_id.toString());
    }
  };

  const handleTransferLeadership = async (e) => {
    e.preventDefault();
    if (!transferProject || !selectedNewLeaderId) return;

    try {
      setSubmittingTransfer(true);
      await api.patch(`/projects/${transferProject.id}/transfer-leadership`, {
        new_leader_id: parseInt(selectedNewLeaderId, 10)
      });
      setTransferProject(null);
      loadTeams();
    } catch (err) {
      alert(err.message || 'Failed to transfer project leadership.');
    } finally {
      setSubmittingTransfer(false);
    }
  };

  const handleOpenEditRole = (project, member) => {
    setEditingMember({ project, member });
    setUpdatedRoleTitle(member.project_role || 'Team Member');
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!editingMember || !updatedRoleTitle.trim()) return;

    try {
      setSubmittingRole(true);
      await api.patch(`/projects/${editingMember.project.id}/members/${editingMember.member.user_id}/role`, {
        project_role: updatedRoleTitle.trim()
      });
      setEditingMember(null);
      loadTeams();
    } catch (err) {
      alert(err.message || 'Failed to update member role.');
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removingMember) return;
    try {
      setRemoving(true);
      await api.delete(`/projects/${removingMember.projectId}/members/${removingMember.userId}`);
      setRemovingMember(null);
      loadTeams();
    } catch (err) {
      alert(err.message || 'Failed to remove member.');
    } finally {
      setRemoving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading team rosters..." />;

  return (
    <div className="page-container animate-fade-in">
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)' }}>
          Team Rosters & Workload Allocation
        </h2>
        <p style={{ fontSize: '0.875rem' }}>
          Inspect team membership, assign engineering roles, and monitor individual task distribution
        </p>
      </div>

      {teams.length === 0 ? (
        <EmptyState
          title="No teams found"
          description="You are not currently part of any project teams. Join an existing project or register a new one."
          actionText="Explore Projects"
          actionTo="/projects"
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {teams.map(team => {
            const canManage = isAdmin || team.isLeader;

            return (
              <div key={team.id} className="cipms-card" style={{ padding: '1.75rem' }}>
                {/* Team Header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  borderBottom: '1px solid var(--color-border)',
                  paddingBottom: '1.25rem',
                  marginBottom: '1.5rem'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-primary">{team.domain}</span>
                      <StatusBadge status={team.status} />
                      {team.isLeader && (
                        <span className="badge badge-accent">You are Project Leader</span>
                      )}
                    </div>

                    <h3 style={{ fontSize: '1.35rem', color: 'var(--color-primary-dark)' }}>
                      {team.title}
                    </h3>

                    <div style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                      Leader: <strong>{team.leader_name}</strong> • Roster: <strong>{team.members.length} / {team.max_team_size} members</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {canManage && (
                      <button
                        onClick={() => handleOpenTransfer(team)}
                        className="btn btn-secondary btn-sm"
                        title="Transfer leadership to another team member"
                      >
                        <Crown size={15} /> Transfer Leadership
                      </button>
                    )}

                    {canManage && team.members.length < team.max_team_size && (
                      <button
                        onClick={() => handleOpenAddMember(team)}
                        className="btn btn-primary btn-sm"
                      >
                        <UserPlus size={15} /> Add Member
                      </button>
                    )}

                    <Link to={`/projects/${team.id}`} className="btn btn-secondary btn-sm">
                      <ExternalLink size={14} /> View Project
                    </Link>
                  </div>
                </div>

                {/* Members Cards Grid */}
                <div className="grid-3">
                  {team.members.map(member => (
                    <div
                      key={member.user_id}
                      style={{
                        backgroundColor: '#FAF9F8',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '1.25rem',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                          <div style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            backgroundColor: member.user_id === team.leader_id ? 'var(--color-accent-subtle)' : 'var(--color-primary-subtle)',
                            color: member.user_id === team.leader_id ? 'var(--color-accent)' : 'var(--color-primary)',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            {member.user_id === team.leader_id ? <Crown size={18} /> : member.name.charAt(0)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <span>{member.name}</span>
                              {member.user_id === team.leader_id && (
                                <span className="badge badge-accent" style={{ fontSize: '0.65rem', padding: '0.1rem 0.4rem' }}>
                                  Team Leader
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>{member.email}</div>
                          </div>
                        </div>

                        <div style={{
                          backgroundColor: '#FFFFFF',
                          padding: '0.5rem 0.75rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--color-border-subtle)',
                          marginBottom: '0.75rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--color-text-subtle)' }}>Assigned Responsibility</div>
                            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-primary)' }}>
                              {member.project_role}
                            </div>
                          </div>
                          {canManage && (
                            <button
                              onClick={() => handleOpenEditRole(team, member)}
                              style={{ background: 'none', border: 'none', color: 'var(--color-text-subtle)', cursor: 'pointer', padding: '0.2rem' }}
                              title="Update Role"
                            >
                              <Edit size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.775rem',
                          paddingTop: '0.5rem',
                          borderTop: '1px solid var(--color-border-subtle)'
                        }}>
                          <span style={{ color: 'var(--color-text-muted)' }}>
                            Tasks: <strong>{member.completed_tasks} / {member.assigned_tasks} done</strong>
                          </span>

                          {canManage && member.user_id !== team.leader_id && (
                            <button
                              onClick={() => setRemovingMember({ projectId: team.id, userId: member.user_id, name: member.name })}
                              style={{ color: 'var(--color-error)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer' }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Member Modal */}
      {activeProject && (
        <Modal
          isOpen={!!activeProject}
          onClose={() => setActiveProject(null)}
          title={`Add Member to ${activeProject.title}`}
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
                  .filter(s => !activeProject.members.some(m => m.user_id === s.id))
                  .map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.email}) - {s.department}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Project Responsibility / Role</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Full-Stack Developer, IoT Hardware Engineer"
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={submittingAdd}
              >
                {submittingAdd ? 'Adding...' : 'Add Member to Team'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Transfer Leadership Modal */}
      {transferProject && (
        <Modal
          isOpen={!!transferProject}
          onClose={() => setTransferProject(null)}
          title={`Transfer Leadership: ${transferProject.title}`}
        >
          <form onSubmit={handleTransferLeadership}>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
              Select an existing team member to assume the role of Project Leader. Your role will transition to Core Developer.
            </p>

            <div className="form-group">
              <label className="form-label">Select New Team Leader</label>
              <select
                className="form-select"
                value={selectedNewLeaderId}
                onChange={(e) => setSelectedNewLeaderId(e.target.value)}
                required
              >
                {transferProject.members
                  .filter(m => m.user_id !== transferProject.leader_id)
                  .map(m => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.name} ({m.email}) - Current: {m.project_role}
                    </option>
                  ))}
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setTransferProject(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={submittingTransfer}
              >
                {submittingTransfer ? 'Transferring...' : 'Confirm Leadership Transfer'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Role Modal */}
      {editingMember && (
        <Modal
          isOpen={!!editingMember}
          onClose={() => setEditingMember(null)}
          title={`Edit Role for ${editingMember.member.name}`}
        >
          <form onSubmit={handleSaveRole}>
            <div className="form-group">
              <label className="form-label">Project Role / Individual Responsibility</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Lead Frontend Architect, Data Engineer"
                value={updatedRoleTitle}
                onChange={(e) => setUpdatedRoleTitle(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={submittingRole}
              >
                {submittingRole ? 'Saving...' : 'Save Role'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Remove Member Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!removingMember}
        onClose={() => setRemovingMember(null)}
        onConfirm={handleConfirmRemove}
        title="Remove Team Member"
        message={`Are you sure you want to remove ${removingMember?.name} from this project team?`}
        confirmText="Remove Member"
        isDestructive={true}
        loading={removing}
      />
    </div>
  );
}

export default TeamManagementPage;
