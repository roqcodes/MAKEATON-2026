"use client";

import * as React from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import { YARD_COORDINATES } from "@/lib/geo/village-coordinates";
import { configureMapLibreWorker } from "@/lib/maplibre/worker";
import { cn } from "@/lib/utils";

export type MapMarker = {
  id: string;
  lng: number;
  lat: number;
  label: string;
  /** 0–1 scales marker emphasis */
  emphasis?: number;
  selected?: boolean;
};

type MapPanelProps = {
  markers: MapMarker[];
  selectedId?: string | null;
  onMarkerSelect?: (id: string) => void;
  className?: string;
  initialCenter?: { lng: number; lat: number };
  initialZoom?: number;
};

const LIGHT_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap",
    },
  },
  layers: [
    {
      id: "osm",
      type: "raster",
      source: "osm",
      paint: { "raster-saturation": -1, "raster-brightness-min": 0.05, "raster-contrast": 0.15 },
    },
  ],
};

export function MapPanel({
  markers,
  selectedId,
  onMarkerSelect,
  className,
  initialCenter = YARD_COORDINATES,
  initialZoom = 10.5,
}: MapPanelProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const markerRefs = React.useRef<Map<string, maplibregl.Marker>>(new Map());

  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    configureMapLibreWorker();

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: LIGHT_STYLE,
      center: [initialCenter.lng, initialCenter.lat],
      zoom: initialZoom,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    new maplibregl.Marker({ color: "#14503b" })
      .setLngLat([YARD_COORDINATES.lng, YARD_COORDINATES.lat])
      .setPopup(new maplibregl.Popup({ offset: 12 }).setText("Yard"))
      .addTo(map);

    mapRef.current = map;

    const resize = () => map.resize();
    map.on("load", resize);
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => resize())
        : null;
    if (containerRef.current && ro) ro.observe(containerRef.current);
    window.addEventListener("resize", resize);

    const markersAtUnmount = markerRefs.current;
    return () => {
      window.removeEventListener("resize", resize);
      ro?.disconnect();
      map.off("load", resize);
      markersAtUnmount.forEach((m) => m.remove());
      markersAtUnmount.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [initialCenter.lng, initialCenter.lat, initialZoom]);

  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const existing = markerRefs.current;
    const nextIds = new Set(markers.map((m) => m.id));

    existing.forEach((marker, id) => {
      if (!nextIds.has(id)) {
        marker.remove();
        existing.delete(id);
      }
    });

    for (const m of markers) {
      const emphasis = m.emphasis ?? 0.5;
      const isSelected = m.id === selectedId || m.selected;
      const size = 12 + emphasis * 14;

      let marker = existing.get(m.id);
      if (!marker) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "map-village-marker";
        el.setAttribute("aria-label", m.label);
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onMarkerSelect?.(m.id);
        });
        marker = new maplibregl.Marker({ element: el }).setLngLat([m.lng, m.lat]).addTo(map);
        existing.set(m.id, marker);
      }

      const el = marker.getElement();
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = "9999px";
      el.style.border = isSelected ? "3px solid #4ade80" : "2px solid #ffffff";
      el.style.background = isSelected ? "#0d6b42" : "rgba(13, 107, 66, 0.88)";
      el.style.boxShadow = "0 8px 20px rgba(13, 107, 66, 0.35)";
      el.style.cursor = "pointer";
      marker.setLngLat([m.lng, m.lat]);
    }
  }, [markers, onMarkerSelect, selectedId]);

  React.useEffect(() => {
    if (!selectedId || !mapRef.current) return;
    const target = markers.find((m) => m.id === selectedId);
    if (!target) return;
    mapRef.current.flyTo({
      center: [target.lng, target.lat],
      zoom: 11.5,
      duration: 800,
      essential: true,
    });
  }, [selectedId, markers]);

  return (
    <div className={cn("relative h-full min-h-[280px] w-full overflow-hidden rounded-none", className)}>
      <div ref={containerRef} className="absolute inset-0" />
    </div>
  );
}