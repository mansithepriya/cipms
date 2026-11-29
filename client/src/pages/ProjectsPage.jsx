import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FolderKanban,
  Search,
  PlusCircle,
  Filter,
  Users,
  CheckSquare,
  Calendar,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ProgressBar from '../components/ProgressBar';
import { StatusBadge } from '../components/Badge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import api from '../services/api';

const DOMAINS = [
  'All Domains',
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

export function ProjectsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState(searchParams.get('domain') || 'All Domains');
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'All Statuses');
  const [myProjectsOnly, setMyProjectsOnly] = useState(searchParams.get('my_projects') === 'true');

  useEffect(() => {
    async function fetchProjects() {
      try {
        setLoading(true);
        let endpoint = '/projects?';
        const params = [];

        if (myProjectsOnly) params.push('my_projects=true');
        if (selectedDomain && selectedDomain !== 'All Domains') params.push(`domain=${encodeURIComponent(selectedDomain)}`);
        if (selectedStatus && selectedStatus !== 'All Statuses') params.push(`status=${encodeURIComponent(selectedStatus)}`);
        if (search) params.push(`search=${encodeURIComponent(search)}`);

        endpoint += params.join('&');
        const res = await api.get(endpoint);
        if (res.success) {
          setProjects(res.projects || []);
        }
      } catch (err) {
        console.error('Failed to load projects:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchProjects();
  }, [selectedDomain, selectedStatus, myProjectsOnly, search]);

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
            {myProjectsOnly ? 'My Projects Portfolio' : 'Campus Projects & Innovations'}
          </h2>
          <p style={{ fontSize: '0.875rem' }}>
            Browse registered student engineering initiatives, teams, and active milestones
          </p>
        </div>

        <Link to="/projects/new" className="btn btn-primary">
          <PlusCircle size={17} />
          <span>Register New Project</span>
        </Link>
      </div>

      {/* Tabs & Search Filter Bar */}
      <div className="cipms-card" style={{ padding: '1.25rem', marginBottom: '1.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.75rem' }}>
          <button
            onClick={() => setMyProjectsOnly(false)}
            className={`tab-btn ${!myProjectsOnly ? 'active' : ''}`}
            style={{ padding: '0.4rem 0.85rem' }}
          >
            All Campus Projects
          </button>
          <button
            onClick={() => setMyProjectsOnly(true)}
            className={`tab-btn ${myProjectsOnly ? 'active' : ''}`}
            style={{ padding: '0.4rem 0.85rem' }}
          >
            My Projects Only
          </button>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1.25fr 1fr',
          gap: '1rem'
        }}>
          {/* Search Input */}
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by title, description, or tech stack..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '2.4rem' }}
            />
            <Search
              size={17}
              style={{
                position: 'absolute',
                left: '0.85rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--color-text-subtle)'
              }}
            />
          </div>

          {/* Domain Dropdown */}
          <select
            className="form-select"
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
          >
            {DOMAINS.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            className="form-select"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All Statuses">All Statuses</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="under_review">Under Review</option>
            <option value="revision_required">Revision Required</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <LoadingSpinner message="Searching registered projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects match your criteria"
          description="Try adjusting your search query, clearing domain filters, or create a brand new project."
          actionText="Register New Project"
          actionTo="/projects/new"
        />
      ) : (
        <div className="grid-3">
          {projects.map(project => (
            <div
              key={project.id}
              className="cipms-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '1.5rem'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>
                    {project.domain}
                  </span>
                  <StatusBadge status={project.status} />
                </div>

                <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '0.5rem', lineHeight: 1.3 }}>
                  <Link to={`/projects/${project.id}`} style={{ color: 'inherit' }}>
                    {project.title}
                  </Link>
                </h3>

                <p style={{
                  fontSize: '0.85rem',
                  lineHeight: 1.5,
                  marginBottom: '1rem',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>
                  {project.description}
                </p>

                {/* Tech Stack tags */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '1.25rem' }}>
                  {project.tech_stack.split(',').slice(0, 4).map((tech, i) => (
                    <span
                      key={i}
                      style={{
                        fontSize: '0.7rem',
                        padding: '0.15rem 0.45rem',
                        backgroundColor: '#FAF9F8',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-sm)',
                        color: 'var(--color-text-muted)'
                      }}
                    >
                      {tech.trim()}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                {/* Progress bar */}
                <div style={{ marginBottom: '1rem' }}>
                  <ProgressBar percentage={project.progress_percentage} height={6} />
                </div>

                {/* Footer metadata */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid var(--color-border)',
                  fontSize: '0.775rem',
                  color: 'var(--color-text-subtle)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Users size={14} />
                    <span>{project.member_count} / {project.max_team_size} members</span>
                  </div>

                  <Link
                    to={`/projects/${project.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      color: 'var(--color-primary)',
                      fontWeight: 600
                    }}
                  >
                    <span>View Project</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProjectsPage;
