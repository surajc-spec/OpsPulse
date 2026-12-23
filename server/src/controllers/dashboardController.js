import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const [services, openIncidents, resolvedCount, severityAgg] = await Promise.all([
    Service.find().sort({ name: 1 }).lean(),
    Incident.find({ status: { $ne: 'resolved' } })
      .populate('service', 'name environment status')
      .sort({ createdAt: -1 })
      .lean(),
    Incident.countDocuments({ status: 'resolved' }),
    Incident.aggregate([
      { $match: { status: { $ne: 'resolved' } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
  ]);

  const serviceStatusCounts = {
    operational: 0,
    degraded: 0,
    outage: 0,
    maintenance: 0,
  };
  for (const svc of services) {
    if (serviceStatusCounts[svc.status] !== undefined) {
      serviceStatusCounts[svc.status] += 1;
    }
  }

  const openBySeverity = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };
  for (const item of severityAgg) {
    if (openBySeverity[item._id] !== undefined) {
      openBySeverity[item._id] = item.count;
    }
  }

  res.json({
    success: true,
    data: {
      totals: {
        services: services.length,
        openIncidents: openIncidents.length,
        resolvedIncidents: resolvedCount,
        criticalOpen: openBySeverity.critical,
      },
      serviceStatusCounts,
      openBySeverity,
      recentOpenIncidents: openIncidents.slice(0, 5),
    },
  });
});
