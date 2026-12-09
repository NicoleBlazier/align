import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import './ui.css';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`ui-button ui-button--${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`ui-card ${className}`}>{children}</section>;
}

const statusLabels: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
  on_track: 'On track',
  at_risk: 'At risk',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`ui-badge ui-badge--${status.replaceAll('_', '-')}`}>
      {statusLabels[status] ?? status}
    </span>
  );
}

export function PriorityIndicator({ priority }: { priority: string }) {
  return (
    <span className={`ui-priority ui-priority--${priority}`}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
}

export function Avatar({
  name,
  src,
  size = 32,
}: {
  name: string;
  src?: string | null;
  size?: number;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <span
      className="ui-avatar"
      title={name}
      role="img"
      aria-label={name}
      style={{ width: size, height: size }}
    >
      {src ? <img src={src} alt="" /> : initials}
    </span>
  );
}

export function ProgressBar({
  value,
  color,
  label = 'Progress',
}: {
  value: number;
  color?: string;
  label?: string;
}) {
  const percentage = Math.max(0, Math.min(100, value));

  return (
    <div
      className="ui-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
    >
      <div
        className="ui-progress__fill"
        style={{ width: `${percentage}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function MetricCard({
  label,
  value,
  description,
  color,
}: {
  label: string;
  value: number | string;
  description?: string;
  color?: string;
}) {
  return (
    <Card className="ui-metric">
      <span className="ui-metric__label">{label}</span>
      <strong className="ui-metric__value tabular-nums" style={{ color }}>
        {typeof value === 'number' ? String(value).padStart(2, '0') : value}
      </strong>
      {description && <span className="ui-metric__description">{description}</span>}
    </Card>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="ui-page-heading">
      <div>
        {eyebrow && <p className="ui-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="ui-empty-state">
      <Inbox size={28} aria-hidden="true" />
      <h3>{title}</h3>
      {description && <p>{description}</p>}
    </div>
  );
}
