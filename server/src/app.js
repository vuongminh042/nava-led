import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server as SocketIoServer } from 'socket.io';
import { env } from './config/env.js';
import { verifyAccessToken } from './utils/tokens.js';
import { stripMongoOperators } from './utils/sanitize.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function resourcesFromUrl(url = '') {
  const match = url.match(/^\/api\/([^/?]+)/);
  if (!match) return [];
  const resource = match[1].toLowerCase();
  // Chat đã có event realtime riêng (chat:message...) → không phát data-changed
  if (resource === 'chat') return [];
  const list = [resource];

  // Một số mutation ảnh hưởng nhiều màn hình khác nhau -> báo thêm resource liên quan
  // để mọi trang đang mở tự cập nhật theo thời gian thực.
  if (resource === 'auth' && /^\/api\/auth\/register/i.test(url)) {
    list.push('users'); // khách đăng ký mới -> danh sách khách hàng + thống kê admin
  }
  if (resource === 'reviews') {
    list.push('products'); // đánh giá mới -> số sao trên danh sách/chi tiết sản phẩm
  }
  if (resource === 'orders') {
    list.push('admin'); // đơn mới/đổi trạng thái -> tồn kho + thống kê dashboard
  }
  if (resource === 'coupons') {
    list.push('orders'); // mã giảm giá thay đổi -> tính lại giỏ/đơn đang xem
  }

  return list;
}

export function createApp() {
  const app = express();

  if (!env.isDev) {
    // Render (and most PaaS) sit behind a reverse proxy — needed for correct client IPs and secure cookies.
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"], // inline theme bootstrap in client/index.html
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'], // Cloudinary & seed images
          connectSrc: ["'self'", 'ws:', 'wss:'], // API + socket.io
          objectSrc: ["'none'"],
        },
      },
    })
  );

  app.use(
    cors({
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 1000,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  if (env.isDev) {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Basic Mongo operator sanitization on body
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = stripMongoOperators(req.body);
    }
    next();
  });

  // Static demo assets for seed data (all user/admin uploads go directly to Cloudinary)
  app.use('/seed-images', express.static(path.join(__dirname, '../public/seed-images')));

  // ---------- Realtime (socket.io) ----------
  const server = createServer(app);

  const io = new SocketIoServer(server, {
    cors: {
      origin: env.clientUrl.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  const connectedClients = new Set();

  // Xác thực socket bằng access token (nếu có) để join phòng riêng của người dùng
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const payload = verifyAccessToken(token);
        if (payload?.sub) socket.data.userId = String(payload.sub);
        socket.data.role = payload?.role || 'user';
      }
    } catch {
      // Token không hợp lệ → coi như khách vãng lai
    }
    return next();
  });

  io.on('connection', (socket) => {
    connectedClients.add(socket.id);
    if (socket.data.userId) socket.join(`user:${socket.data.userId}`);

    // Đang gõ (typing) — client gửi kèm id người nhận để server phát lại cho họ
    socket.on('chat:typing', (payload = {}) => {
      const { to, conversationId, name, isTyping } = payload;
      if (!to || !socket.data.userId) return;
      // Không để lộ danh tính admin với khách hàng
      const displayName = socket.data.role === 'admin' ? 'Quản trị viên' : name || '';
      io.to(`user:${to}`).emit('chat:typing', {
        conversationId,
        userId: socket.data.userId,
        name: displayName,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', () => connectedClients.delete(socket.id));
  });

  // Broadcast a generic "data-changed" event after every successful mutation request.
  // The client listens to this event and refreshes matching data without a full page reload.
  app.use((req, res, next) => {
    if (MUTATING_METHODS.has(req.method)) {
      res.on('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const resources = resourcesFromUrl(req.originalUrl);
          if (resources.length) {
            io.emit('data-changed', {
              resource: resources[0],
              resources,
              method: req.method,
              at: Date.now(),
            });
          }
        }
      });
    }
    next();
  });

  app.use('/api', apiRoutes);

  // Make io accessible to controllers (e.g. orders emit order-updated)
  app.set('io', io);

  // Serve the built React client (single-service deployment: API + UI on the same origin)
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    // SPA fallback for client-side routes (skip API, seed images and socket.io)
    app.get(/^(?!\/(?:api|seed-images|socket\.io)(?:\/|$)).*/, (_req, res, next) => {
      res.sendFile(path.join(clientDist, 'index.html'), (err) => {
        if (err) next(err);
      });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, server, io };
}
