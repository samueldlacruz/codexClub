export interface GeofenceZone {
  lat: number;
  lng: number;
  radius: number;
}

export interface GeofenceState {
  distancia: number;
  dentro: boolean;
}

/** Radio de la Tierra en metros. */
const EARTH_RADIUS_M = 6371000;

/** Zona por defecto de la guía (Santo Domingo, 500 m). */
export const ZONA_DEFECTO: GeofenceZone = {
  lat: 18.4861,
  lng: -69.9312,
  radius: 500,
};

/**
 * Distancia en metros entre dos coordenadas usando la fórmula de Haversine
 * (considera la curvatura de la Tierra).
 */
export const calcularDistancia = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const toRad = (deg: number): number => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
};

/** Indica si un punto se encuentra dentro del radio de la zona. */
export const verificarGeofence = (userLat: number, userLng: number, zone: GeofenceZone): boolean =>
  calcularDistancia(userLat, userLng, zone.lat, zone.lng) <= zone.radius;

/** Calcula distancia e indica si el usuario está dentro de la zona. */
export const evaluarGeofence = (userLat: number, userLng: number, zone: GeofenceZone): GeofenceState => {
  const distancia = calcularDistancia(userLat, userLng, zone.lat, zone.lng);
  return { distancia, dentro: distancia <= zone.radius };
};
