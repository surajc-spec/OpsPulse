import { Activity, AlertTriangle, CheckCircle2, Server } from 'lucide-react';

export function SummaryCards({ summary }) {
  const totals = summary?.totals || {
    services: 0,
    openIncidents: 0,
    criticalOpen: 0,
    resolvedIncidents: 0,
  };

  const cards = [
    {
      label: 'Monitored Services',
      value: totals.services,
      icon: <Server size={18} color="#38bdf8" />,
    },
    {
      label: 'Open Incidents',
      value: totals.openIncidents,
      icon: <Activity size={18} color="#f97316" />,
    },
    {
      label: 'Critical Open',
      value: totals.criticalOpen,
      icon: <AlertTriangle size={18} color="#ef4444" />,
    },
    {
      label: 'Resolved Incidents',
      value: totals.resolvedIncidents,
      icon: <CheckCircle2 size={18} color="#22c55e" />,
    },
  ];

  return (
    <div className="summary-grid">
      {cards.map((card) => (
        <div key={card.label} className="card">
          <div className="summary-card-label">
            <span>{card.label}</span>
            {card.icon}
          </div>
          <div className="summary-card-value">{card.value}</div>
        </div>
      ))}
    </div>
  );
}
