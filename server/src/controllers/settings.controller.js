import { Setting } from '../models/Setting.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

export async function getPublicSettings(_req, res) {
  let setting = await Setting.findOne({ key: 'global' }).lean();
  if (!setting) {
    setting = await Setting.create({ key: 'global' });
  }
  res.json({
    settings: setting,
    cloudinaryReady: isCloudinaryConfigured(),
  });
}

export async function updateSettings(req, res) {
  const data = req.validated;
  let setting = await Setting.findOne({ key: 'global' });
  if (!setting) {
    setting = new Setting({ key: 'global' });
  }
  Object.assign(setting, data);
  await setting.save();
  res.json({ settings: setting });
}
