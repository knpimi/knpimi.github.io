import { useEffect, useRef } from 'react';
import i18next from 'i18next';
import { Map, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useTheme } from '@/components/theme-provider.tsx';

// This module is loaded on demand by Footer (see LazyFooterMap) so MapLibre's
// ~1 MB of JS/CSS stays out of the initial bundle.
setWorkerUrl(workerUrl);

const lightStyle =
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
const darkStyle =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const coords = [50.076039972227136, 19.99445118155016].toReversed() as [
  number,
  number,
];

export default function FooterMap({ className }: { className?: string }) {
  const { actualTheme } = useTheme();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<Map | null>(null);
  const initialThemeRef = useRef(actualTheme);
  const appliedMapThemeRef = useRef(actualTheme);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Check if container has valid size (width > 0 && height > 0)
    const rect = mapContainerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      console.warn(
        'Map container has no dimensions. WebGL context might be lost.'
      );
      return;
    }

    const map = new Map({
      container: mapContainerRef.current,
      style: initialThemeRef.current === 'dark' ? darkStyle : lightStyle,
      center: coords,
      zoom: 12,
    });
    mapInstanceRef.current = map;

    map.addControl(new NavigationControl(), 'top-right');
    const marker = new Marker().setLngLat(coords).addTo(map);

    const markerEl = marker.getElement();
    markerEl.style.cursor = 'pointer';
    markerEl.setAttribute('role', 'button');
    markerEl.setAttribute('tabindex', '0');
    markerEl.setAttribute(
      'aria-label',
      i18next.t(
        'Footer.mapMarkerLabel',
        'Otwórz trasę do Politechniki Krakowskiej w mapach (otwiera się w nowej karcie)'
      )
    );

    const handleMarkerClick = () => {
      const win = window as Window & {
        opera?: string;
        MSStream?: unknown;
      };

      // coords[1] is Lat, coords[0] is Lng because of your .toReversed() array
      const lat = coords[1];
      const lng = coords[0];
      const userAgent =
        navigator.userAgent || navigator.vendor || win.opera || '';

      // 1. iOS Detection -> Apple Maps
      if (/iPad|iPhone|iPod/.test(userAgent) && !win.MSStream) {
        window.open(
          `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=d`,
          '_blank',
          'noopener,noreferrer'
        );
      }
      // 2. Android Detection -> OS App Chooser (Google Maps, Waze, etc.)
      else if (/android/i.test(userAgent)) {
        window.open(
          `geo:${lat},${lng}?q=${lat},${lng}(Politechnika+Krakowska)`,
          '_blank',
          'noopener,noreferrer'
        );
      }
      // 3. Fallback (Desktop/Other) -> Google Maps Web
      else {
        window.open(
          `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
    };

    const handleMarkerKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleMarkerClick();
      }
    };

    markerEl.addEventListener('click', handleMarkerClick);
    markerEl.addEventListener('keydown', handleMarkerKeyDown);

    return () => {
      markerEl.removeEventListener('click', handleMarkerClick);
      markerEl.removeEventListener('keydown', handleMarkerKeyDown);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || appliedMapThemeRef.current === actualTheme) return;

    appliedMapThemeRef.current = actualTheme;
    const newStyle = actualTheme === 'dark' ? darkStyle : lightStyle;
    const updateStyle = () => {
      map.setStyle(newStyle);
    };

    if (map.isStyleLoaded()) {
      updateStyle();
    } else {
      map.once('load', updateStyle);
      return () => {
        map.off('load', updateStyle);
      };
    }
  }, [actualTheme]);

  return <div ref={mapContainerRef} className={className} />;
}
