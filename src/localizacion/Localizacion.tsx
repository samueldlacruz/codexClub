import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonMenuButton,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import {
  alertCircleOutline,
  fitnessOutline,
  locateOutline,
  navigateOutline,
  pauseOutline,
  playOutline,
  refreshOutline,
} from 'ionicons/icons';
import { useCallback, useEffect, useRef, useState } from 'react';

import BottomNav from '../components/BottomNav';
import NetworkIndicator from '../components/detector_red/NetworkIndicator';

import Mapa from './Mapa';
import { ZONA_DEFECTO } from './geofence.service';
import { useLocation } from './useLocation';
import './Localizacion.css';

const fmtCoord = (value: number): string => value.toFixed(6);

const formatHora = (timestamp: number): string =>
  new Date(timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

interface ZoneForm {
  lat: string;
  lng: string;
  radius: string;
}

const formInicial: ZoneForm = {
  lat: String(ZONA_DEFECTO.lat),
  lng: String(ZONA_DEFECTO.lng),
  radius: String(ZONA_DEFECTO.radius),
};

const Localizacion: React.FC = () => {
  const [presentToast] = useIonToast();
  const [cargando, setCargando] = useState(false);
  const [zoneForm, setZoneForm] = useState<ZoneForm>(formInicial);
  const ultimoEventoRef = useRef(0);

  const {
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
  } = useLocation();

  useEffect(() => {
    if (!eventoGeofence || eventoGeofence.en === ultimoEventoRef.current) return;
    ultimoEventoRef.current = eventoGeofence.en;
    const entro = eventoGeofence.tipo === 'enter';
    console.log('[DEBUG toast geofence]', eventoGeofence.tipo, eventoGeofence.en);
    void presentToast({
      message: entro ? '¡Has llegado al club!' : 'Has salido del club',
      duration: 3000,
      position: 'bottom',
      color: entro ? 'success' : 'warning',
    })
      .then(() => console.log('[DEBUG present exit/enter OK]'))
      .catch((e) => console.log('[DEBUG present error]', String(e)));
  }, [eventoGeofence, presentToast]);

  const handleObtener = async () => {
    setCargando(true);
    await obtenerPosicionActual();
    setCargando(false);
  };

  const handleRastreo = async () => {
    if (tracking) {
      await detenerRastreoContinuo();
    } else {
      await iniciarRastreoContinuo();
    }
  };

  const handleSensor = async () => {
    if (sensorActivo) {
      await detenerSensor();
    } else {
      await iniciarSensor();
    }
  };

  const handleAplicarZona = () => {
    const lat = Number(zoneForm.lat);
    const lng = Number(zoneForm.lng);
    const radius = Number(zoneForm.radius);
    const valido =
      Number.isFinite(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180 &&
      Number.isFinite(radius) &&
      radius > 0;
    if (!valido) {
      void presentToast({
        message: 'Revisa la latitud (-90 a 90), longitud (-180 a 180) y el radio (> 0).',
        duration: 3000,
        position: 'bottom',
        color: 'danger',
      });
      return;
    }
    setZone({ lat, lng, radius });
    void presentToast({
      message: 'Zona del club actualizada.',
      duration: 2000,
      position: 'bottom',
      color: 'primary',
    });
  };

  const handleUsarMiPosicion = () => {
    if (!position) {
      void presentToast({
        message: 'Primero ubícate para centrar la zona del club en ti.',
        duration: 2500,
        position: 'bottom',
        color: 'warning',
      });
      return;
    }
    const { latitude, longitude } = position.coords;
    const radius = Number(zoneForm.radius) > 0 ? Number(zoneForm.radius) : zone.radius;
    setZoneForm({ lat: latitude.toFixed(6), lng: longitude.toFixed(6), radius: String(radius) });
    setZone({ lat: latitude, lng: longitude, radius });
  };

  const dentro = geofence?.dentro;

  return (
    <IonPage>
      <IonHeader className="app-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton aria-label="Abrir menú" />
          </IonButtons>
          <IonTitle>Tu llegada</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <NetworkIndicator />

        <div className="screen">
          <section className="loc-hero">
            <p className="eyebrow">LLEGADA AL CLUB</p>
            <h1>¿Ya llegaste a las pistas?</h1>
            <p className="muted">
              Tu GPS, el mapa y el sensor del dispositivo para saber cuándo llegas a <strong>Padel Social SD</strong>:
              verás tu posición, el perímetro del club (geofence con <strong>Haversine</strong>) y el acelerómetro del
              móvil.
            </p>
          </section>

          {error && (
            <IonCard className="loc-error">
              <IonCardContent>
                <span className="loc-error__icon">
                  <IonIcon icon={alertCircleOutline} />
                </span>
                <div>
                  <h3>No pudimos saber dónde estás</h3>
                  <p>{error.message}</p>
                </div>
              </IonCardContent>
            </IonCard>
          )}

          <div className="section-heading">
            <h2>Tu posición</h2>
            <span className="hint">{tracking ? `Siguiéndote · ${updates} lecturas` : 'Sin seguimiento'}</span>
          </div>

          <IonCard>
            <IonCardContent className="loc-coords">
              <div className="loc-coords__grid">
                <div className="loc-coords__item">
                  <span>Latitud</span>
                  <strong>{position ? fmtCoord(position.coords.latitude) : '—'}</strong>
                </div>
                <div className="loc-coords__item">
                  <span>Longitud</span>
                  <strong>{position ? fmtCoord(position.coords.longitude) : '—'}</strong>
                </div>
                <div className="loc-coords__item">
                  <span>Precisión</span>
                  <strong>{position ? `${position.coords.accuracy.toFixed(1)} m` : '—'}</strong>
                </div>
                <div className="loc-coords__item">
                  <span>Velocidad</span>
                  <strong>
                    {position?.coords.speed != null ? `${(position.coords.speed * 3.6).toFixed(1)} km/h` : '—'}
                  </strong>
                </div>
              </div>
              <p className="loc-coords__timestamp">
                {position ? `Actualizado a las ${formatHora(position.timestamp)}` : 'Todavía no sabemos dónde estás'}
              </p>
              <div className="loc-actions">
                <IonButton
                  expand="block"
                  className="btn-primary"
                  onClick={() => void handleObtener()}
                  disabled={cargando}
                >
                  <IonIcon slot="start" icon={locateOutline} />
                  {cargando ? 'Ubicando…' : 'Ubicarme ahora'}
                </IonButton>
                <IonButton
                  expand="block"
                  className={tracking ? 'btn-stop' : 'btn-outline'}
                  onClick={() => void handleRastreo()}
                >
                  <IonIcon slot="start" icon={tracking ? pauseOutline : playOutline} />
                  {tracking ? 'Detener seguimiento' : 'Iniciar seguimiento'}
                </IonButton>
              </div>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Mapa de tu llegada</h2>
            <span className="hint">Leaflet · OpenStreetMap</span>
          </div>
          <Mapa lat={position?.coords.latitude ?? null} lng={position?.coords.longitude ?? null} zone={zone} />

          <div className="section-heading">
            <h2>Zona del club (Haversine)</h2>
            <span className={`chip ${dentro ? 'chip--green' : 'chip--warning'}`}>
              {geofence
                ? dentro
                  ? `En el club · ${Math.round(geofence.distancia)} m del centro`
                  : `A ${Math.round(geofence.distancia)} m del club`
                : 'Ubícate para comparar'}
            </span>
          </div>

          <IonCard>
            <IonCardContent className="loc-zone">
              <div className="loc-zone__grid">
                <IonInput
                  label="Latitud"
                  labelPlacement="stacked"
                  fill="outline"
                  type="number"
                  value={zoneForm.lat}
                  onIonInput={(event) => setZoneForm((form) => ({ ...form, lat: event.detail.value ?? '' }))}
                />
                <IonInput
                  label="Longitud"
                  labelPlacement="stacked"
                  fill="outline"
                  type="number"
                  value={zoneForm.lng}
                  onIonInput={(event) => setZoneForm((form) => ({ ...form, lng: event.detail.value ?? '' }))}
                />
                <IonInput
                  label="Radio (m)"
                  labelPlacement="stacked"
                  fill="outline"
                  type="number"
                  value={zoneForm.radius}
                  onIonInput={(event) => setZoneForm((form) => ({ ...form, radius: event.detail.value ?? '' }))}
                />
              </div>
              <div className="loc-actions">
                <IonButton expand="block" className="btn-primary" onClick={handleAplicarZona}>
                  <IonIcon slot="start" icon={refreshOutline} />
                  Guardar zona
                </IonButton>
                <IonButton expand="block" className="btn-outline" onClick={handleUsarMiPosicion}>
                  <IonIcon slot="start" icon={navigateOutline} />
                  Centrar en mí
                </IonButton>
              </div>
              <p className="loc-zone__hint">
                Punto de encuentro: {zone.lat.toFixed(4)}, {zone.lng.toFixed(4)} · Radio: {zone.radius} m. El círculo
                del mapa marca el perímetro del club y te avisamos cuando entres o salgas.
              </p>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Sensor de movimiento</h2>
            <span className={`chip ${sensorActivo ? 'chip--green' : 'chip--navy'}`}>
              {sensorActivo ? 'Activo' : 'Detenido'}
            </span>
          </div>

          <IonCard>
            <IonCardContent className="loc-sensor">
              {sensorError && <p className="loc-sensor__error">{sensorError}</p>}
              <div className="loc-coords__grid">
                <div className="loc-coords__item">
                  <span>Eje X</span>
                  <strong>{muestra ? `${muestra.x.toFixed(2)} m/s²` : '—'}</strong>
                </div>
                <div className="loc-coords__item">
                  <span>Eje Y</span>
                  <strong>{muestra ? `${muestra.y.toFixed(2)} m/s²` : '—'}</strong>
                </div>
                <div className="loc-coords__item">
                  <span>Eje Z</span>
                  <strong>{muestra ? `${muestra.z.toFixed(2)} m/s²` : '—'}</strong>
                </div>
                <div className="loc-coords__item">
                  <span>Magnitud</span>
                  <strong>{muestra ? `${muestra.magnitud.toFixed(2)} m/s²` : '—'}</strong>
                </div>
              </div>
              <p className="loc-coords__timestamp">
                {shakes > 0
                  ? `Sacudidas detectadas: ${shakes} (umbral 25 m/s²)`
                  : 'Sin sacudidas. Agita el dispositivo para probar el sensor.'}
              </p>
              <IonButton
                expand="block"
                className={sensorActivo ? 'btn-stop' : 'btn-primary'}
                onClick={() => void handleSensor()}
              >
                <IonIcon slot="start" icon={sensorActivo ? pauseOutline : fitnessOutline} />
                {sensorActivo ? 'Desactivar sensor' : 'Activar sensor'}
              </IonButton>
            </IonCardContent>
          </IonCard>
        </div>
      </IonContent>

      <BottomNav />
    </IonPage>
  );
};

export default Localizacion;
