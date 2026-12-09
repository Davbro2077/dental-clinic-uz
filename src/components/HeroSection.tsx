"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  MapPin,
  Microscope,
  Sparkles,
  Crown,
  ShieldPlus,
} from "lucide-react";
import type { SiteContentMap } from "@/lib/types";
import { AnimatedUzsPrice, TactileTiltCard } from "./TactilePrimitives";

interface HeroSectionProps {
  content: SiteContentMap;
  onQuickSelectCategory?: (category: string) => void;
}

type ZoneId = "hygiene" | "microscope" | "veneers" | "implant";

interface ClinicalZone {
  id: ZoneId;
  label: string;
  category: string;
  icon: typeof Sparkles;
  image: string;
  imageAlt: string;
  summary: string;
  priceFrom: number;
  timeMin: number;
  teethHint: string;
}

const CLINICAL_ZONES: ClinicalZone[] = [
  {
    id: "hygiene",
    label: "AirFlow и белизна",
    category: "Профгигиена и эстетика",
    icon: Sparkles,
    image: "/images/clinic-suite.jpg",
    imageAlt: "Светлый стоматологический кабинет ORIS ATELIER",
    summary:
      "Швейцарский протокол AirFlow на тёплой воде с эритритолом и щадящее осветление эмали Beyond Polus.",
    priceFrom: 350000,
    timeMin: 45,
    teethHint: "Вся дуга · фронтальная зона улыбки",
  },
  {
    id: "microscope",
    label: "Микроскоп ×25",
    category: "Терапия под микроскопом",
    icon: Microscope,
    image: "/images/microscope-care.jpg",
    imageAlt: "Дентальный микроскоп Carl Zeiss над керамическим лотком",
    summary:
      "Лечение скрытого кариеса и перелечивание сложных каналов под оптикой Carl Zeiss с сохранением живых тканей зуба.",
    priceFrom: 480000,
    timeMin: 50,
    teethHint: "Моляры и каналы · зубы 16, 26, 36, 46",
  },
  {
    id: "veneers",
    label: "Виниры IPS e.max",
    category: "Виниры и ортопедия",
    icon: Crown,
    image: "/images/smile-atelier.jpg",
    imageAlt: "Керамические виниры на фарфоровой подставке и 3D-модель челюсти",
    summary:
      "Ультратонкая прессованная керамика с природным микрорельефом и цифровой примеркой улыбки до препарирования.",
    priceFrom: 2600000,
    timeMin: 60,
    teethHint: "Эстетическая зона · зубы 13–23",
  },
  {
    id: "implant",
    label: "Имплантация 3D",
    category: "Имплантация и хирургия",
    icon: ShieldPlus,
    image: "/images/clinic-suite.jpg",
    imageAlt: "Хирургический и имплантологический кабинет клиники",
    summary:
      "Установка систем Osstem TS III и Straumann по цифровому хирургическому шаблону без разрезов и отёка.",
    priceFrom: 3900000,
    timeMin: 50,
    teethHint: "Жевательный сектор · опора прикуса",
  },
];

interface ArchTooth {
  code: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  zone: ZoneId;
}

