import React, { useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';

export function UserManagementPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Create User Modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password@123');
  const [role, setRole] = useState('faculty');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [academicYear, setAcademicYear] = useState('Faculty Coordinator');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Status Toggle Confirm Dialog
  const [confirmUser, setConfirmUser] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadUsers = async () => {
    try {
      setLoading(true);
      let query = '/users?';
      const params = [];
      if (roleFilter) params.push(`role=${roleFilter}`);
      if (statusFilter) params.push(`status=${statusFilter}`);
      if (search) params.push(`search=${encodeURIComponent(search)}`);

      query += params.join('&');
      const res = await api.get(query);
      if (res.success) {
        setUsers(res.users || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter, search]);

  const executeToggleStatus = async () => {
    if (!confirmUser) return;
    const nextStatus = confirmUser.status === 'active' ? 'inactive' : 'active';

    try {
      setToggling(true);
      await api.patch(`/users/${confirmUser.id}/status`, { status: nextStatus });
      setConfirmUser(null);
      loadUsers();
    } catch (err) {
      alert(err.message || 'Failed to toggle status.');
    } finally {
      setToggling(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setSubmitting(true);
      await api.post('/users', {
        name,
        email,
        password,
        role,
        department,
        academic_year: academicYear
      });
      setShowModal(false);
      setName('');
      setEmail('');
      loadUsers();
    } catch (err) {
      setError(err.message || 'Failed to create user account.');
    } finally {
      setSubmitting(false);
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
        marginBottom: '2rem'
      }}>
        <div>
          <h2 style={{ fontSize: '1.65rem', color: 'var(--color-primary-dark)' }}>
            User Accounts & Role Governance
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Provision authorized faculty coordinators, manage student roles, and toggle access permissions
          </p>
        </div>

        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          <UserPlus size={16} /> Provision User Account
        </button>
      </div>

      {/* Filter Bar */}
      <div className="cipms-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by full name or campus email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.4rem' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-subtle)' }} />
          </div>

          <select
            className="form-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="leader">Team Leaders</option>
            <option value="faculty">Faculty Coordinators</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="active">Active Accounts</option>
            <option value="inactive">Deactivated Accounts</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <LoadingSpinner message="Querying user directory..." />
      ) : (
        <div className="cipms-table-container">
          <table className="cipms-table">
            <thead>
              <tr>
                <th>User Full Name</th>
                <th>Campus Email</th>
                <th>Assigned Role</th>
                <th>Department</th>
                <th>Status</th>
                <th>Created Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>{u.academic_year}</div>
                  </td>
                  <td>{u.email}</td>
                  <td><RoleBadge role={u.role} /></td>
                  <td>{u.department}</td>
                  <td>
                    <span className={`badge ${u.status === 'active' ? 'badge-success' : 'badge-error'}`}>
                      {u.status.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)' }}>
                    {u.created_at ? u.created_at.split('T')[0] : 'N/A'}
                  </td>
                  <td>
                    {u.id !== user?.id ? (
                      <button
                        onClick={() => setConfirmUser(u)}
                        className={`btn btn-sm ${u.status === 'active' ? 'btn-secondary' : 'btn-primary'}`}
                        style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                      >
                        {u.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)', fontStyle: 'italic' }}>
                        (Current Session)
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirm Deactivate / Activate Dialog */}
      <ConfirmDialog
        isOpen={!!confirmUser}
        onClose={() => setConfirmUser(null)}
        onConfirm={executeToggleStatus}
        title={confirmUser?.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
        message={`Are you sure you want to ${confirmUser?.status === 'active' ? 'deactivate' : 'activate'} ${confirmUser?.name}'s account? ${confirmUser?.status === 'active' ? 'They will be prevented from logging in.' : 'They will immediately regain platform access.'}`}
        confirmText={confirmUser?.status === 'active' ? 'Deactivate' : 'Activate'}
        isDestructive={confirmUser?.status === 'active'}
        loading={toggling}
      />

      {/* Provision User Account Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Provision Faculty / Administrator Account"
      >
        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem',
            backgroundColor: 'var(--color-error-bg)',
            color: 'var(--color-error)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.85rem',
            marginBottom: '1rem'
          }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreateUser}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Dr. Ramesh Kulkarni"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Campus Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. ramesh.kulkarni@cipms.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">System Role</label>
              <select
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="faculty">Faculty Coordinator</option>
                <option value="admin">Administrator</option>
                <option value="leader">Team Leader</option>
                <option value="student">Student</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Initial Password</label>
              <input
                type="text"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                className="form-input"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Designation / Title</label>
              <input
                type="text"
                className="form-input"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                required
              />
            </div>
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
              {submitting ? 'Provisioning...' : 'Provision Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default UserManagementPage;
