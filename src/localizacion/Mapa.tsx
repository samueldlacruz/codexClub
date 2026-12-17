import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';

import type { GeofenceZone } from './geofence.service';

L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
});

const VISTA_DEFECTO: L.LatLngExpression = [18.4861, -69.9312];

interface MapaProps {
  lat: number | null;
  lng: number | null;
  zone: GeofenceZone;
}

/** Mapa interactivo Leaflet + OpenStreetMap con marcador del usuario y círculo del geofence. */
const Mapa: React.FC<MapaProps> = ({ lat, lng, zone }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    const map = L.map(container).setView(VISTA_DEFECTO, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;
    // El contenedor necesita un tamaño real tras montar la página de Ionic.
    const timer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const coords: L.LatLngExpression = [zone.lat, zone.lng];
    if (circleRef.current) {
      circleRef.current.setLatLng(coords).setRadius(zone.radius);
      return;
    }
    circleRef.current = L.circle(coords, {
      radius: zone.radius,
      color: '#1a365d',
      weight: 2,
      fillOpacity: 0.08,
    }).addTo(map);
  }, [zone]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || lat == null || lng == null) return;
    const coords: L.LatLngExpression = [lat, lng];
    if (markerRef.current) {
      markerRef.current.setLatLng(coords);
      return;
    }
    markerRef.current = L.marker(coords).addTo(map).bindPopup('<b>Mi ubicación actual</b>').openPopup();
    map.setView(coords, 15);
  }, [lat, lng]);

  return <div ref={containerRef} className="mapa-contenedor" aria-label="Mapa de ubicación" />;
};

export default Mapa;
