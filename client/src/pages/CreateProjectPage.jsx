import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FolderPlus, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const DOMAIN_OPTIONS = [
  'Artificial Intelligence and Machine Learning',
  'Web Development',
  'Mobile Application Development',
  'Healthcare Technology',
  'Education Technology',
  'Civic Technology',
  'Cloud Computing',
  'Internet of Things',
  'Data Science',
  'Sustainability',
  'Other'
];

export function CreateProjectPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    problem_statement: '',
    domain: 'Artificial Intelligence and Machine Learning',
    objectives: '',
    tech_stack: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    faculty_id: '',
    max_team_size: 4,
    visibility: 'public'
  });

  const [facultyList, setFacultyList] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadFaculty() {
      try {
        const res = await api.get('/users?role=faculty');
        if (res.success && res.users) {
          setFacultyList(res.users);
          if (res.users.length > 0) {
            setFormData(prev => ({ ...prev, faculty_id: res.users[0].id.toString() }));
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadFaculty();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (new Date(formData.end_date) <= new Date(formData.start_date)) {
      setError('Expected completion date must be strictly after the start date.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/projects', formData);
      if (res.success && res.projectId) {
        navigate(`/projects/${res.projectId}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: '880px' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/projects" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600, marginBottom: '0.75rem' }}>
          <ArrowLeft size={16} /> Back to Projects
        </Link>
        <h2 style={{ fontSize: '1.75rem', color: 'var(--color-primary-dark)' }}>
          Register Innovation Initiative
        </h2>
        <p style={{ fontSize: '0.875rem' }}>
          Complete the 12 project specifications to initialize your workspace and recruit team members
        </p>
      </div>

      <div className="cipms-card" style={{ padding: '2rem' }}>
        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.75rem 1rem',
            backgroundColor: 'var(--color-error-bg)',
            border: '1px solid var(--color-error-border)',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--color-error)',
            fontSize: '0.85rem',
            marginBottom: '1.5rem'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* 1. Title */}
          <div className="form-group">
            <label className="form-label">1. Project Title</label>
            <input
              type="text"
              name="title"
              className="form-input"
              placeholder="e.g. Smart Healthcare Management System"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          {/* 2. Description */}
          <div className="form-group">
            <label className="form-label">2. Project Description</label>
            <textarea
              name="description"
              className="form-textarea"
              placeholder="Comprehensive summary of the initiative, user personas, and target outcomes..."
              value={formData.description}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          {/* 3. Problem Statement */}
          <div className="form-group">
            <label className="form-label">3. Problem Statement</label>
            <textarea
              name="problem_statement"
              className="form-textarea"
              placeholder="What specific campus, civic, or industrial problem is being solved? Why do current methods fail?..."
              value={formData.problem_statement}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          <div className="grid-2">
            {/* 4. Domain */}
            <div className="form-group">
              <label className="form-label">4. Project Domain</label>
              <select
                name="domain"
                className="form-select"
                value={formData.domain}
                onChange={handleChange}
                required
              >
                {DOMAIN_OPTIONS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* 6. Technology Stack */}
            <div className="form-group">
              <label className="form-label">6. Technology Stack (comma-separated)</label>
              <input
                type="text"
                name="tech_stack"
                className="form-input"
                placeholder="e.g. React, Node.js, Express, MySQL, Tailwind"
                value={formData.tech_stack}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* 5. Objectives */}
          <div className="form-group">
            <label className="form-label">5. Measurable Project Objectives</label>
            <textarea
              name="objectives"
              className="form-textarea"
              placeholder="1. Build secure patient login with role-based access.&#10;2. Implement real-time WebRTC consultation stream.&#10;3. Benchmark API response times under 200ms."
              value={formData.objectives}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          <div className="grid-2">
            {/* 7. Start Date */}
            <div className="form-group">
              <label className="form-label">7. Project Start Date</label>
              <input
                type="date"
                name="start_date"
                className="form-input"
                value={formData.start_date}
                onChange={handleChange}
                required
              />
            </div>

            {/* 8. End Date */}
            <div className="form-group">
              <label className="form-label">8. Expected Completion Date</label>
              <input
                type="date"
                name="end_date"
                className="form-input"
                value={formData.end_date}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="grid-2">
            {/* 9. Team Leader */}
            <div className="form-group">
              <label className="form-label">9. Designated Team Leader</label>
              <input
                type="text"
                className="form-input"
                value={`${user?.name} (${user?.email})`}
                disabled
                style={{ backgroundColor: '#FAF9F8', color: 'var(--color-text-muted)' }}
              />
            </div>

            {/* 10. Faculty Mentor */}
            <div className="form-group">
              <label className="form-label">10. Faculty Mentor / Coordinator</label>
              <select
                name="faculty_id"
                className="form-select"
                value={formData.faculty_id}
                onChange={handleChange}
              >
                <option value="">Select Mentor (Optional)</option>
                {facultyList.map(f => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.department})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2">
            {/* 11. Max Team Size */}
            <div className="form-group">
              <label className="form-label">11. Maximum Team Size</label>
              <select
                name="max_team_size"
                className="form-select"
                value={formData.max_team_size}
                onChange={handleChange}
              >
                {[2, 3, 4, 5, 6, 8].map(size => (
                  <option key={size} value={size}>{size} Members</option>
                ))}
              </select>
            </div>

            {/* 12. Visibility */}
            <div className="form-group">
              <label className="form-label">12. Project Visibility</label>
              <select
                name="visibility"
                className="form-select"
                value={formData.visibility}
                onChange={handleChange}
              >
                <option value="public">Public (Visible to Campus Community)</option>
                <option value="private">Private (Restricted to Team & Faculty)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
            <Link to="/projects" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Registering Project...' : 'Register Project & Initialize Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateProjectPage;
