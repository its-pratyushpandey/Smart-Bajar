import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp|gif/;
  const ok = allowed.test(file.mimetype);
  if (ok) cb(null, true);
  else cb(ApiError.badRequest('Only image files (jpeg, png, webp, gif) are allowed'));
};

export const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.upload.maxMb * 1024 * 1024 },
});

export default uploadImage;
