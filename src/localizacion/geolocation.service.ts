import { Geolocation } from '@capacitor/geolocation';
import type { Position } from '@capacitor/geolocation';

export type GeoErrorKind = 'permission' | 'timeout' | 'unavailable' | 'unsupported';

export interface GeoError {
  kind: GeoErrorKind;
  message: string;
}

const MENSAJES: Record<GeoErrorKind, string> = {
  permission:
    'Sin tu ubicación no podemos avisarte cuando llegues al club. Activa el permiso de ubicación en la configuración del dispositivo.',
  timeout:
    'No llegamos a ubicarte a tiempo. Verifica que el GPS esté activado y, si estás en interiores, sal a la calle.',
  unavailable: 'Señal GPS no disponible (posible falta de cobertura en interiores). Intenta de nuevo en unos segundos.',
  unsupported: 'La geolocalización no está disponible en este navegador o contexto.',
};

const crearError = (kind: GeoErrorKind): GeoError => ({ kind, message: MENSAJES[kind] });

const esGeoError = (error: unknown): error is GeoError =>
  typeof error === 'object' && error !== null && 'kind' in error && 'message' in error;

/** Traduce errores del navegador/PLUGIN (códigos W3C 1/2/3) a mensajes amigables. */
export const mapearError = (error: unknown): GeoError => {
  if (esGeoError(error)) return error;
  const err = error as { code?: number; message?: string };
  if (err?.code === 1) return crearError('permission');
  if (err?.code === 3) return crearError('timeout');
  if (err?.code === 2) return crearError('unavailable');
  const message = (err?.message ?? '').toLowerCase();
  if (message.includes('permission')) return crearError('permission');
  if (message.includes('timeout')) return crearError('timeout');
  if (message.includes('unimplemented') || message.includes('not available')) return crearError('unsupported');
  return crearError('unavailable');
};

/**
 * Solicita el permiso de ubicación. En web `requestPermissions` no está implementado,
 * así que se delega en el diálogo nativo del navegador al obtener la posición.
 */
export const solicitarPermisos = async (): Promise<void> => {
  let estado: string | null;
  try {
    estado = (await Geolocation.checkPermissions()).location;
  } catch {
    estado = null;
  }
  if (estado === 'granted') return;
  if (estado === 'denied') throw crearError('permission');
  try {
    const solicitud = await Geolocation.requestPermissions();
    if (solicitud.location === 'denied') throw crearError('permission');
  } catch (error) {
    if (esGeoError(error)) throw error;
  }
};

/** Obtiene la posición actual con alta precisión; si no hay señal, reintenta por red. */
export const obtenerPosicion = async (): Promise<Position> => {
  await solicitarPermisos();
  try {
    return await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
  } catch (error) {
    const mapped = mapearError(error);
    if (mapped.kind !== 'unavailable') throw mapped;
    try {
      return await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000 });
    } catch (fallbackError) {
      throw mapearError(fallbackError);
    }
  }
};

/** Inicia el rastreo continuo con watchPosition(); devuelve el id para clearWatch(). */
export const iniciarRastreo = (
  onPosition: (position: Position) => void,
  onError: (error: GeoError) => void,
): Promise<string> =>
  Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }, (position, error) => {
    if (error || !position) {
      onError(mapearError(error));
      return;
    }
    onPosition(position);
  });

/** Detiene el rastreo continuo (evita fugas de memoria y consumo de batería). */
export const detenerRastreo = (id: string): Promise<void> => Geolocation.clearWatch({ id });
