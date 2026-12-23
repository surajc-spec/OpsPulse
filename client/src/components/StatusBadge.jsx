const BADGE_CLASS_MAP = {
  // Service statuses
  operational: 'badge-green',
  degraded: 'badge-yellow',
  outage: 'badge-red',
  maintenance: 'badge-purple',

  // Incident severities
  low: 'badge-blue',
  medium: 'badge-yellow',
  high: 'badge-orange',
  critical: 'badge-red',

  // Incident statuses
  investigating: 'badge-red',
  identified: 'badge-orange',
  monitoring: 'badge-blue',
  resolved: 'badge-green',
};

export function StatusBadge({ value }) {
  const cls = BADGE_CLASS_MAP[value] || 'badge-blue';
  return <span className={`badge ${cls}`}>{value}</span>;
}
