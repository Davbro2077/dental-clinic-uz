"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { formatUzs } from "@/lib/format";

interface AnimatedUzsPriceProps {
  value: number;
  className?: string;
  "data-testid"?: string;
}

/**
 * Плавный механический счётчик суммы в узбекских сумах на пружинной физике motion.
 */
export function AnimatedUzsPrice({
  value,
  className = "",
  "data-testid": testId,
}: AnimatedUzsPriceProps) {
  const prefersReduced = useReducedMotion();
  const motionVal = useMotionValue(value);
  const springVal = useSpring(motionVal, {
    stiffness: 380,
    damping: 32,
    mass: 0.6,
    restDelta: 1,
  });
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (prefersReduced) {
      setDisplayValue(value);
      motionVal.set(value);
      return;
    }
    motionVal.set(value);
  }, [value, prefersReduced, motionVal]);

  useEffect(() => {
    const unsubscribe = springVal.on("change", (latest) => {
      setDisplayValue(Math.round(latest));
    });
    return unsubscribe;
  }, [springVal]);

  return (
    <motion.span
      data-testid={testId}
      aria-label={formatUzs(value)}
      className={`tabular-nums ${className}`}
    >
      {formatUzs(displayValue)}
    </motion.span>
  );
}

interface TactileTiltCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glowColor?: string;
}

/**
 * Тактильная 3D-поверхность с пружинным наклоном к курсору и мягким керамическим бликом.
 */
export function TactileTiltCard({
  children,
  className = "",
  maxTilt = 4,
  glowColor = "rgba(110, 231, 200, 0.16)",
}: TactileTiltCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);
  const glowOpacity = useMotionValue(0);

  const rotateX = useSpring(rotateXRaw, { stiffness: 280, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 280, damping: 24 });
  const smoothGlowOpacity = useSpring(glowOpacity, {
    stiffness: 260,
    damping: 28,
  });

  const spotlight = useMotionTemplate`radial-gradient(360px circle at ${glowX}% ${glowY}%, ${glowColor}, transparent 72%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    rotateXRaw.set((0.5 - py) * maxTilt * 2);
    rotateYRaw.set((px - 0.5) * maxTilt * 2);
    glowX.set(px * 100);
    glowY.set(py * 100);
    glowOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    glowOpacity.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        prefersReduced
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 1100,
              transformStyle: "preserve-3d",
            }
      }
      className={`relative ${className}`}
    >
      <motion.div
        aria-hidden="true"
        style={{
          background: spotlight,
          opacity: smoothGlowOpacity,
        }}
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
      />
      {children}
    </motion.div>
  );
}

interface TactileSwitchIndicatorProps {
  checked: boolean;
  dark?: boolean;
}

/**
 * Физический пружинный тумблер выбора процедуры.
 */
export function TactileSwitchIndicator({
  checked,
  dark = false,
}: TactileSwitchIndicatorProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
        checked
          ? "bg-[#0D8A72] shadow-[inset_0_1px_3px_rgba(0,0,0,0.28)]"
          : dark
            ? "bg-[#0B1D1A] border border-white/12 shadow-[inset_0_2px_4px_rgba(0,0,0,0.45)]"
            : "bg-[#D5E0DC] shadow-[inset_0_2px_4px_rgba(16,36,32,0.16)]"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 560, damping: 32 }}
        className={`h-5 w-5 rounded-full shadow-sm ${
          checked
            ? "ml-auto bg-white shadow-[0_1px_3px_rgba(0,0,0,0.3)]"
            : "mr-auto bg-[#F9FBFA] shadow-[0_1px_2px_rgba(16,36,32,0.25)]"
        }`}
      />
    </span>
  );
}
