import type { Position } from '@capacitor/geolocation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { evaluarGeofence, ZONA_DEFECTO } from './geofence.service';
import type { GeofenceState, GeofenceZone } from './geofence.service';
import type { GeoError } from './geolocation.service';
import { detenerRastreo, mapearError, obtenerPosicion, iniciarRastreo } from './geolocation.service';
import type { AcelerometroMuestra } from './motion.service';
import { detenerAcelerometro, iniciarAcelerometro } from './motion.service';

export interface GeofenceEvento {
  tipo: 'enter' | 'exit';
  en: number;
}

export interface LocationState {
  position: Position | null;
  error: GeoError | null;
  tracking: boolean;
  updates: number;
  zone: GeofenceZone;
  geofence: GeofenceState | null;
  eventoGeofence: GeofenceEvento | null;
  sensorActivo: boolean;
  muestra: AcelerometroMuestra | null;
  shakes: number;
  sensorError: string | null;
  obtenerPosicionActual: () => Promise<void>;
  iniciarRastreoContinuo: () => Promise<void>;
  detenerRastreoContinuo: () => Promise<void>;
  iniciarSensor: () => Promise<void>;
  detenerSensor: () => Promise<void>;
  setZone: (zone: GeofenceZone) => void;
}

/** Vincula los servicios de geolocalización/sensores con el estado de React. */
export const useLocation = (): LocationState => {
  const [position, setPosition] = useState<Position | null>(null);
  const [error, setError] = useState<GeoError | null>(null);
  const [tracking, setTracking] = useState(false);
  const [updates, setUpdates] = useState(0);
  const [zone, setZoneState] = useState<GeofenceZone>(ZONA_DEFECTO);
  const [geofence, setGeofence] = useState<GeofenceState | null>(null);
  const [eventoGeofence, setEventoGeofence] = useState<GeofenceEvento | null>(null);
  const [sensorActivo, setSensorActivo] = useState(false);
  const [muestra, setMuestra] = useState<AcelerometroMuestra | null>(null);
  const [shakes, setShakes] = useState(0);
  const [sensorError, setSensorError] = useState<string | null>(null);

  const watchIdRef = useRef<string | null>(null);
  const positionRef = useRef<Position | null>(null);
  const zoneRef = useRef<GeofenceZone>(ZONA_DEFECTO);
  const dentroRef = useRef<boolean | null>(null);

  /** Actualiza posición, distancia al geofence y detecta transiciones entrar/salir. */
  const aplicarPosicion = useCallback((pos: Position) => {
    positionRef.current = pos;
    setPosition(pos);
    const estado = evaluarGeofence(pos.coords.latitude, pos.coords.longitude, zoneRef.current);
    setGeofence(estado);
    const previo = dentroRef.current;
    dentroRef.current = estado.dentro;
    if (previo !== null && previo !== estado.dentro) {
      setEventoGeofence({ tipo: estado.dentro ? 'enter' : 'exit', en: Date.now() });
    }
  }, []);

  useEffect(() => {
    zoneRef.current = zone;
    const pos = positionRef.current;
    if (!pos) return;
    const estado = evaluarGeofence(pos.coords.latitude, pos.coords.longitude, zone);
    setGeofence(estado);
    const previo = dentroRef.current;
    dentroRef.current = estado.dentro;
    if (previo !== null && previo !== estado.dentro) {
      setEventoGeofence({ tipo: estado.dentro ? 'enter' : 'exit', en: Date.now() });
    }
  }, [zone]);

  const obtenerPosicionActual = useCallback(async () => {
    setError(null);
    try {
      const pos = await obtenerPosicion();
      aplicarPosicion(pos);
    } catch (caught) {
      setError(mapearError(caught));
    }
  }, [aplicarPosicion]);

  const detenerRastreoContinuo = useCallback(async () => {
    const id = watchIdRef.current;
    watchIdRef.current = null;
    setTracking(false);
    if (id) await detenerRastreo(id);
  }, []);

  const iniciarRastreoContinuo = useCallback(async () => {
    if (watchIdRef.current) return;
    setError(null);
    try {
      const id = await iniciarRastreo(
        (pos) => {
          aplicarPosicion(pos);
          setUpdates((count) => count + 1);
        },
        (err) => {
          setError(err);
          if (err.kind === 'permission') {
            watchIdRef.current = null;
            setTracking(false);
          }
        },
      );
      watchIdRef.current = id;
      setTracking(true);
    } catch (caught) {
      setError(mapearError(caught));
      setTracking(false);
    }
  }, [aplicarPosicion]);

  const iniciarSensor = useCallback(async () => {
    setSensorError(null);
    try {
      await iniciarAcelerometro(
        (nuevaMuestra) => setMuestra(nuevaMuestra),
        () => setShakes((count) => count + 1),
      );
      setSensorActivo(true);
    } catch (caught) {
      setSensorError(
        caught instanceof Error
          ? caught.message
          : ((caught as { message?: string }).message ?? 'Error al iniciar el acelerómetro.'),
      );
      setSensorActivo(false);
    }
  }, []);

  const detenerSensor = useCallback(async () => {
    await detenerAcelerometro();
    setSensorActivo(false);
    setMuestra(null);
  }, []);

  const setZone = useCallback((nuevaZona: GeofenceZone) => setZoneState(nuevaZona), []);

  /** Limpia watchPosition() y listeners del sensor al desmontar (evita fugas). */
  useEffect(
    () => () => {
      const id = watchIdRef.current;
      watchIdRef.current = null;
      if (id) void detenerRastreo(id);
      void detenerAcelerometro();
    },
    [],
  );

  return {
    position,
    error,
    tracking,
    updates,
    zone,
    geofence,
    eventoGeofence,
    sensorActivo,
    muestra,
    shakes,
    sensorError,
    obtenerPosicionActual,
    iniciarRastreoContinuo,
    detenerRastreoContinuo,
    iniciarSensor,
    detenerSensor,
    setZone,
  };
};

export default useLocation;
