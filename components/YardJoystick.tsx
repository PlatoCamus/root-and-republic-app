"use client";

import {
  PointerEvent as ReactPointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  clampJoystickDeflection,
  JOYSTICK_NUB_PX,
  JOYSTICK_PAD_PX,
  joystickMaxTravelPx,
} from "@/lib/farm-sim-joystick";

type YardJoystickProps = {
  onDeflect: (dx: number, dy: number) => void;
  onRelease: () => void;
};

export function YardJoystick({ onDeflect, onRelease }: YardJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const springRef = useRef(0);
  const nubRef = useRef({ x: 0, y: 0 });
  const [nub, setNub] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const travel = joystickMaxTravelPx();

  useEffect(() => {
    return () => {
      if (springRef.current) {
        window.cancelAnimationFrame(springRef.current);
      }
    };
  }, []);

  function applyNub(next: { x: number; y: number }) {
    nubRef.current = next;
    setNub(next);
  }

  function deflectFromClient(clientX: number, clientY: number) {
    const pad = padRef.current;
    if (!pad) {
      return;
    }
    const rect = pad.getBoundingClientRect();
    const clamped = clampJoystickDeflection(
      clientX - (rect.left + rect.width / 2),
      clientY - (rect.top + rect.height / 2),
      travel,
    );
    applyNub({ x: clamped.dx, y: clamped.dy });
    onDeflect(clamped.dx, clamped.dy);
  }

  function springToCenter() {
    if (springRef.current) {
      window.cancelAnimationFrame(springRef.current);
    }
    const step = () => {
      const current = nubRef.current;
      const next = { x: current.x * 0.62, y: current.y * 0.62 };
      if (Math.hypot(next.x, next.y) < 0.4) {
        applyNub({ x: 0, y: 0 });
        springRef.current = 0;
        return;
      }
      applyNub(next);
      springRef.current = window.requestAnimationFrame(step);
    };
    springRef.current = window.requestAnimationFrame(step);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setActive(true);
    if (springRef.current) {
      window.cancelAnimationFrame(springRef.current);
      springRef.current = 0;
    }
    deflectFromClient(event.clientX, event.clientY);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) {
      return;
    }
    event.preventDefault();
    deflectFromClient(event.clientX, event.clientY);
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingRef.current) {
      return;
    }
    draggingRef.current = false;
    setActive(false);
    onDeflect(0, 0);
    onRelease();
    springToCenter();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div
      ref={padRef}
      className={`yard-joystick${active ? " is-active" : ""}`}
      style={{ width: JOYSTICK_PAD_PX, height: JOYSTICK_PAD_PX }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      role="application"
      aria-label="Move selected item"
      data-testid="yard-joystick"
    >
      <span className="yard-joystick-tick yard-joystick-tick-n" />
      <span className="yard-joystick-tick yard-joystick-tick-e" />
      <span className="yard-joystick-tick yard-joystick-tick-s" />
      <span className="yard-joystick-tick yard-joystick-tick-w" />
      <span
        className="yard-joystick-nub"
        style={{
          width: JOYSTICK_NUB_PX,
          height: JOYSTICK_NUB_PX,
          transform: `translate(${nub.x}px, ${nub.y}px)`,
        }}
      />
    </div>
  );
}