// Интерактивная верхняя и нижняя зубная дуга (16 ключевых зубов по FDI)
const ARCH_TEETH: ArchTooth[] = [
  // Верхняя дуга (слева направо: 16..11, 21..26)
  { code: "16", name: "Верхний правый моляр", x: 38, y: 76, w: 18, h: 20, angle: -28, zone: "microscope" },
  { code: "15", name: "Верхний премоляр", x: 56, y: 54, w: 16, h: 18, angle: -20, zone: "implant" },
  { code: "13", name: "Верхний правый клык", x: 78, y: 36, w: 15, h: 18, angle: -12, zone: "veneers" },
  { code: "12", name: "Боковой резец", x: 101, y: 25, w: 15, h: 18, angle: -6, zone: "hygiene" },
  { code: "11", name: "Центральный резец", x: 125, y: 20, w: 17, h: 19, angle: -2, zone: "veneers" },
  { code: "21", name: "Центральный резец", x: 148, y: 20, w: 17, h: 19, angle: 2, zone: "veneers" },
  { code: "22", name: "Боковой резец", x: 172, y: 25, w: 15, h: 18, angle: 6, zone: "hygiene" },
  { code: "23", name: "Верхний левый клык", x: 195, y: 36, w: 15, h: 18, angle: 12, zone: "veneers" },
  { code: "25", name: "Верхний премоляр", x: 217, y: 54, w: 16, h: 18, angle: 20, zone: "implant" },
  { code: "26", name: "Верхний левый моляр", x: 235, y: 76, w: 18, h: 20, angle: 28, zone: "microscope" },

  // Нижняя дуга (слева направо: 46, 44, 41, 31, 34, 36)
  { code: "46", name: "Нижний правый моляр", x: 52, y: 124, w: 18, h: 20, angle: 24, zone: "microscope" },
  { code: "44", name: "Нижний премоляр", x: 78, y: 144, w: 16, h: 17, angle: 14, zone: "implant" },
  { code: "41", name: "Нижний резец", x: 118, y: 156, w: 15, h: 17, angle: 3, zone: "hygiene" },
  { code: "31", name: "Нижний резец", x: 157, y: 156, w: 15, h: 17, angle: -3, zone: "hygiene" },
  { code: "34", name: "Нижний премоляр", x: 197, y: 144, w: 16, h: 17, angle: -14, zone: "implant" },
  { code: "36", name: "Нижний левый моляр", x: 223, y: 124, w: 18, h: 20, angle: -24, zone: "microscope" },
];

