export function SummaryCards({ summary }) {
  const totals = summary?.totals || {
    services: 0,
    openIncidents: 0,
    criticalOpen: 0,
    resolvedIncidents: 0,
  };

  const items = [
    { label: 'Services', value: totals.services },
    { label: 'Open Incidents', value: totals.openIncidents },
    { label: 'Critical Open', value: totals.criticalOpen, highlight: totals.criticalOpen > 0 },
    { label: 'Resolved', value: totals.resolvedIncidents },
  ];

  return (
    <div className="summary-strip">
      {items.map((item) => (
        <div key={item.label} className="summary-cell">
          <div className="summary-label">{item.label}</div>
          <div
            className="summary-value"
            style={item.highlight ? { color: 'var(--red)' } : undefined}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
