# Align

**[Launch Live Demo](https://align-project-management.netlify.app/dashboard)**

A responsive, full-stack project management application designed
to bring projects, tasks, and teams together in one workspace.

Align is an interactive portfolio project demonstrating UX design,
frontend engineering, database architecture, API integration,
authentication, and application security.

## Overview

Align provides a collaborative project management experience
inspired by modern productivity platforms such as Linear and Trello.

Visitors explore a fictional digital product team, Northstar Digital,
through an independently initialized demo workspace.

No account registration is required.

## Features

### Dashboard

- Dynamic workspace metrics
- Project completion and health indicators
- Task distribution visualization
- Upcoming deadlines
- Recent activity
- Team workload analysis

### Project Management

- Create, edit, and delete projects
- Search and filter projects
- Project ownership and membership
- Dynamic completion calculations
- Project health and deadline tracking

### Task Management

- Interactive Kanban board
- Drag-and-drop task organization
- Persistent task ordering
- Searchable and filterable task lists
- Task creation and editing
- Priority and status management
- Assignee selection
- Multiple task labels
- Subtask management
- Task activity history

### My Tasks

- Personalized task dashboard
- Overdue, upcoming, and completed task groups
- Quick task completion controls
- Project, priority, and status filters

### Team

- Team directory
- Project membership information
- Individual workload calculations
- Capacity-based workload indicators
- Individual member task views

### Application Experience

- Global workspace search
- Keyboard search shortcut
- Reusable modal dialogs and task drawers
- Dynamic breadcrumbs
- Responsive desktop, tablet, and mobile layouts
- Consistent dark-themed design system

## Technology Stack

| Category             | Technology                |
| -------------------- | ------------------------- |
| Frontend             | React, TypeScript         |
| Build tooling        | Vite                      |
| Styling              | CSS, custom design tokens |
| Routing              | React Router              |
| State management     | Zustand                   |
| Drag and drop        | dnd-kit                   |
| Forms                | React Hook Form           |
| Validation           | Zod                       |
| Icons                | Lucide React              |
| Backend              | Supabase                  |
| Database             | PostgreSQL                |
| Authentication       | Supabase Auth             |
| Bot protection       | Cloudflare Turnstile      |
| Database maintenance | pg_cron                   |
| Design               | Figma                     |
| API testing          | Postman                   |
| Code quality         | ESLint, Prettier          |
| Hosting target       | Netlify                   |

## Architecture

The frontend uses a feature-based architecture with reusable
components, typed services, shared utilities, and centralized
workspace state.

```text
src/
  app/
  assets/
  components/
    ui/
    layout/
    feedback/
  features/
    auth/
    dashboard/
    projects/
    tasks/
    team/
  hooks/
  lib/
  services/
  stores/
  styles/
  types/
  utils/
```

Supabase provides the database, authentication, API layer,
and PostgreSQL functions.

Generated database types provide TypeScript integration
between the frontend and backend.

## Database Design

The application uses nine relational database tables:

- workspaces
- team_members
- projects
- project_members
- tasks
- subtasks
- labels
- task_labels
- activity_logs

PostgreSQL functions support demo workspace initialization
and persistent Kanban task movement.

Database triggers maintain task identifiers, timestamps,
completion information, and activity history.

## Interactive Demo

Each visitor authenticates anonymously and receives an
independent copy of the demonstration workspace.

The initial workspace includes:

- 4 projects
- 48 tasks
- 144 subtasks
- 8 team members
- 8 task labels
- Historical task activity

The demo uses fictional people and project data.

## Security

The application incorporates:

- PostgreSQL Row Level Security
- Workspace ownership policies
- Composite foreign key constraints
- Anonymous authentication
- CAPTCHA-protected sign-in
- Restricted database maintenance functions
- Anonymous workspace retention and cleanup logic
- Environment-based configuration

The intended demo retention period is 30 days.

## Local Development

### Prerequisites

- Node.js 24
- npm
- Configured Supabase project
- Cloudflare Turnstile site key

The Supabase project must contain the Align database schema,
functions, policies, and master demonstration data.

### Installation

```bash
npm ci
```

Create a local environment file:

```bash
cp .env.example .env.local
```

Configure the following variables:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_TURNSTILE_SITE_KEY=
```

Start the development server:

```bash
npm run dev
```

## Available Scripts

| Command              | Purpose                  |
| -------------------- | ------------------------ |
| npm run dev          | Start development server |
| npm run build        | Create production build  |
| npm run preview      | Preview production build |
| npm run lint         | Run ESLint               |
| npm run format       | Format source files      |
| npm run format:check | Verify code formatting   |

## Design Process

Align was developed through an end-to-end product design
and engineering workflow:

1. Product requirements and scope definition
2. User experience and interaction planning
3. Relational database architecture
4. API development and Postman testing
5. Desktop and tablet design in Figma
6. Responsive React implementation
7. Backend integration
8. Functional testing and security hardening
9. Production preparation

## Project Scope

Align is an interactive portfolio demonstration rather than
a commercial multi-user collaboration service.

Real-time collaboration, team invitations, external integrations,
and notification delivery are outside the current scope.

## Author

Nicole Blazier

UX Design | Frontend Engineering | Full-Stack Application Development
