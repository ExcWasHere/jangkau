import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap } from "leaflet";

import { useT } from "~/i18n";

/**
 * Peta lokasi untuk halaman detail (posko dan berita).
 *
 * Read-only: tidak ada penanda yang bisa digeser, karena koordinatnya berasal
 * dari PostGIS dan bukan pilihan pengguna. Leaflet dimuat dinamis di dalam efek
 * karena pustaka ini menyentuh `window` saat diimpor, sedangkan halaman dirender
 * di server juga.
 *
 * Leaflet mengukur container saat peta dibuat; di dalam kartu yang baru
 * dipasang tingginya masih 0 dan peta tidak pernah muncul. Karena itu peta
 * menunggu satu frame, lalu `ResizeObserver` memberi tahu Leaflet setiap kali
 * ukurannya berubah.
 *
 * `leaflet` sengaja diimpor dinamis: pustaka itu membaca `window` saat dievaluasi,
 * sedangkan modul ini ikut dirender di server (React Router SSR). Impor statis
 * akan menggagalkan render server, jadi ini pengecualian yang disyaratkan
 * batas platform — sama seperti `offline/location-picker.tsx`.
 */
export function LocationMap({
  lat,
  lng,
  label,
  zoom = 14,
  className = "",
}: {
  lat: number;
  lng: number;
  label: string;
  zoom?: number;
  className?: string;
}) {
  const { t } = useT();
  const containerRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let map: LeafletMap | null = null;
    let cancelled = false;
    let disconnect: (() => void) | null = null;

    void (async () => {
      try {
        const L = await import("leaflet");
        await import("leaflet/dist/leaflet.css");
        if (cancelled || !containerRef.current) return;

        const container = containerRef.current;

        // Satu frame menunggu layout selesai: Leaflet mengukur container saat
        // `L.map()` dipanggil, dan container setinggi 0 menghasilkan peta kosong.
        const frame = Promise.withResolvers<void>();
        requestAnimationFrame(() => frame.resolve());
        await frame.promise;
        if (cancelled) return;

        map = L.map(container, {
          center: [lat, lng],
          zoom,
          // Peta ini pelengkap: menggulir halaman tidak boleh terhenti karena
          // kursor kebetulan melewati peta.
          scrollWheelZoom: false,
          attributionControl: true,
        });

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap",
        }).addTo(map);

        L.circleMarker([lat, lng], {
          radius: 8,
          color: "#e50914",
          weight: 3,
          fillColor: "#e50914",
          fillOpacity: 0.35,
        })
          .addTo(map)
          .bindPopup(label);

        const observer = new ResizeObserver(() => map?.invalidateSize());
        observer.observe(container);
        disconnect = () => observer.disconnect();

        setReady(true);
      } catch {
        // Tile server bisa tidak terjangkau; halaman tetap harus terbaca, jadi
        // alamat teks yang menjadi isi utamanya, bukan peta.
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      disconnect?.();
      map?.remove();
    };
  }, [lat, lng, zoom, label]);

  if (failed) {
    return (
      <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong px-4 py-6 text-[13px] text-muted">
        {t("detail.mapUnavailable")}
      </p>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-[var(--radius-lg)] border border-line ${className}`}>
      <div ref={containerRef} className="h-full w-full" aria-label={label} role="img" />
      {!ready && (
        <div
          aria-hidden
          className="absolute inset-0 animate-pulse bg-surface-2 motion-reduce:animate-none"
        />
      )}
    </div>
  );
}
