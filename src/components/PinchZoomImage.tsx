import { createGesture, IonIcon } from '@ionic/react';
import { closeOutline, expandOutline } from 'ionicons/icons';
import { useEffect, useRef, useState } from 'react';

import './PinchZoomImage.css';

const MIN_SCALE = 1;
const MAX_SCALE = 5;

interface PinchZoomImageProps {
  src: string;
  alt: string;
  hint?: string;
  className?: string;
}

const PinchZoomImage: React.FC<PinchZoomImageProps> = ({ src, alt, hint = 'Pellizca para ampliar', className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(1);
  const pinchRef = useRef<{ startDistance: number; startScale: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const gesture = createGesture({
      el: element,
      gestureName: 'pinch-zoom',
      threshold: 0,
      direction: undefined,
      onStart: () => {
        pinchRef.current = null;
      },
      onMove: (detail) => {
        const touchEvent = detail.event as TouchEvent;
        const touches = touchEvent.touches;
        if (!touches || touches.length < 2) {
          return;
        }

        const distance = Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);

        if (!pinchRef.current) {
          pinchRef.current = {
            startDistance: distance,
            startScale: scaleRef.current,
          };
          return;
        }

        const nextScale = Math.min(
          MAX_SCALE,
          Math.max(MIN_SCALE, pinchRef.current.startScale * (distance / pinchRef.current.startDistance)),
        );

        scaleRef.current = nextScale;
        setScale(nextScale);
      },
      onEnd: () => {
        pinchRef.current = null;
        setZoomed(scaleRef.current > 1.01);
      },
    });

    gesture.enable();

    return () => {
      gesture.destroy();
    };
  }, []);

  const resetZoom = () => {
    scaleRef.current = 1;
    setScale(1);
    setZoomed(false);
  };

  return (
    <div ref={containerRef} className={`pinch-zoom${zoomed ? ' is-zoomed' : ''}${className ? ` ${className}` : ''}`}>
      <img src={src} alt={alt} draggable={false} style={{ transform: `scale(${scale})` }} />
      {!zoomed && (
        <span className="pinch-zoom__hint">
          <IonIcon icon={expandOutline} />
          {hint}
        </span>
      )}
      {zoomed && (
        <button type="button" className="pinch-zoom__reset" onClick={resetZoom} aria-label="Restablecer zoom">
          <IonIcon icon={closeOutline} />
        </button>
      )}
    </div>
  );
};

export default PinchZoomImage;
