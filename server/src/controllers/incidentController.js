import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { deleteAttachment, uploadAttachment } from '../services/storageService.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, serviceId, search, state } = req.query;
  const filter = {};

  if (status) {
    filter.status = status;
  } else if (state === 'open') {
    filter.status = { $ne: 'resolved' };
  } else if (state === 'resolved') {
    filter.status = 'resolved';
  }

  if (severity) filter.severity = severity;
  if (serviceId) filter.service = serviceId;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { reportedBy: { $regex: search, $options: 'i' } },
    ];
  }

  const incidents = await Incident.find(filter)
    .populate('service', 'name environment status owner')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: incidents });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('service', 'name environment status owner')
    .lean();

  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  res.json({ success: true, data: incident });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { title, description, service: serviceId, severity, reportedBy } = req.body;

  const service = await Service.findById(serviceId);
  if (!service) {
    throw new AppError('Referenced service not found', 404);
  }

  const incident = await Incident.create({
    title,
    description,
    service: service._id,
    severity,
    status: 'investigating',
    reportedBy,
    updates: [
      {
        status: 'investigating',
        message: 'Incident reported and investigation started.',
        author: reportedBy,
      },
    ],
  });

  // Automatically reflect severe incidents on the service health status
  if (severity === 'critical' && service.status === 'operational') {
    service.status = 'outage';
    await service.save();
  } else if (severity === 'high' && service.status === 'operational') {
    service.status = 'degraded';
    await service.save();
  }

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name environment status owner'
  );

  res.status(201).json({ success: true, data: populated });
});

export const addIncidentUpdate = asyncHandler(async (req, res) => {
  const { status, message, author } = req.body;

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  incident.updates.push({
    status,
    message,
    author: author || 'On-Call Engineer',
  });
  incident.status = status;

  if (status === 'resolved' && !incident.resolvedAt) {
    incident.resolvedAt = new Date();
  } else if (status !== 'resolved') {
    incident.resolvedAt = null;
  }

  await incident.save();

  // If resolved and no other open incidents exist for this service, restore operational status
  if (status === 'resolved') {
    const remainingOpen = await Incident.countDocuments({
      service: incident.service,
      _id: { $ne: incident._id },
      status: { $ne: 'resolved' },
    });
    if (remainingOpen === 0) {
      await Service.findByIdAndUpdate(incident.service, { status: 'operational' });
    }
  }

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name environment status owner'
  );

  res.json({ success: true, data: populated });
});

export const uploadIncidentAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('No file provided. Attach a file under the "file" field.', 400);
  }

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const uploaded = await uploadAttachment(req.file.buffer, {
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
  });

  incident.attachments.push({
    url: uploaded.url,
    publicId: uploaded.publicId,
    resourceType: uploaded.resourceType,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
  });

  await incident.save();

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name environment status owner'
  );

  res.status(201).json({ success: true, data: populated });
});

export const deleteIncidentAttachment = asyncHandler(async (req, res) => {
  const { id, attachmentId } = req.params;

  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const attachment = incident.attachments.id(attachmentId);
  if (!attachment) {
    throw new AppError('Attachment not found', 404);
  }

  await deleteAttachment(attachment.publicId, attachment.resourceType);
  attachment.deleteOne();
  await incident.save();

  const populated = await Incident.findById(incident._id).populate(
    'service',
    'name environment status owner'
  );

  res.json({ success: true, data: populated });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  if (incident.attachments.length > 0) {
    await Promise.allSettled(
      incident.attachments.map((att) =>
        deleteAttachment(att.publicId, att.resourceType)
      )
    );
  }

  await incident.deleteOne();
  res.json({ success: true, message: 'Incident deleted' });
});
