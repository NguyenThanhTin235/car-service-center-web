import { Router } from 'express';
import { UploadController } from '../controllers/upload.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

// Endpoint: POST /api/upload
router.post('/', authenticate, upload.single('image'), UploadController.uploadImage);

export default router;
