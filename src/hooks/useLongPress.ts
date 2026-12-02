import { createGesture } from '@ionic/react';
import { useEffect, useRef } from 'react';
import type { MutableRefObject, RefObject } from 'react';

export const useLongPress = <T extends HTMLElement>(
  ref: RefObject<T | null>,
  onLongPress: () => void,
  delay = 800,
): MutableRefObject<boolean> => {
  const didLongPress = useRef(false);
  const callbackRef = useRef(onLongPress);

  useEffect(() => {
    callbackRef.current = onLongPress;
  }, [onLongPress]);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    let timer: number | undefined;

    const clearTimer = () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timer = undefined;
      }
    };

    const gesture = createGesture({
      el: element,
      threshold: 0,
      gestureName: 'long-press',
      onStart: () => {
        didLongPress.current = false;
        clearTimer();
        timer = window.setTimeout(() => {
          timer = undefined;
          didLongPress.current = true;
          callbackRef.current();
        }, delay);
      },
      onMove: (detail) => {
        if (Math.abs(detail.deltaX) > 10 || Math.abs(detail.deltaY) > 10) {
          clearTimer();
        }
      },
      onEnd: clearTimer,
    });

    gesture.enable();

    return () => {
      clearTimer();
      gesture.destroy();
    };
  }, [ref, delay]);

  return didLongPress;
};
