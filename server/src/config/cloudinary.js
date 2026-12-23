import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  const isSet = (value) => {
    const normalized = value?.trim() || '';
    return normalized.length > 0 && !/^(your_|change_me|<)/i.test(normalized);
  };
  return isSet(cloudName) && isSet(apiKey) && isSet(apiSecret);
}

export function configureCloudinary() {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName?.trim(),
      api_key: env.cloudinary.apiKey?.trim(),
      api_secret: env.cloudinary.apiSecret?.trim(),
      secure: true,
    });
  }
}

export function uploadBufferToCloudinary(buffer, subfolder = 'products') {
  configureCloudinary();
  if (!isCloudinaryConfigured()) {
    const err = new Error(
      'Cloudinary chưa được cấu hình. Vui lòng điền CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY và CLOUDINARY_API_SECRET trong server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error('File ảnh trống hoặc không hợp lệ.');
    err.statusCode = 400;
    throw err;
  }

  const baseFolder = (env.cloudinary.folder || '').trim();
  const folder = [baseFolder, subfolder].filter(Boolean).join('/').replace(/\/+/g, '/');

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary upload error]', {
            http_code: error.http_code,
            message: error.message,
          });
          error.isCloudinaryError = true;
          return reject(error);
        }
        if (!result?.secure_url || !result.public_id) {
          const resultError = new Error('Cloudinary không trả về thông tin ảnh sau khi tải lên.');
          resultError.isCloudinaryError = true;
          return reject(resultError);
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.on('error', (error) => {
      console.error('[Cloudinary stream error]', error);
      error.isCloudinaryError = true;
      reject(error);
    });
    stream.end(buffer);
  });
}

export async function deleteFromCloudinary(publicId) {
  if (!publicId) return null;
  if (!isCloudinaryConfigured()) {
    const err = new Error('Cloudinary chưa được cấu hình nên không thể xóa ảnh.');
    err.statusCode = 503;
    throw err;
  }
  configureCloudinary();
  return cloudinary.uploader.destroy(publicId);
}

export { cloudinary };