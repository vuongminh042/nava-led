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
import { stripMongoOperators } from './utils/sanitize.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function resourceFromUrl(url = '') {
  const match = url.match(/^\/api\/([^/?]+)/);
  if (!match) return null;
  return match[1].toLowerCase();
}

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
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
  io.on('connection', (socket) => {
    connectedClients.add(socket.id);
    socket.on('disconnect', () => connectedClients.delete(socket.id));
  });

  // Broadcast a generic "data-changed" event after every successful mutation request.
  // The client listens to this event and refreshes matching data without a full page reload.
  app.use((req, res, next) => {
    if (MUTATING_METHODS.has(req.method)) {
      res.on('finish', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const resource = resourceFromUrl(req.originalUrl);
          if (resource) {
            io.emit('data-changed', { resource, method: req.method, at: Date.now() });
          }
        }
      });
    }
    next();
  });

  app.use('/api', apiRoutes);

  // Make io accessible to controllers (e.g. orders emit order-updated)
  app.set('io', io);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, server, io };
}
