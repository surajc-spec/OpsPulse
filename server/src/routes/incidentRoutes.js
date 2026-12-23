import { Router } from 'express';
import { z } from 'zod';
import {
  listIncidents,
  getIncidentById,
  createIncident,
  addIncidentUpdate,
  uploadIncidentAttachment,
  deleteIncidentAttachment,
  deleteIncident,
} from '../controllers/incidentController.js';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../models/Incident.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import { uploadSingleAttachment } from '../middleware/upload.js';

const router = Router();

const createIncidentSchema = z.object({
  title: z.string().trim().min(4).max(140),
  description: z.string().trim().min(5).max(2000),
  service: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid service ObjectId'),
  severity: z.enum(INCIDENT_SEVERITIES).default('medium'),
  reportedBy: z.string().trim().min(2).max(60),
});

const addUpdateSchema = z.object({
  status: z.enum(INCIDENT_STATUSES),
  message: z.string().trim().min(3).max(500),
  author: z.string().trim().min(2).max(60).optional(),
});

router.get('/', listIncidents);
router.post('/', validateBody(createIncidentSchema), createIncident);
router.get('/:id', validateObjectId('id'), getIncidentById);
router.post('/:id/updates', validateObjectId('id'), validateBody(addUpdateSchema), addIncidentUpdate);
router.post('/:id/attachments', validateObjectId('id'), uploadSingleAttachment, uploadIncidentAttachment);
router.delete(
  '/:id/attachments/:attachmentId',
  validateObjectId('id'),
  validateObjectId('attachmentId'),
  deleteIncidentAttachment
);
router.delete('/:id', validateObjectId('id'), deleteIncident);

export default router;
