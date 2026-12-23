import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const listServices = asyncHandler(async (req, res) => {
  const { environment, status, search } = req.query;
  const filter = {};

  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { owner: { $regex: search, $options: 'i' } },
    ];
  }

  const services = await Service.find(filter).sort({ createdAt: -1 }).lean();

  // Attach active incident count per service
  const activeCounts = await Incident.aggregate([
    { $match: { status: { $ne: 'resolved' } } },
    { $group: { _id: '$service', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(activeCounts.map((c) => [String(c._id), c.count]));

  const enriched = services.map((svc) => ({
    ...svc,
    activeIncidentCount: countMap.get(String(svc._id)) || 0,
  }));

  res.json({ success: true, data: enriched });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).lean();
  if (!service) {
    throw new AppError('Service not found', 404);
  }
  res.json({ success: true, data: service });
});

export const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(req.body);
  res.status(201).json({ success: true, data: service });
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!service) {
    throw new AppError('Service not found', 404);
  }
  res.json({ success: true, data: service });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const openIncidents = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'resolved' },
  });

  if (openIncidents > 0) {
    throw new AppError(
      'Cannot delete service with active incidents. Resolve or delete them first.',
      409
    );
  }

  await Incident.deleteMany({ service: service._id });
  await service.deleteOne();

  res.json({ success: true, message: 'Service deleted' });
});
