import { Router } from 'express';
import { z } from 'zod';
import {
  listServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import { SERVICE_ENVIRONMENTS, SERVICE_STATUSES } from '../models/Service.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';

const router = Router();

const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(80),
  environment: z.enum(SERVICE_ENVIRONMENTS).default('production'),
  owner: z.string().trim().min(2).max(60),
  status: z.enum(SERVICE_STATUSES).default('operational'),
  description: z.string().trim().max(300).optional().default(''),
});

const updateServiceSchema = createServiceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update' }
);

router.get('/', listServices);
router.post('/', validateBody(createServiceSchema), createService);
router.get('/:id', validateObjectId('id'), getServiceById);
router.patch('/:id', validateObjectId('id'), validateBody(updateServiceSchema), updateService);
router.delete('/:id', validateObjectId('id'), deleteService);

export default router;
