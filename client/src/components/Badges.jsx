import { PRIORITY_STYLES, ROLE_LABELS, ROLE_STYLES, STATUS_STYLES } from '../utils/constants';

const pill = 'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset';

export function StatusBadge({ status }) {
  return <span className={`${pill} ${STATUS_STYLES[status]?.badge}`}>{status}</span>;
}

export function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${style.text}`}>
      <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
      {priority}
    </span>
  );
}

export function RoleBadge({ role }) {
  return <span className={`${pill} ${ROLE_STYLES[role]}`}>{ROLE_LABELS[role]}</span>;
}
