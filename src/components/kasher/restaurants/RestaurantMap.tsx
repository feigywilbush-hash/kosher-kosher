import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Map as LMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { RESTAURANTS, type Restaurant } from "@/data/restaurants";
import { restaurantPath } from "./paths";
import { restaurantPoint } from "./geo";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Interactive map on a restaurant's page: drag and zoom (buttons, pinch, double-click; the wheel after a click),
 * this restaurant as a big pin, the other restaurants in the country as small dots that open their pages.
 */
export function RestaurantMap({ r, className }: { r: Restaurant; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const here = restaurantPoint(r);

  useEffect(() => {
    if (!box.current || !here) return;
    let map: LMap | undefined;
    let dead = false;
    import("leaflet").then(({ default: L }) => {
      if (dead || !box.current) return;
      map = L.map(box.current, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([here.lat, here.lon], here.approx ? 14 : 16);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        subdomains: "abcd",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);
      map.once("click focus", () => map?.scrollWheelZoom.enable());

      const others = RESTAURANTS.filter((x) => x.id !== r.id && x.country === r.country);
      for (const x of others) {
        const p = restaurantPoint(x);
        if (!p) continue;
        L.marker([p.lat, p.lon], {
          icon: L.divIcon({ className: "", html: `<span class="kk-dot${p.approx ? " kk-approx" : ""}"></span>`, iconSize: [16, 16], iconAnchor: [8, 8] }),
          title: x.name,
          keyboard: true,
        })
          .bindTooltip(`<div dir="rtl"><b>${esc(x.name)}</b><br>${esc(x.type)}${p.approx ? " · מיקום משוער" : ""}<br><span class="kk-tip-link">לעמוד המסעדה ←</span></div>`, { direction: "top", offset: [0, -8] })
          .on("click", () => navigate(restaurantPath(x)))
          .addTo(map);
      }
      L.marker([here.lat, here.lon], {
        icon: L.divIcon({ className: "", html: `<span class="kk-pin-big"><span></span></span>`, iconSize: [40, 52], iconAnchor: [20, 50] }),
        title: r.name,
        zIndexOffset: 1000,
      })
        .bindTooltip(`<div dir="rtl"><b>${esc(r.name)}</b>${here.approx ? "<br>מיקום משוער" : ""}</div>`, { direction: "top", offset: [0, -50], permanent: true, className: "kk-tip-main" })
        .addTo(map);
      setReady(true);
    });
    return () => {
      dead = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.id]);

  if (!here) return null;
  return (
    <div className={className}>
      <div ref={box} role="region" aria-label={`מפה: ${r.name} ומסעדות כשרות נוספות באזור`} dir="ltr" className="kk-map h-full w-full bg-tint" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-muted">טוען מפה…</div>}
    </div>
  );
}
