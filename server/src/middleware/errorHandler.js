export function notFoundHandler(req, res, _next) {
  res.status(404).json({ message: `Không tìm thấy đường dẫn API: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.';
  let details = undefined;
  let code = undefined;

  const cloudinaryStatus = Number(err.http_code);
  if (err.isCloudinaryError || Number.isInteger(cloudinaryStatus)) {
    code = 'CLOUDINARY_ERROR';
    if (cloudinaryStatus === 401 || cloudinaryStatus === 403) {
      statusCode = 502;
      message = `Cloudinary từ chối tải ảnh (HTTP ${cloudinaryStatus}). Hãy kiểm tra CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET và quyền truy cập tài khoản.`;
    } else if (cloudinaryStatus === 400) {
      statusCode = 400;
      message = 'Cloudinary không nhận ảnh này. Hãy kiểm tra định dạng và nội dung file.';
    } else if (cloudinaryStatus === 429) {
      statusCode = 503;
      message = 'Cloudinary đang giới hạn yêu cầu. Vui lòng đợi một lát rồi thử lại.';
    } else {
      statusCode = 503;
      message = 'Không thể kết nối dịch vụ Cloudinary lúc này. Vui lòng thử lại sau.';
    }
  } else if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Dữ liệu không hợp lệ.';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'dữ liệu';
    message = `Giá trị của "${field}" đã tồn tại.`;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Mã định danh (ID) không hợp lệ.';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Ảnh vượt quá dung lượng tối đa (5MB).' : err.message;
  }

  if (statusCode >= 500) {
    if (code === 'CLOUDINARY_ERROR') {
      console.error('[Cloudinary] Request failed:', {
        httpCode: Number.isInteger(cloudinaryStatus) ? cloudinaryStatus : undefined,
        message: err.message,
        name: err.name,
      });
    } else {
      console.error('[ERROR]', err);
    }
  }

  res.status(statusCode).json({
    message,
    ...(code ? { code } : {}),
    ...(details ? { details } : {}),
  });
}
