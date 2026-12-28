// The cities we serve, with a centre point, so a browser location can be turned into a city
// without any outside service.
export const SERVICE_CITIES = [
  { name: "Delhi", lat: 28.6139, lon: 77.209 },
  { name: "Noida", lat: 28.5355, lon: 77.391 },
  { name: "Greater Noida", lat: 28.4744, lon: 77.504 },
  { name: "Ghaziabad", lat: 28.6692, lon: 77.4538 },
  { name: "Gurgaon", lat: 28.4595, lon: 77.0266 },
  { name: "Faridabad", lat: 28.4089, lon: 77.3178 },
] as const;

// Extra points inside each city, so areas far from the centre (or on a border) land in the right city.
const CITY_ANCHORS: Record<string, [number, number][]> = {
  Delhi: [[28.6139, 77.209], [28.5823, 77.05], [28.738, 77.0822], [28.6304, 77.2773], [28.5245, 77.2066], [28.7041, 77.1025], [28.5562, 77.1], [28.6692, 77.2285]],
  Noida: [[28.5355, 77.391], [28.627, 77.3649], [28.5706, 77.3219], [28.5, 77.4], [28.5845, 77.3345]],
  "Greater Noida": [[28.4744, 77.504], [28.43, 77.48], [28.4595, 77.5]],
  Ghaziabad: [[28.6692, 77.4538], [28.646, 77.3715], [28.645, 77.34], [28.7, 77.42], [28.6139, 77.4]],
  Gurgaon: [[28.4595, 77.0266], [28.495, 77.089], [28.421, 77.04], [28.4, 76.99], [28.5, 77.0]],
  Faridabad: [[28.4089, 77.3178], [28.37, 77.32], [28.45, 77.3], [28.39, 77.28]],
};

// Farther than this from every city centre = we don't treat the user as being in one of them.
const MAX_DISTANCE_KM = 35;

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLon = (bLon - aLon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function nearestServiceCity(lat: number, lon: number): string | null {
  let best: { name: string; km: number } | null = null;
  for (const c of SERVICE_CITIES) {
    for (const [aLat, aLon] of CITY_ANCHORS[c.name] ?? [[c.lat, c.lon]]) {
      const km = distanceKm(lat, lon, aLat, aLon);
      if (!best || km < best.km) best = { name: c.name, km };
    }
  }
  return best && best.km <= MAX_DISTANCE_KM ? best.name : null;
}
