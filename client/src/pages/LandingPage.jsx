import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Users,
  Award,
  BarChart3,
  ShieldCheck,
  Sparkles,
  Layers,
  Clock,
  Compass,
  Play
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export function LandingPage() {
  const { demoLogin, user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    projects: 5,
    tasks: 18,
    users: 9,
    avgProgress: 64
  });

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await api.get('/projects');
        if (res.success && res.projects) {
          const totalProjects = res.projects.length;
          const avg = totalProjects > 0
            ? Math.round(res.projects.reduce((acc, p) => acc + (p.progress_percentage || 0), 0) / totalProjects)
            : 0;
          setStats(prev => ({
            ...prev,
            projects: totalProjects,
            avgProgress: avg
          }));
        }
      } catch (err) {
        // Fallback to initial display stats
      }
    }
    loadStats();
  }, []);

  const handleLaunchRole = async (role) => {
    try {
      await demoLogin(role);
      if (role === 'admin') navigate('/dashboard/admin');
      else if (role === 'faculty') navigate('/dashboard/faculty');
      else if (role === 'leader') navigate('/dashboard/leader');
      else navigate('/dashboard/student');
    } catch (err) {
      navigate('/login');
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--color-bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Banner Navigation */}
      <header style={{
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--color-border)',
        padding: '1rem 2.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--color-primary)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(107, 30, 42, 0.25)'
          }}>
            <GraduationCap size={24} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--color-primary-dark)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              CIPMS
            </div>
            <div style={{ fontSize: '0.675rem', color: 'var(--color-accent-dark)', fontWeight: 700, letterSpacing: '0.05em' }}>
              CAMPUS INNOVATION & PROJECT MANAGEMENT SYSTEM
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {user ? (
            <Link to="/dashboard/student" className="btn btn-primary">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary">
                Student Register
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section style={{
        padding: '5.5rem 2rem 4.5rem 2rem',
        textAlign: 'center',
        maxWidth: '1000px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.35rem 0.95rem',
          backgroundColor: 'var(--color-primary-subtle)',
          color: 'var(--color-primary)',
          borderRadius: 'var(--radius-full)',
          fontSize: '0.8rem',
          fontWeight: 700,
          marginBottom: '1.75rem',
          border: '1px solid var(--color-primary-border)',
          boxShadow: 'var(--shadow-xs)'
        }}>
          <Sparkles size={15} />
          <span>Department of Computer Science & Engineering • Semester III</span>
        </div>

        <h1 style={{
          fontSize: '3.25rem',
          fontWeight: 800,
          color: 'var(--color-primary-dark)',
          lineHeight: 1.15,
          letterSpacing: '-0.035em',
          marginBottom: '1.35rem'
        }}>
          IDEAS INTO ACTION.<br />
          <span style={{ color: 'var(--color-accent-dark)' }}>PROJECTS INTO PROGRESS.</span>
        </h1>

        <p style={{
          fontSize: '1.15rem',
          color: 'var(--color-text-muted)',
          maxWidth: '720px',
          lineHeight: 1.65,
          marginBottom: '2.5rem'
        }}>
          A centralized digital engineering hub uniting students, team leaders, and faculty coordinators. Eliminate fragmented spreadsheets and messaging chaos with automated deliverable tracking, milestone timeline gates, and rubric-driven academic reviews.
        </p>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '2.5rem' }}>
          <Link to="/login" className="btn btn-primary btn-lg" style={{ gap: '0.75rem' }}>
            <span>Sign In to Your Workspace</span>
            <ArrowRight size={18} />
          </Link>
          <Link to="/projects" className="btn btn-secondary btn-lg" style={{ gap: '0.5rem' }}>
            <Compass size={18} />
            <span>Browse Campus Innovations</span>
          </Link>
        </div>

        {/* Instant Role Launch Pill Box */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: '0.85rem 1.25rem',
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.85rem',
          flexWrap: 'wrap',
          justifyContent: 'center'
        }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Instant Demo Launch:
          </span>
          <button
            onClick={() => handleLaunchRole('student')}
            className="btn btn-sm btn-secondary"
            style={{ fontSize: '0.775rem', borderLeft: '3px solid var(--color-success)' }}
          >
            <Play size={12} /> Student
          </button>
          <button
            onClick={() => handleLaunchRole('leader')}
            className="btn btn-sm btn-secondary"
            style={{ fontSize: '0.775rem', borderLeft: '3px solid var(--color-primary)' }}
          >
            <Play size={12} /> Team Leader
          </button>
          <button
            onClick={() => handleLaunchRole('faculty')}
            className="btn btn-sm btn-secondary"
            style={{ fontSize: '0.775rem', borderLeft: '3px solid var(--color-accent)' }}
          >
            <Play size={12} /> Faculty Coordinator
          </button>
          <button
            onClick={() => handleLaunchRole('admin')}
            className="btn btn-sm btn-secondary"
            style={{ fontSize: '0.775rem', borderLeft: '3px solid var(--color-error)' }}
          >
            <Play size={12} /> Administrator
          </button>
        </div>
      </section>

      {/* Live System Metrics Banner */}
      <section style={{
        backgroundColor: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)',
        borderBottom: '1px solid var(--color-border)',
        padding: '2.5rem 2rem'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '2rem',
          textAlign: 'center'
        }}>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-primary)', letterSpacing: '-0.02em' }}>
              {stats.projects}
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
              Registered Innovations
            </div>
          </div>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-accent-dark)', letterSpacing: '-0.02em' }}>
              {stats.tasks}+
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
              Tracked Deliverables
            </div>
          </div>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-primary-dark)', letterSpacing: '-0.02em' }}>
              {stats.avgProgress}%
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
              Average Progress Rate
            </div>
          </div>
          <div>
            <div style={{ fontSize: '2.4rem', fontWeight: 800, color: 'var(--color-success)', letterSpacing: '-0.02em' }}>
              100%
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>
              Faculty Mentorship Oversight
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Pillars */}
      <section style={{ padding: '5rem 2rem', maxWidth: '1240px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
          <h2 style={{ fontSize: '2.1rem', marginBottom: '0.75rem', color: 'var(--color-primary-dark)' }}>
            Built for Academic Rigor and Real-World Delivery
          </h2>
          <p style={{ maxWidth: '640px', margin: '0 auto', fontSize: '1rem', color: 'var(--color-text-muted)' }}>
            Engineered to streamline project lifecycles from concept inception to accredited course evaluation.
          </p>
        </div>

        <div className="grid-3">
          <div className="cipms-card" style={{ padding: '2.25rem' }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #F7EFF1 0%, #EEDBE0 100%)',
              color: 'var(--color-primary)',
              border: '1px solid #E8D0D5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.35rem'
            }}>
              <FolderKanban size={26} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Project Hub & Teams</h3>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--color-text-muted)' }}>
              Register multi-disciplinary projects across AI/ML, Web, IoT, and Cloud. Form teams with defined responsibilities, enforce member limits, and maintain centralized problem statements.
            </p>
          </div>

          <div className="cipms-card" style={{ padding: '2.25rem' }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #FAF6E8 0%, #F5ECC9 100%)',
              color: 'var(--color-accent-dark)',
              border: '1px solid #F0E2AA',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.35rem'
            }}>
              <Layers size={26} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Interactive Kanban & Tasks</h3>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--color-text-muted)' }}>
              Dual-mode task management with filterable tables and drag-and-drop Kanban board columns. Automatic mathematical progress calculation keeps team members accountable.
            </p>
          </div>

          <div className="cipms-card" style={{ padding: '2.25rem' }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)',
              color: 'var(--color-success)',
              border: '1px solid var(--color-success-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1.35rem'
            }}>
              <Award size={26} />
            </div>
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Faculty Mentorship & Reviews</h3>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--color-text-muted)' }}>
              Faculty coordinators evaluate submissions, provide structured feedback with 1-5 ratings, and approve or request revisions with automatic student notifications.
            </p>
          </div>
        </div>
      </section>

      {/* Role Personas Breakdown */}
      <section style={{ backgroundColor: '#FAF9F7', borderTop: '1px solid var(--color-border)', padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Four Tailored Stakeholder Dashboards</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>Every user experience is optimized for their specific academic role and security permissions.</p>
          </div>

          <div className="grid-4">
            <div className="cipms-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="badge badge-primary" style={{ marginBottom: '0.85rem' }}>Student</span>
                <h4 style={{ marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Individual Execution</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Track assigned tasks, monitor personal deadlines, view faculty feedback, and collaborate with team members.
                </p>
              </div>
              <button onClick={() => handleLaunchRole('student')} className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'space-between' }}>
                <span>Launch Student</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="cipms-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="badge badge-accent" style={{ marginBottom: '0.85rem' }}>Team Leader</span>
                <h4 style={{ marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Project Orchestration</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Form project teams, assign tasks, schedule milestone timelines, and monitor overall completion percentage.
                </p>
              </div>
              <button onClick={() => handleLaunchRole('leader')} className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'space-between' }}>
                <span>Launch Leader</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="cipms-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="badge badge-success" style={{ marginBottom: '0.85rem' }}>Faculty Coordinator</span>
                <h4 style={{ marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Academic Oversight</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Review registered projects, inspect progress metrics, conduct evaluations, and submit qualitative feedback.
                </p>
              </div>
              <button onClick={() => handleLaunchRole('faculty')} className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'space-between' }}>
                <span>Launch Faculty</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="cipms-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="badge badge-error" style={{ marginBottom: '0.85rem' }}>Administrator</span>
                <h4 style={{ marginBottom: '0.5rem', color: 'var(--color-primary-dark)' }}>Governance & Audit</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Manage users, provision faculty accounts, toggle active/inactive statuses, and export institutional reports.
                </p>
              </div>
              <button onClick={() => handleLaunchRole('admin')} className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'space-between' }}>
                <span>Launch Admin</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Academic Footer */}
      <footer style={{
        marginTop: 'auto',
        backgroundColor: 'var(--color-surface)',
        borderTop: '1px solid var(--color-border)',
        padding: '3rem 2rem',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '850px', margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.65rem', marginBottom: '0.85rem' }}>
            <GraduationCap size={22} style={{ color: 'var(--color-primary)' }} />
            <span style={{ fontWeight: 800, color: 'var(--color-primary-dark)', fontSize: '1.05rem', letterSpacing: '-0.01em' }}>
              Campus Innovation & Project Management System (CIPMS)
            </span>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '0.4rem', lineHeight: 1.5 }}>
            Software Development Fundamentals Course Project • B.Tech Computer Science and Engineering, Semester III
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-subtle)' }}>
            Full-Stack Architecture: React (Vite) Frontend, Node.js & Express REST Backend, MySQL / SQLite Relational Storage, and Automated Vitest Verification Suite.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
