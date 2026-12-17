import { Motion, type AccelListener } from '@capacitor/motion';

/** Umbral de sacudida en m/s² (magnitud del vector de aceleración). */
export const UMBRAL_SHAKE = 25;

export interface AcelerometroMuestra {
  x: number;
  y: number;
  z: number;
  magnitud: number;
}

export interface SensorError {
  message: string;
}

interface EventoMotion {
  acceleration?: { x: number | null; y: number | null; z: number | null } | null;
  accelerationIncludingGravity?: { x: number | null; y: number | null; z: number | null } | null;
}

/**
 * En iOS 13+ el navegador exige permiso explícito desde un gesto del usuario.
 * Devuelve true si no está denegado ('granted' o 'prompt' → el navegador gestiona el diálogo).
 */
export const solicitarPermisoSensor = async (): Promise<boolean> => {
  const evento =
    typeof DeviceMotionEvent !== 'undefined'
      ? (DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> })
      : undefined;
  if (typeof evento?.requestPermission !== 'function') return true;
  const estado = await evento.requestPermission();
  return estado !== 'denied';
};

/** Inicia la lectura del acelerómetro y notifica cada muestra y cada sacudida. */
export const iniciarAcelerometro = async (
  onMuestra: (muestra: AcelerometroMuestra) => void,
  onShake: (magnitud: number) => void,
): Promise<void> => {
  const permitido = await solicitarPermisoSensor();
  if (!permitido)
    throw {
      message: 'Permiso de sensores denegado. Activa el movimiento en la configuración del navegador.',
    } satisfies SensorError;

  await Motion.addListener('accel', ((evento: EventoMotion) => {
    const acc = evento.acceleration ?? evento.accelerationIncludingGravity;
    if (acc?.x == null || acc.y == null || acc.z == null) return;
    const magnitud = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
    const muestra: AcelerometroMuestra = { x: acc.x, y: acc.y, z: acc.z, magnitud };
    onMuestra(muestra);
    if (magnitud > UMBRAL_SHAKE) onShake(magnitud);
  }) as AccelListener);
};

/** Detiene el acelerómetro y libera los listeners. */
export const detenerAcelerometro = (): Promise<void> => Motion.removeAllListeners();
