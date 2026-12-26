"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  formatFeet,
  measureYard,
  type LatLng,
} from "@/lib/yard-math";
import type { YardExclusion } from "@/lib/yard-model";

const ESRI_WORLD_IMAGERY =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export type YardTraceMode = "outer" | "exclude";

type YardMapProps = {
  center: LatLng;
  points: LatLng[];
  exclusions: YardExclusion[];
  activeExclusionPoints: LatLng[];
  mode: YardTraceMode;
  onAddPoint: (point: LatLng) => void;
  onMovePoint: (index: number, point: LatLng) => void;
  onMoveExclusionPoint: (
    exclusionId: string,
    index: number,
    point: LatLng,
  ) => void;
  onMoveActiveExclusionPoint: (index: number, point: LatLng) => void;
};

function brassIcon() {
  return L.divIcon({
    className: "yard-pin",
    html: '<span class="yard-pin-dot"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function rustIcon() {
  return L.divIcon({
    className: "yard-pin",
    html: '<span class="yard-pin-dot yard-pin-dot-rust"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function addEdgeLabels(
  layer: L.LayerGroup,
  points: LatLng[],
  className: string,
) {
  if (points.length < 2) {
    return;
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
        className,
        html: `<span>${formatFeet(length)}</span>`,
        iconSize: [72, 20],
        iconAnchor: [36, 10],
      }),
    }).addTo(layer);
  });
}

function drawPolygon(
  layer: L.LayerGroup,
  points: LatLng[],
  options: {
    color: string;
    fillColor: string;
    fillOpacity: number;
    dashArray?: string;
  },
) {
  if (points.length < 2) {
    return;
  }
  const latLngs = points.map(
    (point) => [point.lat, point.lng] as [number, number],
  );
  if (points.length >= 3) {
    L.polygon(latLngs, {
      color: options.color,
      weight: 2,
      fillColor: options.fillColor,
      fillOpacity: options.fillOpacity,
      dashArray: options.dashArray,
    }).addTo(layer);
  } else {
    L.polyline(latLngs, {
      color: options.color,
      weight: 2,
      dashArray: options.dashArray,
    }).addTo(layer);
  }
}

export function YardMap({
  center,
  points,
  exclusions,
  activeExclusionPoints,
  mode,
  onAddPoint,
  onMovePoint,
  onMoveExclusionPoint,
  onMoveActiveExclusionPoint,
}: YardMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onAddPointRef = useRef(onAddPoint);
  const onMovePointRef = useRef(onMovePoint);
  const onMoveExclusionPointRef = useRef(onMoveExclusionPoint);
  const onMoveActiveExclusionPointRef = useRef(onMoveActiveExclusionPoint);

  onAddPointRef.current = onAddPoint;
  onMovePointRef.current = onMovePoint;
  onMoveExclusionPointRef.current = onMoveExclusionPoint;
  onMoveActiveExclusionPointRef.current = onMoveActiveExclusionPoint;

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

    drawPolygon(layer, points, {
      color: "#c48a3a",
      fillColor: "#636b58",
      fillOpacity: 0.28,
    });
    addEdgeLabels(layer, points, "yard-edge-label");

    exclusions.forEach((zone) => {
      zone.points.forEach((point, index) => {
        const marker = L.marker([point.lat, point.lng], {
          draggable: true,
          icon: rustIcon(),
          keyboard: true,
          title: `${zone.label} corner ${index + 1}`,
        });
        marker.on("dragend", () => {
          const next = marker.getLatLng();
          onMoveExclusionPointRef.current(zone.id, index, {
            lat: next.lat,
            lng: next.lng,
          });
        });
        marker.addTo(layer);
      });
      drawPolygon(layer, zone.points, {
        color: "#9e472a",
        fillColor: "#9e472a",
        fillOpacity: 0.38,
        dashArray: "6 4",
      });
    });

    activeExclusionPoints.forEach((point, index) => {
      const marker = L.marker([point.lat, point.lng], {
        draggable: true,
        icon: rustIcon(),
        keyboard: true,
        title: `Exclusion corner ${index + 1}`,
      });
      marker.on("dragend", () => {
        const next = marker.getLatLng();
        onMoveActiveExclusionPointRef.current(index, {
          lat: next.lat,
          lng: next.lng,
        });
      });
      marker.addTo(layer);
    });
    drawPolygon(layer, activeExclusionPoints, {
      color: "#9e472a",
      fillColor: "#9e472a",
      fillOpacity: 0.32,
      dashArray: "6 4",
    });
  }, [points, exclusions, activeExclusionPoints, mode]);

  return (
    <div
      ref={containerRef}
      className="yard-map h-72 w-full overflow-hidden rounded-2xl border border-line"
    />
  );
}
