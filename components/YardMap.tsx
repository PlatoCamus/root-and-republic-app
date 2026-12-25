"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  formatFeet,
  measureYard,
  type LatLng,
} from "@/lib/yard-math";

const ESRI_WORLD_IMAGERY =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

type YardMapProps = {
  center: LatLng;
  points: LatLng[];
  onAddPoint: (point: LatLng) => void;
  onMovePoint: (index: number, point: LatLng) => void;
};

function brassIcon() {
  return L.divIcon({
    className: "yard-pin",
    html: '<span class="yard-pin-dot"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export function YardMap({
  center,
  points,
  onAddPoint,
  onMovePoint,
}: YardMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onAddPointRef = useRef(onAddPoint);
  const onMovePointRef = useRef(onMovePoint);

  onAddPointRef.current = onAddPoint;
  onMovePointRef.current = onMovePoint;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([center.lat, center.lng], 19);

    L.tileLayer(ESRI_WORLD_IMAGERY, {
      maxZoom: 20,
      attribution:
        "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      onAddPointRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
    });

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // Map is created once; center updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }
    map.setView([center.lat, center.lng], Math.max(map.getZoom(), 18));
  }, [center.lat, center.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) {
      return;
    }

    layer.clearLayers();

    points.forEach((point, index) => {
      const marker = L.marker([point.lat, point.lng], {
        draggable: true,
        icon: brassIcon(),
        keyboard: true,
        title: `Corner ${index + 1}`,
      });
      marker.on("dragend", () => {
        const next = marker.getLatLng();
        onMovePointRef.current(index, { lat: next.lat, lng: next.lng });
      });
      marker.addTo(layer);
    });

    if (points.length >= 2) {
      const latLngs = points.map((point) => [point.lat, point.lng] as [number, number]);
      if (points.length >= 3) {
        L.polygon(latLngs, {
          color: "#c48a3a",
          weight: 2,
          fillColor: "#636b58",
          fillOpacity: 0.28,
        }).addTo(layer);
      } else {
        L.polyline(latLngs, { color: "#c48a3a", weight: 2 }).addTo(layer);
      }

      const measurements = measureYard(points);
      measurements.edgesFeet.forEach((length, index) => {
        const start = points[index];
        const end = points[(index + 1) % points.length];
        if (!end || (points.length < 3 && index === points.length - 1)) {
          return;
        }
        const mid: [number, number] = [
          (start.lat + end.lat) / 2,
          (start.lng + end.lng) / 2,
        ];
        L.marker(mid, {
          interactive: false,
          icon: L.divIcon({
            className: "yard-edge-label",
            html: `<span>${formatFeet(length)}</span>`,
            iconSize: [72, 20],
            iconAnchor: [36, 10],
          }),
        }).addTo(layer);
      });
    }
  }, [points]);

  return (
    <div
      ref={containerRef}
      className="yard-map h-80 w-full overflow-hidden rounded-2xl border border-line"
    />
  );
}
