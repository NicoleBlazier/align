import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import DashboardPage from '../features/dashboard/DashboardPage';
import ProjectsPage from '../features/projects/ProjectsPage';
import ProjectOverviewPage from '../features/projects/ProjectOverviewPage';
import KanbanPage from '../features/tasks/KanbanPage';
import TaskListPage from '../features/tasks/TaskListPage';
import MyTasksPage from '../features/tasks/MyTasksPage';
import TeamPage from '../features/team/TeamPage';

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="dashboard" element={<DashboardPage />} />

          <Route path="projects" element={<ProjectsPage />} />

          <Route path="projects/:projectId" element={<ProjectOverviewPage />} />

          <Route path="projects/:projectId/board" element={<KanbanPage />} />

          <Route path="projects/:projectId/tasks" element={<TaskListPage />} />

          <Route path="my-tasks" element={<MyTasksPage />} />

          <Route path="team" element={<TeamPage />} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
