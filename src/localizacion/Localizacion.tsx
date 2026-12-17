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
import { useEffect, useRef, useState } from 'react';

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
    void presentToast({
      message: entro ? 'Has entrado a la zona segura' : 'Has salido de la zona segura',
      duration: 3000,
      position: 'bottom',
      color: entro ? 'success' : 'warning',
    });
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
      message: 'Zona de geofence actualizada.',
      duration: 2000,
      position: 'bottom',
      color: 'primary',
    });
  };

  const handleUsarMiPosicion = () => {
    if (!position) {
      void presentToast({
        message: 'Primero obtén tu posición actual para centrar la zona en ti.',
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
          <IonTitle>Mi Ubicación</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="page-content">
        <NetworkIndicator />

        <div className="screen">
          <section className="loc-hero">
            <p className="eyebrow">LOCALIZACIÓN Y SENSORES</p>
            <h1>GPS en tiempo real</h1>
            <p className="muted">
              Obtiene tu posición con <strong>@capacitor/geolocation</strong>, rastreo continuo con{' '}
              <strong>watchPosition()</strong>, mapa Leaflet, geofence con <strong>Haversine</strong> y acelerómetro con{' '}
              <strong>@capacitor/motion</strong>.
            </p>
          </section>

          {error && (
            <IonCard className="loc-error">
              <IonCardContent>
                <span className="loc-error__icon">
                  <IonIcon icon={alertCircleOutline} />
                </span>
                <div>
                  <h3>No se pudo obtener la ubicación</h3>
                  <p>{error.message}</p>
                </div>
              </IonCardContent>
            </IonCard>
          )}

          <div className="section-heading">
            <h2>Posición actual</h2>
            <span className="hint">{tracking ? `Rastreando · ${updates} actualizaciones` : 'Sin rastreo'}</span>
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
                {position ? `Actualizado a las ${formatHora(position.timestamp)}` : 'Aún no hay lecturas de GPS'}
              </p>
              <div className="loc-actions">
                <IonButton
                  expand="block"
                  className="btn-primary"
                  onClick={() => void handleObtener()}
                  disabled={cargando}
                >
                  <IonIcon slot="start" icon={locateOutline} />
                  {cargando ? 'Obteniendo…' : 'Obtener posición'}
                </IonButton>
                <IonButton
                  expand="block"
                  className={tracking ? 'btn-stop' : 'btn-outline'}
                  onClick={() => void handleRastreo()}
                >
                  <IonIcon slot="start" icon={tracking ? pauseOutline : playOutline} />
                  {tracking ? 'Detener rastreo' : 'Iniciar rastreo'}
                </IonButton>
              </div>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Mapa interactivo</h2>
            <span className="hint">Leaflet · OpenStreetMap</span>
          </div>
          <Mapa lat={position?.coords.latitude ?? null} lng={position?.coords.longitude ?? null} zone={zone} />

          <div className="section-heading">
            <h2>Geofence (Haversine)</h2>
            <span className={`chip ${dentro ? 'chip--green' : 'chip--warning'}`}>
              {geofence
                ? `${dentro ? 'Dentro' : 'Fuera'} de la zona · ${Math.round(geofence.distancia)} m`
                : 'Sin posición'}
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
                  Aplicar zona
                </IonButton>
                <IonButton expand="block" className="btn-outline" onClick={handleUsarMiPosicion}>
                  <IonIcon slot="start" icon={navigateOutline} />
                  Usar mi posición
                </IonButton>
              </div>
              <p className="loc-zone__hint">
                Centro: {zone.lat.toFixed(4)}, {zone.lng.toFixed(4)} · Radio: {zone.radius} m. El círculo azul del mapa
                marca el perímetro y el rastreo avisa al entrar o salir.
              </p>
            </IonCardContent>
          </IonCard>

          <div className="section-heading">
            <h2>Acelerómetro</h2>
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
                  : 'Sin sacudidas detectadas. Agita el dispositivo para probar.'}
              </p>
              <IonButton
                expand="block"
                className={sensorActivo ? 'btn-stop' : 'btn-primary'}
                onClick={() => void handleSensor()}
              >
                <IonIcon slot="start" icon={sensorActivo ? pauseOutline : fitnessOutline} />
                {sensorActivo ? 'Detener acelerómetro' : 'Iniciar acelerómetro'}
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
