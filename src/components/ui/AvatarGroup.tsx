import { Avatar } from './index';
import type { TeamMember } from '../../utils/task.utils';
import './AvatarGroup.css';

interface AvatarGroupProps {
  members: TeamMember[];
  limit?: number;
  size?: number;
}

export default function AvatarGroup({ members, limit = 5, size = 26 }: AvatarGroupProps) {
  const remaining = Math.max(0, members.length - limit);

  return (
    <div className="avatar-group" role="group" aria-label={`${members.length} project members`}>
      {members.slice(0, limit).map((member) => (
        <Avatar key={member.id} name={member.full_name} src={member.avatar_url} size={size} />
      ))}

      {remaining > 0 && (
        <span
          className="avatar-group-count"
          style={{ width: size, height: size }}
          aria-label={`${remaining} additional members`}
        >
          +{remaining}
        </span>
      )}

      {!members.length && <span className="text-muted">No members</span>}
    </div>
  );
}
