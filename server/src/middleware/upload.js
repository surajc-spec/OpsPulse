import path from 'node:path';
import multer from 'multer';
import { AppError } from './errorHandler.js';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_EXTENSIONS = new Map([
  ['image/png', ['.png']],
  ['image/jpeg', ['.jpg', '.jpeg']],
  ['image/webp', ['.webp']],
  ['image/gif', ['.gif']],
  ['application/pdf', ['.pdf']],
  ['text/plain', ['.txt', '.log']],
  ['text/csv', ['.csv']],
  ['application/json', ['.json']],
]);

export const uploadSingleAttachment = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const allowedExts = ALLOWED_MIME_EXTENSIONS.get(file.mimetype);
    const ext = path.extname(file.originalname || '').toLowerCase();

    if (!allowedExts || !allowedExts.includes(ext)) {
      return cb(
        new AppError(
          `Unsupported file type or extension (${file.mimetype} / ${ext || 'none'}). Allowed: PNG, JPEG, WEBP, GIF, PDF, TXT, LOG, CSV, JSON.`,
          400
        )
      );
    }
    cb(null, true);
  },
}).single('file');
