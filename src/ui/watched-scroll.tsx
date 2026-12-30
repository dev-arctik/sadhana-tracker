// src/ui/watched-scroll.tsx
// The scrolling part of every page and tab. It tells the parts inside it when they have really been on the screen, for example a new comment, and keeps what is being written in view.
import { useIsFocused } from 'expo-router';
import { createContext, use, useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, type ScrollViewProps, type ViewInstance } from 'react-native';

type Watch = { area: { current: ScrollViewInstance | null }; onMove: (listener: (isResized: boolean) => unknown) => () => void };

const Watched = createContext<Watch | null>(null);

// So much of something has to be visible to count as seen. A long text does not fit on the screen as a whole.
const ENOUGH = 40;

export function WatchedScroll(props: Omit<ScrollViewProps, 'onScroll' | 'onLayout' | 'onContentSizeChange'>) {
  const area = useRef<ScrollViewInstance>(null);
  const [listeners] = useState(() => new Set<(isResized: boolean) => unknown>());
  const [watch] = useState<Watch>(() => ({
    area,
    onMove(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  }));
  const tell = (isResized: boolean) => listeners.forEach((listener) => listener(isResized));
  const onResize = () => tell(true);

  return (
    <Watched value={watch}>
      <ScrollView ref={area} keyboardShouldPersistTaps="handled" scrollEventThrottle={100} onScroll={() => tell(false)} onLayout={onResize} onContentSizeChange={onResize} {...props} />
    </Watched>
  );
}

// Calls onSeen as soon as the part with this ref is on the open screen. Null when nobody waits for it.
export function useSeen(onSeen: (() => void) | null) {
  const item = useRef<ViewInstance>(null);
  const watch = use(Watched);
  const isFocused = useIsFocused();
  const wanted = isFocused ? onSeen : null;

  const look = useCallback(() => {
    if (!wanted || !watch) return;
    watch.area.current?.measureInWindow((_x, top, _width, height) => {
      item.current?.measureInWindow((_left, start, _wide, size) => {
        const visible = Math.min(start + size, top + height) - Math.max(start, top);
        if (size > 0 && visible >= Math.min(size, ENOUGH)) wanted();
      });
    });
  }, [wanted, watch]);

  useEffect(() => {
    look();
    return watch?.onMove(look);
  }, [look, watch]);

  return { ref: item, onLayout: look };
}

// Scrolls just far enough that this whole part is on the screen, also when the keyboard opens or the words need another line. Without it the keyboard covers the button below a field.
export function useKeepInView(active: boolean) {
  const item = useRef<ViewInstance>(null);
  const watch = use(Watched);

  useEffect(() => {
    if (!active || !watch) return;
    const reveal = () => {
      const area = watch.area.current;
      if (!area) return;
      area.measureInWindow((_x, top, _width, height) => {
        area.getInnerViewRef()?.measureInWindow((_left, start) => {
          item.current?.measureInWindow((_edge, itemTop, _wide, size) => {
            const hidden = itemTop + size - (top + height);
            // Something higher than the screen stays where the phone has put it, with the line that is being written.
            if (hidden > 0 && size <= height) area.scrollTo({ y: top - start + hidden });
          });
        });
      });
    };
    let timer: ReturnType<typeof setTimeout>;
    // The phone scrolls to the field by itself first, which would take this back.
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(reveal, 100);
    };
    soon();
    const stop = watch.onMove((isResized) => isResized && soon());
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [active, watch]);

  return item;
}
