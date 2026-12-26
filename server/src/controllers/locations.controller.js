import { getProvinces, getWards } from '../utils/vnLocations.js';

// GET /api/locations/provinces
export async function listProvinces(_req, res) {
  const items = await getProvinces();
  res.json({ items });
}

// GET /api/locations/provinces/:code/wards
export async function listWards(req, res) {
  const items = await getWards(req.params.code);
  res.json({ items });
}
