import multer from 'multer';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB per image
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    const hasAllowedExtension = /\.(jpe?g|png|webp|gif|avif)$/i.test(file.originalname);
    const hasAllowedMime = ALLOWED_MIME.includes(file.mimetype);
    const hasUnknownMime = file.mimetype === 'application/octet-stream' && hasAllowedExtension;
    if (!hasAllowedMime && !hasUnknownMime) {
      const err = new Error('Chỉ chấp nhận định dạng ảnh JPG, PNG, WEBP, GIF hoặc AVIF.');
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
});
