"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  formatFeet,
  measureYard,
  type LatLng,
} from "@/lib/yard-math";
import { lotMidpoints } from "@/lib/yard-estimator";
import type { YardExclusion } from "@/lib/yard-model";

const ESRI_WORLD_IMAGERY =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export type YardTraceMode = "detect" | "adjust" | "exclude";

type YardMapProps = {
  center: LatLng;
  points: LatLng[];
  exclusions: YardExclusion[];
  activeExclusionPoints: LatLng[];
  mode: YardTraceMode;
  detecting?: boolean;
  onTapMap: (point: LatLng) => void;
  onMovePoint: (index: number, point: LatLng) => void;
  onMoveMidpoint?: (edgeIndex: number, point: LatLng) => void;
  onMoveExclusionPoint: (
    exclusionId: string,
    index: number,
    point: LatLng,
  ) => void;
  onMoveActiveExclusionPoint: (index: number, point: LatLng) => void;
};

function brassIcon(large = false) {
  return L.divIcon({
    className: "yard-pin",
    html: `<span class="yard-pin-dot${large ? " yard-pin-dot-lg" : ""}"></span>`,
    iconSize: large ? [28, 28] : [18, 18],
    iconAnchor: large ? [14, 14] : [9, 9],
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

function midIcon() {
  return L.divIcon({
    className: "yard-pin",
    html: '<span class="yard-pin-dot yard-pin-dot-mid"></span>',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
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
  detecting = false,
  onTapMap,
  onMovePoint,
  onMoveMidpoint,
  onMoveExclusionPoint,
  onMoveActiveExclusionPoint,
}: YardMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onTapMapRef = useRef(onTapMap);
  const onMovePointRef = useRef(onMovePoint);
  const onMoveMidpointRef = useRef(onMoveMidpoint);
  const onMoveExclusionPointRef = useRef(onMoveExclusionPoint);
  const onMoveActiveExclusionPointRef = useRef(onMoveActiveExclusionPoint);
  const detectingRef = useRef(detecting);

  onTapMapRef.current = onTapMap;
  onMovePointRef.current = onMovePoint;
  onMoveMidpointRef.current = onMoveMidpoint;
  onMoveExclusionPointRef.current = onMoveExclusionPoint;
  onMoveActiveExclusionPointRef.current = onMoveActiveExclusionPoint;
  detectingRef.current = detecting;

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
      if (detectingRef.current) {
        return;
      }
      onTapMapRef.current({ lat: event.latlng.lat, lng: event.latlng.lng });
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
        icon: brassIcon(true),
        keyboard: true,
        title: `Lot corner ${index + 1}`,
      });
      marker.on("dragend", () => {
        const next = marker.getLatLng();
        onMovePointRef.current(index, { lat: next.lat, lng: next.lng });
      });
      marker.addTo(layer);
    });

    if (points.length >= 3 && onMoveMidpointRef.current) {
      lotMidpoints(points).forEach((point, index) => {
        const marker = L.marker([point.lat, point.lng], {
          draggable: true,
          icon: midIcon(),
          keyboard: true,
          title: `Lot edge ${index + 1}`,
        });
        marker.on("dragend", () => {
          const next = marker.getLatLng();
          onMoveMidpointRef.current?.(index, { lat: next.lat, lng: next.lng });
        });
        marker.addTo(layer);
      });
    }

    drawPolygon(layer, points, {
      color: "#c48a3a",
      fillColor: "#636b58",
      fillOpacity: 0.22,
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
        color: zone.kind === "house" ? "#c48a3a" : "#9e472a",
        fillColor: zone.kind === "house" ? "#5a4630" : "#9e472a",
        fillOpacity: zone.kind === "house" ? 0.55 : 0.38,
        dashArray: zone.kind === "house" ? undefined : "6 4",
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
      className="yard-map h-80 w-full overflow-hidden rounded-2xl border border-line"
    />
  );
}
