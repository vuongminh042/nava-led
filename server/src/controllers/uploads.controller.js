import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured,
} from '../config/cloudinary.js';

export async function getUploadStatus(_req, res) {
  res.json({ configured: isCloudinaryConfigured() });
}

export async function uploadSingleImage(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'Vui lòng chọn file ảnh để tải lên.' });
  }
  const folder = String(req.query.folder || 'general').replace(/[^a-zA-Z0-9/_-]/g, '');
  const result = await uploadBufferToCloudinary(req.file.buffer, folder);
  res.status(201).json({ image: result });
}

export async function uploadMultipleImages(req, res) {
  const files = req.files || [];
  if (!files.length) {
    return res.status(400).json({ message: 'Vui lòng chọn ít nhất một file ảnh.' });
  }
  const folder = String(req.query.folder || 'products').replace(/[^a-zA-Z0-9/_-]/g, '');
  const results = await Promise.allSettled(files.map((file) => uploadBufferToCloudinary(file.buffer, folder)));
  const images = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
  const failedUpload = results.find((result) => result.status === 'rejected');
  if (failedUpload) {
    const cleanupResults = await Promise.allSettled(images.map((image) => deleteFromCloudinary(image.publicId)));
    cleanupResults.forEach((result) => {
      if (result.status === 'rejected') {
        console.error('[Cloudinary] Failed to roll back a partial image upload:', result.reason);
      }
    });
    throw failedUpload.reason;
  }
  res.status(201).json({ images });
}

export async function removeImage(req, res) {
  const { publicId } = req.body;
  if (!publicId) {
    return res.status(400).json({ message: 'Thiếu publicId của ảnh cần xóa.' });
  }
  await deleteFromCloudinary(publicId);
  res.json({ message: 'Đã xóa ảnh khỏi Cloudinary.' });
}
