const BADGE_CLASS_MAP = {
  operational: 'badge-green',
  degraded: 'badge-yellow',
  outage: 'badge-red',
  maintenance: 'badge-purple',

  low: 'badge-blue',
  medium: 'badge-yellow',
  high: 'badge-orange',
  critical: 'badge-red',

  investigating: 'badge-red',
  identified: 'badge-orange',
  monitoring: 'badge-blue',
  resolved: 'badge-green',
};

export function StatusBadge({ value }) {
  const cls = BADGE_CLASS_MAP[value] || 'badge-blue';
  return (
    <span className={`badge ${cls}`}>
      <span className="badge-dot" />
      {value}
    </span>
  );
}
