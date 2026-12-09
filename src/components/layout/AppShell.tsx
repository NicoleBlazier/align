import GlobalSearch from './GlobalSearch';
import Breadcrumbs from './Breadcrumbs';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, ListTodo, Users, Menu, X } from 'lucide-react';
import './AppShell.css';
import { useWorkspaceStore } from '../../stores/workspace.store';

const navigation = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'All Projects', path: '/projects', icon: FolderKanban },
  { label: 'My Tasks', path: '/my-tasks', icon: ListTodo },
  { label: 'Team', path: '/team', icon: Users },
];

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const projects = useWorkspaceStore((state) => state.projects);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    }

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside id="app-sidebar" className={`app-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <NavLink to="/dashboard" className="sidebar-brand" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark">a</span>
          <span className="sidebar-text">align</span>
        </NavLink>

        <div className="workspace-card" title="Northstar Digital">
          <span className="workspace-avatar">N</span>
          <div className="sidebar-text">
            <span className="workspace-name">Northstar Digital</span>
            <span className="workspace-caption">Workspace</span>
          </div>
        </div>

        <nav className="sidebar-navigation" aria-label="Main navigation">
          <span className="sidebar-section-label">Workspace</span>

          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end
              title={label}
              aria-label={label}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={19} aria-hidden="true" />
              <span className="sidebar-text">{label}</span>
            </NavLink>
          ))}
        </nav>

        <nav className="sidebar-navigation" aria-label="Project navigation">
          <span className="sidebar-section-label">Projects</span>

          {projects.map((project) => (
            <NavLink
              key={project.id}
              to={`/projects/${project.id}`}
              title={project.name}
              aria-label={project.name}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
            >
              <span
                className="project-nav-dot"
                aria-hidden="true"
                style={{ backgroundColor: project.color ?? 'var(--color-lavender)' }}
              />
              <span className="sidebar-text text-truncate">{project.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="profile-avatar" aria-hidden="true">
            MC
          </div>
          <div className="sidebar-text">
            <span className="workspace-name">Maya Chen</span>
            <span className="workspace-caption">Demo workspace</span>
          </div>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <button
            type="button"
            className="mobile-menu-button"
            aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileOpen}
            aria-controls="app-sidebar"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <Breadcrumbs />
          <div className="header-actions">
            <GlobalSearch />

            <div className="profile-avatar" title="Maya Chen">
              MC
            </div>
          </div>
        </header>

        <main id="main-content" className="app-content" tabIndex={-1} key={location.pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
