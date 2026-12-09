import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  MetricCard,
  PageHeading,
  ProgressBar,
} from '../../components/ui';
import { useTaskData } from '../../hooks/useTaskData';
import { useWorkspaceStore } from '../../stores/workspace.store';
import {
  getProjectMemberships,
  getMembershipMemberId,
  type ProjectMembership,
} from '../../services/team.service';
import { isOverdue } from '../../utils/task.utils';
import './TeamPage.css';

export default function TeamPage() {
  const { workspaceId, data, error, refresh } = useTaskData();
  const projects = useWorkspaceStore((state) => state.projects);

  const [memberships, setMemberships] = useState<ProjectMembership[] | null>(null);

  const [membershipError, setMembershipError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [role, setRole] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [sortWorkload, setSortWorkload] = useState(false);

  useEffect(() => {
    if (!workspaceId) return;

    let cancelled = false;

    getProjectMemberships(workspaceId)
      .then((result) => {
        if (cancelled) return;

        if (result.some((membership) => !getMembershipMemberId(membership))) {
          setMembershipError('Project membership identifier requires verification.');
          return;
        }

        setMemberships(result);
        setMembershipError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setMembershipError(
            err instanceof Error ? err.message : 'Unable to load project memberships.',
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  if (error) {
    return (
      <Card>
        <h2>Unable to load team</h2>
        <p className="text-error" role="alert">
          {error}
        </p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </Card>
    );
  }

  if (!data) {
    return <p role="status">Loading team...</p>;
  }

  const teamIds = new Set(data.team.map((member) => member.id));

  const assignedTasks = data.tasks.filter(
    (task) => task.assignee_id !== null && teamIds.has(task.assignee_id),
  );

  const activeTasks = assignedTasks.filter((task) => task.status !== 'done');

  const completedTasks = assignedTasks.filter((task) => task.status === 'done');

  const capacity = data.team.reduce(
    (total, member) => total + Math.max(0, member.task_capacity),
    0,
  );

  const overallWorkload = capacity ? Math.round((activeTasks.length / capacity) * 100) : 0;

  const averageActive = data.team.length
    ? Number((activeTasks.length / data.team.length).toFixed(1))
    : 0;

  const roles = [...new Set(data.team.map((member) => member.job_title))].sort();

  const members = data.team.map((member) => {
    const tasks = assignedTasks.filter((task) => task.assignee_id === member.id);

    const active = tasks.filter((task) => task.status !== 'done').length;

    const completed = tasks.filter((task) => task.status === 'done').length;

    const overdue = tasks.filter((task) => isOverdue(task)).length;

    const memberCapacity = Math.max(0, member.task_capacity);

    const percentage = memberCapacity ? Math.round((active / memberCapacity) * 100) : 0;

    const assignedProjectIds = new Set(
      (memberships ?? [])
        .filter((item) => getMembershipMemberId(item) === member.id)
        .map((item) => item.project_id),
    );

    const assignedProjects = projects.filter((project) => assignedProjectIds.has(project.id));

    return {
      ...member,
      active,
      completed,
      overdue,
      memberCapacity,
      percentage,
      assignedProjects,
    };
  });

  const filteredMembers = members
    .filter((member) => {
      const query = search.trim().toLowerCase();

      return (
        [member.full_name, member.job_title].some((value) => value.toLowerCase().includes(query)) &&
        (role === 'all' || member.job_title === role) &&
        (projectFilter === 'all' ||
          member.assignedProjects.some((project) => project.id === projectFilter))
      );
    })
    .sort((a, b) => (sortWorkload ? b.percentage - a.percentage || b.active - a.active : 0));

  return (
    <div className="projects-page">
      <PageHeading
        eyebrow="Workspace / Northstar"
        title="Team"
        description="The people behind the progress."
        action={
          <Button onClick={() => setSortWorkload((value) => !value)}>
            {sortWorkload ? 'Default order' : 'View workload'}
          </Button>
        }
      />

      <div className="dashboard-metrics">
        <MetricCard
          label="Team members"
          value={data.team.length}
          description={`Across ${projects.length} projects`}
        />

        <MetricCard
          label="Active tasks"
          value={activeTasks.length}
          description={`${averageActive} per person on average`}
        />

        <MetricCard
          label="Completed tasks"
          value={completedTasks.length}
          description={`From ${assignedTasks.length} total assignments`}
        />

        <MetricCard
          label="Workload"
          value={capacity ? `${overallWorkload}%` : 'N/A'}
          description={`${activeTasks.length} active / ${capacity} capacity`}
          color={overallWorkload >= 100 ? 'var(--color-warning)' : 'var(--color-lavender)'}
        />
      </div>

      <div className="projects-toolbar">
        <label className="project-search">
          <Search size={17} aria-hidden="true" />

          <input
            value={search}
            aria-label="Search team members"
            placeholder="Search team members..."
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <select
          className="project-filter"
          value={role}
          aria-label="Filter by role"
          onChange={(event) => setRole(event.target.value)}
        >
          <option value="all">Role: All</option>

          {roles.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          className="project-filter"
          value={projectFilter}
          aria-label="Filter by project"
          disabled={!memberships}
          onChange={(event) => setProjectFilter(event.target.value)}
        >
          <option value="all">Project: All</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      {membershipError && (
        <p className="text-error" role="alert">
          {membershipError}
        </p>
      )}

      <div className="team-table-panel">
        <div className="team-table-scroll">
          <table className="team-table">
            <thead>
              <tr>
                <th>Team member</th>
                <th className="team-project-column">Assigned projects</th>
                <th>Active</th>
                <th>Completed</th>
                <th>Overdue</th>
                <th>Workload</th>
                <th aria-label="Member actions" />
              </tr>
            </thead>

            <tbody>
              {filteredMembers.map((member) => {
                const high =
                  member.active > 0 && (member.memberCapacity === 0 || member.percentage >= 100);

                const workloadLabel =
                  member.memberCapacity === 0
                    ? 'No capacity'
                    : member.percentage > 100
                      ? 'Over capacity'
                      : high
                        ? 'High'
                        : 'Balanced';

                return (
                  <tr key={member.id}>
                    <td>
                      <div className="team-member">
                        <Avatar name={member.full_name} src={member.avatar_url} size={34} />

                        <div>
                          <p>{member.full_name}</p>
                          <span className="text-muted">{member.job_title}</span>
                        </div>
                      </div>
                    </td>

                    <td className="team-project-column">
                      <div className="team-project-tags">
                        {member.assignedProjects.map((project) => (
                          <Link
                            className="team-project-tag"
                            key={project.id}
                            title={project.name}
                            to={`/projects/${project.id}`}
                          >
                            {project.project_key}
                          </Link>
                        ))}

                        {!memberships && <span className="text-muted">Unavailable</span>}

                        {memberships && !member.assignedProjects.length && (
                          <span className="text-muted">None</span>
                        )}
                      </div>
                    </td>

                    <td>{member.active}</td>

                    <td className="text-success">{member.completed}</td>

                    <td className={member.overdue ? 'text-error' : 'text-muted'}>
                      {member.overdue}
                    </td>

                    <td>
                      <div className="team-workload">
                        <span className={high ? 'text-warning' : 'text-muted'}>
                          {workloadLabel} · {member.active}/{member.memberCapacity} active
                        </span>

                        <ProgressBar
                          value={
                            member.memberCapacity ? member.percentage : member.active ? 100 : 0
                          }
                          label={`${member.full_name}: ${member.active} active tasks out of ${member.memberCapacity} capacity`}
                          color={high ? 'var(--color-workload-high)' : undefined}
                        />
                      </div>
                    </td>

                    <td>
                      <Link
                        to={`/my-tasks?member=${member.id}`}
                        className="team-view-link"
                        aria-label={`View tasks assigned to ${member.full_name}`}
                      >
                        View <ArrowUpRight size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!filteredMembers.length && (
          <EmptyState
            title="No team members found"
            description="Try adjusting your search or filters."
          />
        )}

        <div className="team-table-footer">
          {filteredMembers.length} of {data.team.length} people · {projects.length} workspace
          projects · {capacity} total planning capacity
        </div>
      </div>

      <Card className="team-capacity-note">
        <strong>A shared view of capacity</strong>
        <p className="text-muted">Review high workloads before assigning new tasks.</p>
      </Card>
    </div>
  );
}
