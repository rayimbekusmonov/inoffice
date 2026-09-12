/**
 * Haversine formulasi orqali ikkita GPS koordinata orasidagi masofani
 * metrlarda hisoblaydi. TTdagi 4.2-bo'lim formulasiga mos.
 *
 * d = 2r * arcsin( sqrt( sin^2(Δφ/2) + cos(φ1)*cos(φ2)*sin^2(Δλ/2) ) )
 */
const EARTH_RADIUS_METERS = 6371000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const deltaPhi = toRadians(lat2 - lat1);
  const deltaLambda = toRadians(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;

  const c = 2 * Math.asin(Math.sqrt(a));

  return EARTH_RADIUS_METERS * c;
}
