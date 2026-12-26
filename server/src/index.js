import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { configureCloudinary, isCloudinaryConfigured } from './config/cloudinary.js';
import { createApp } from './app.js';
import { mailerStatus } from './utils/mailer.js';

async function bootstrap() {
  await connectDB();
  configureCloudinary();

  if (isCloudinaryConfigured()) {
    console.log('[Cloudinary] Configured and ready.');
  } else {
    console.log('[Cloudinary] Not configured yet — add credentials in server/.env to enable uploads.');
  }

  console.log(`[Mailer] ${mailerStatus()}`);

  const { server } = createApp();
  server.listen(env.port, () => {
    console.log(`[Server] Nava LED API running at http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Server] Failed to start:', err);
  process.exit(1);
});
