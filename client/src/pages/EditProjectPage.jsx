import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Save } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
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

export function EditProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    problem_statement: '',
    domain: '',
    objectives: '',
    tech_stack: '',
    start_date: '',
    end_date: '',
    faculty_id: '',
    max_team_size: 4,
    visibility: 'public',
    status: 'in_progress'
  });

  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [projRes, facRes] = await Promise.all([
          api.get(`/projects/${id}`),
          api.get('/users?role=faculty')
        ]);

        if (projRes.success && projRes.project) {
          const p = projRes.project;
          setFormData({
            title: p.title,
            description: p.description,
            problem_statement: p.problem_statement,
            domain: p.domain,
            objectives: p.objectives,
            tech_stack: p.tech_stack,
            start_date: p.start_date,
            end_date: p.end_date,
            faculty_id: p.faculty_id ? p.faculty_id.toString() : '',
            max_team_size: p.max_team_size,
            visibility: p.visibility,
            status: p.status
          });
        }
        if (facRes.success && facRes.users) {
          setFacultyList(facRes.users);
        }
      } catch (err) {
        setError('Failed to load project details.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      setSubmitting(true);
      await api.put(`/projects/${id}`, formData);
      navigate(`/projects/${id}`);
    } catch (err) {
      setError(err.message || 'Failed to update project.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading project for editing..." />;

  return (
    <div className="page-container animate-fade-in" style={{ maxWidth: '880px' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to={`/projects/${id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--color-primary)', fontWeight: 600, marginBottom: '0.75rem' }}>
          <ArrowLeft size={16} /> Back to Project Hub
        </Link>
        <h2 style={{ fontSize: '1.75rem', color: 'var(--color-primary-dark)' }}>
          Edit Project Specifications
        </h2>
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
          <div className="form-group">
            <label className="form-label">Project Title</label>
            <input
              type="text"
              name="title"
              className="form-input"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Project Description</label>
            <textarea
              name="description"
              className="form-textarea"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Problem Statement</label>
            <textarea
              name="problem_statement"
              className="form-textarea"
              value={formData.problem_statement}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Domain</label>
              <select
                name="domain"
                className="form-select"
                value={formData.domain}
                onChange={handleChange}
              >
                {DOMAIN_OPTIONS.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Project Lifecycle Status</label>
              <select
                name="status"
                className="form-select"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="under_review">Under Review</option>
                <option value="revision_required">Revision Required</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Technology Stack</label>
            <input
              type="text"
              name="tech_stack"
              className="form-input"
              value={formData.tech_stack}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Objectives</label>
            <textarea
              name="objectives"
              className="form-textarea"
              value={formData.objectives}
              onChange={handleChange}
              rows={3}
              required
            />
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                name="start_date"
                className="form-input"
                value={formData.start_date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Expected Completion Date</label>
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

          <div className="grid-3">
            <div className="form-group">
              <label className="form-label">Faculty Mentor</label>
              <select
                name="faculty_id"
                className="form-select"
                value={formData.faculty_id}
                onChange={handleChange}
              >
                <option value="">No Mentor Assigned</option>
                {facultyList.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Max Team Size</label>
              <select
                name="max_team_size"
                className="form-select"
                value={formData.max_team_size}
                onChange={handleChange}
              >
                {[2, 3, 4, 5, 6, 8].map(s => (
                  <option key={s} value={s}>{s} Members</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Visibility</label>
              <select
                name="visibility"
                className="form-select"
                value={formData.visibility}
                onChange={handleChange}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
            <Link to={`/projects/${id}`} className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              <Save size={16} />
              <span>{submitting ? 'Saving Changes...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditProjectPage;