export function HeroSection({
  content,
  onQuickSelectCategory,
}: HeroSectionProps) {
  const [activeZoneId, setActiveZoneId] = useState<ZoneId>("veneers");
  const [selectedTooth, setSelectedTooth] = useState<ArchTooth | null>(
    ARCH_TEETH[4]
  );

  const activeZone =
    CLINICAL_ZONES.find((z) => z.id === activeZoneId) ?? CLINICAL_ZONES[0];

  const handleSelectTooth = (tooth: ArchTooth) => {
    setSelectedTooth(tooth);
    setActiveZoneId(tooth.zone);
  };

  const handleSelectZone = (zoneId: ZoneId) => {
    setActiveZoneId(zoneId);
    const matchingTooth = ARCH_TEETH.find((t) => t.zone === zoneId) ?? null;
    setSelectedTooth(matchingTooth);
  };

  return (
    <section className="relative overflow-hidden border-b border-[#102420]/10 bg-[#EDF2F0] py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Левая колонка: типографика, тактильные клавиши и плашки показателей */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="tactile-well inline-flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl px-4 py-2 text-xs font-medium text-[#2A4741]"
            >
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0D8A72]" />
                {content.address}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#0D8A72]" />
                {content.work_hours}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 26,
                delay: 0.04,
              }}
              className="mt-6 font-display text-3xl font-bold leading-[1.12] tracking-tight text-[#102420] sm:text-4xl lg:text-[46px]"
            >
              {content.hero_title}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 280,
                damping: 26,
                delay: 0.09,
              }}
              className="mt-5 max-w-2xl text-base leading-relaxed text-[#3F5953] sm:text-lg"
            >
              {content.hero_subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                type: "spring",
                stiffness: 300,
                damping: 26,
                delay: 0.14,
              }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <motion.a
                href="#booking"
                whileHover={{ y: -2 }}
                whileTap={{ y: 3, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 520, damping: 26 }}
                className="tactile-key-emerald inline-flex items-center rounded-2xl px-6 py-3.5 text-sm font-semibold text-white"
              >
                Записаться на приём
              </motion.a>

              <motion.a
                href="#calculator"
                whileHover={{ y: -2 }}
                whileTap={{ y: 2.5, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 520, damping: 26 }}
                className="tactile-key-light inline-flex items-center rounded-2xl px-6 py-3.5 text-sm font-semibold text-[#102420]"
              >
                Рассчитать лечение в сумах
              </motion.a>
            </motion.div>

            {/* Тактильный лоток с тремя фарфоровыми плитками метрик */}
            <div className="tactile-well mt-10 grid grid-cols-1 gap-2.5 rounded-3xl p-2.5 sm:grid-cols-3">
              <motion.div
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className="tactile-card rounded-2xl p-4"
              >
                <div className="font-display text-xl font-bold text-[#102420] tabular-nums sm:text-2xl">
                  {content.stat_patients_value}
                </div>
                <div className="mt-1 text-xs leading-snug text-[#4B645E]">
                  {content.stat_patients_label}
                </div>
              </motion.div>

              <motion.div
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className="tactile-card rounded-2xl p-4"
              >
                <div className="font-display text-xl font-bold text-[#102420] tabular-nums sm:text-2xl">
                  {content.stat_warranty_value}
                </div>
                <div className="mt-1 text-xs leading-snug text-[#4B645E]">
                  {content.stat_warranty_label}
                </div>
              </motion.div>

              <motion.div
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className="tactile-card rounded-2xl p-4"
              >
                <div className="font-display text-xl font-bold text-[#0D8A72] tabular-nums sm:text-2xl">
                  {content.stat_microscope_value}
                </div>
                <div className="mt-1 text-xs leading-snug text-[#4B645E]">
                  {content.stat_microscope_label}
                </div>
              </motion.div>
            </div>
          </div>

          {/* Правая колонка: Интерактивная тактильная консоль зубной дуги */}
          <div className="lg:col-span-5">
            <TactileTiltCard
              maxTilt={3.5}
              glowColor="rgba(110, 231, 200, 0.14)"
              className="tactile-spruce-console overflow-hidden rounded-3xl text-[#F2F8F6]"
            >
              {/* Верхний экран с живым фото кабинета и интерактивной SVG-дугой */}
              <div className="relative border-b border-white/10 p-5">
                <div className="grid items-center gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-white/15">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeZone.image + activeZone.id}
                          initial={{ opacity: 0.3, scale: 1.05 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0.3 }}
                          transition={{ duration: 0.28 }}
                          className="relative h-full w-full"
                        >
                          <Image
                            src={activeZone.image}
                            alt={activeZone.imageAlt}
                            fill
                            priority
                            sizes="(max-width: 1024px) 100vw, 240px"
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D1A]/80 via-transparent to-transparent" />
                        </motion.div>
                      </AnimatePresence>
                      <div className="absolute bottom-2 left-2.5 right-2.5 text-[11px] font-semibold text-white">
                        {selectedTooth
                          ? `Зуб #${selectedTooth.code} · ${selectedTooth.name}`
                          : activeZone.teethHint}
                      </div>
                    </div>
                  </div>

                  {/* Интерактивная SVG-одонтограмма зубной дуги */}
                  <div className="tactile-spruce-well rounded-2xl p-3 sm:col-span-7">
                    <div className="mb-1 flex items-center justify-between px-1 text-[11px] text-[#9DB8B1]">
                      <span>Интерактивная зубная дуга</span>
                      <span className="font-mono text-[#6EE7C8]">
                        Нажмите на зуб
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 290 185"
                      className="mx-auto h-36 w-full select-none"
                      role="group"
                      aria-label="Схема зубной дуги для подбора процедуры"
                    >
                      {/* Контур дуги */}
                      <path
                        d="M 42 84 C 58 18, 232 18, 248 84"
                        fill="none"
                        stroke="rgba(157, 184, 177, 0.2)"
                        strokeWidth="2"
                        strokeDasharray="3 4"
                      />
                      <path
                        d="M 56 122 C 78 172, 212 172, 234 122"
                        fill="none"
                        stroke="rgba(157, 184, 177, 0.2)"
                        strokeWidth="2"
                        strokeDasharray="3 4"
                      />

                      {ARCH_TEETH.map((tooth) => {
                        const isZoneMatch = tooth.zone === activeZone.id;
                        const isExact = selectedTooth?.code === tooth.code;

                        return (
                          <motion.g
                            key={tooth.code}
                            onClick={() => handleSelectTooth(tooth)}
                            whileHover={{ scale: 1.16 }}
                            whileTap={{ scale: 0.92 }}
                            transition={{
                              type: "spring",
                              stiffness: 480,
                              damping: 22,
                            }}
                            style={{
                              transformOrigin: `${tooth.x + tooth.w / 2}px ${tooth.y + tooth.h / 2}px`,
                              cursor: "pointer",
                            }}
                          >
                            <title>{`Зуб #${tooth.code} — ${tooth.name}`}</title>
                            <rect
                              x={tooth.x}
                              y={tooth.y}
                              width={tooth.w}
                              height={tooth.h}
                              rx={6}
                              transform={`rotate(${tooth.angle} ${tooth.x + tooth.w / 2} ${tooth.y + tooth.h / 2})`}
                              fill={
                                isExact
                                  ? "#6EE7C8"
                                  : isZoneMatch
                                    ? "#129D82"
                                    : "#1B3F38"
                              }
                              stroke={
                                isExact
                                  ? "#FFFFFF"
                                  : isZoneMatch
                                    ? "#6EE7C8"
                                    : "rgba(190,232,220,0.28)"
                              }
                              strokeWidth={isExact ? 2 : 1.2}
                            />
                            <text
                              x={tooth.x + tooth.w / 2}
                              y={tooth.y + tooth.h / 2 + 3}
                              textAnchor="middle"
                              fontSize="7.5"
                              fontWeight="700"
                              fill={isExact ? "#0B1D1A" : "#E6F4F0"}
                              className="pointer-events-none font-mono"
                            >
                              {tooth.code}
                            </text>
                          </motion.g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              </div>

              {/* Нижняя панель тактильных клавиш зон и расчёта ориентира */}
              <div className="p-5 sm:p-6">
                <div className="grid grid-cols-2 gap-2.5">
                  {CLINICAL_ZONES.map((zone) => {
                    const Icon = zone.icon;
                    const isActive = zone.id === activeZone.id;
                    return (
                      <motion.button
                        key={zone.id}
                        type="button"
                        whileHover={{ y: -1.5 }}
                        whileTap={{ y: 2.5, scale: 0.98 }}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 26,
                        }}
                        onClick={() => handleSelectZone(zone.id)}
                        className={`relative rounded-2xl p-3 text-left transition-colors ${
                          isActive
                            ? "tactile-key-emerald text-white"
                            : "tactile-key-spruce text-[#CBE0DA] hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            className={`h-4 w-4 ${
                              isActive ? "text-white" : "text-[#6EE7C8]"
                            }`}
                          />
                          <span className="font-mono text-[10px] opacity-80 tabular-nums">
                            ~{zone.timeMin}м
                          </span>
                        </div>
                        <div className="mt-2 text-xs font-semibold leading-snug">
                          {zone.label}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeZone.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="tactile-spruce-well mt-4 rounded-2xl p-4"
                  >
                    <div className="flex items-center justify-between text-xs text-[#9DB8B1]">
                      <span>{activeZone.category}</span>
                      <span className="font-mono text-[#6EE7C8] tabular-nums">
                        визит ~ {activeZone.timeMin} мин
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#E3F1ED] sm:text-sm">
                      {activeZone.summary}
                    </p>

                    <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-3.5">
                      <div>
                        <div className="text-[11px] text-[#9DB8B1]">
                          Ориентир процедуры от
                        </div>
                        <AnimatedUzsPrice
                          value={activeZone.priceFrom}
                          className="font-display text-lg font-bold text-white sm:text-xl"
                        />
                      </div>

                      <motion.a
                        href="#services"
                        whileHover={{ y: -1.5 }}
                        whileTap={{ y: 2, scale: 0.97 }}
                        onClick={() =>
                          onQuickSelectCategory?.(activeZone.category)
                        }
                        className="tactile-key-light rounded-xl px-3.5 py-2 text-xs font-semibold text-[#102420]"
                      >
                        Смотреть прайс
                      </motion.a>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </TactileTiltCard>
          </div>
        </div>
      </div>
    </section>
  );
}
