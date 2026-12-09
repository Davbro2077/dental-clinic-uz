"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calculator, Clock, Microscope, Sparkles, Shield } from "lucide-react";
import type { ServiceItem } from "@/lib/types";
import { formatUzs } from "@/lib/format";
import {
  AnimatedUzsPrice,
  TactileSwitchIndicator,
  TactileTiltCard,
} from "./TactilePrimitives";

export interface ProtocolTier {
  id: string;
  label: string;
  details: string;
  multiplier: number;
  icon: typeof Shield;
}

export const PROTOCOL_TIERS: ProtocolTier[] = [
  {
    id: "standard",
    label: "Базовый протокол",
    details: "Композиты Estelite (Япония), карпульная анестезия Septanest",
    multiplier: 1.0,
    icon: Shield,
  },
  {
    id: "microscope",
    label: "Оптика Carl Zeiss ×25",
    details: "Лечение под микроскопом, коффердам и контрольный 3D-снимок",
    multiplier: 1.15,
    icon: Microscope,
  },
  {
    id: "sedation",
    label: "Антистресс и 3D Smile",
    details: "Цифровое моделирование улыбки и сопровождение анестезиолога",
    multiplier: 1.3,
    icon: Sparkles,
  },
];

interface CalculatorSectionProps {
  services: ServiceItem[];
  selectedServiceIds: number[];
  onToggleService: (id: number) => void;
  selectedTierId: string;
  onTierChange: (tierId: string) => void;
  onApplyToBooking: () => void;
}

export function CalculatorSection({
  services,
  selectedServiceIds,
  onToggleService,
  selectedTierId,
  onTierChange,
  onApplyToBooking,
}: CalculatorSectionProps) {
  const tier =
    PROTOCOL_TIERS.find((t) => t.id === selectedTierId) ?? PROTOCOL_TIERS[0];

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalUzs = useMemo(() => {
    const raw = selectedServices.reduce((sum, s) => sum + s.priceUzs, 0);
    return Math.round((raw * tier.multiplier) / 5000) * 5000;
  }, [selectedServices, tier.multiplier]);

  const totalMinutes = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMin, 0),
    [selectedServices]
  );

  const durationProgress = Math.min(100, Math.round((totalMinutes / 180) * 100));

  return (
    <section
      id="calculator"
      className="relative overflow-hidden border-b border-white/10 bg-[#102824] py-16 text-[#F2F8F6] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Левая часть: выбор клинического протокола и процедур */}
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Калькулятор плана лечения
            </h2>
            <p className="mt-2 text-sm text-[#9DB8B1] sm:text-base">
              Выберите протокол оснащения и отметьте процедуры, чтобы увидеть
              точную предварительную смету в сумах до визита к врачу.
            </p>

            {/* Клавиши протокола оснащения */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {PROTOCOL_TIERS.map((item) => {
                const Icon = item.icon;
                const active = item.id === tier.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ y: 2.5, scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    onClick={() => onTierChange(item.id)}
                    className={`rounded-2xl p-4 text-left ${
                      active
                        ? "tactile-key-emerald text-white"
                        : "tactile-key-spruce text-[#D2E6E0] hover:text-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-white" : "text-[#6EE7C8]"
                        }`}
                      />
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? "text-white/90" : "text-[#9DB8B1]"
                        }`}
                      >
                        ×{item.multiplier.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-2.5 text-sm font-bold text-white">
                      {item.label}
                    </div>
                    <div
                      className={`mt-1 text-[11px] leading-snug ${
                        active ? "text-white/85" : "text-[#9DB8B1]"
                      }`}
                    >
                      {item.details}
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Тактильные переключатели процедур */}
            <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
              {services.slice(0, 8).map((service) => {
                const checked = selectedServiceIds.includes(service.id);
                return (
                  <motion.button
                    key={service.id}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ y: 2, scale: 0.985 }}
                    transition={{ type: "spring", stiffness: 520, damping: 28 }}
                    onClick={() => onToggleService(service.id)}
                    className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left ${
                      checked
                        ? "border border-[#6EE7C8]/45 bg-[#164239] text-white shadow-[0_3px_0_#091A16]"
                        : "tactile-key-spruce text-[#D4E7E1]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold leading-snug sm:text-sm">
                        {service.title}
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#6EE7C8] tabular-nums">
                        {formatUzs(service.priceUzs)}
                      </div>
                    </div>
                    <TactileSwitchIndicator checked={checked} dark />
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Правая панель: фарфоровый бланк сметы с механическим счётчиком */}
          <div className="lg:col-span-5">
            <div className="sticky top-28">
              <TactileTiltCard
                maxTilt={3}
                glowColor="rgba(13, 138, 114, 0.14)"
                className="tactile-card rounded-3xl p-6 text-[#102420]"
              >
                <div className="flex items-center justify-between border-b border-[#102420]/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="tactile-key-emerald flex h-9 w-9 items-center justify-center rounded-xl text-white">
                      <Calculator className="h-4 w-4" />
                    </div>
                    <span className="font-display text-base font-bold text-[#102420]">
                      Смета приёма
                    </span>
                  </div>
                  <span className="tactile-well rounded-xl px-2.5 py-1 text-xs font-semibold text-[#1E3B35]">
                    {tier.label}
                  </span>
                </div>

                <div className="mt-4 max-h-56 space-y-2 overflow-y-auto pr-1">
                  <AnimatePresence mode="popLayout">
                    {selectedServices.length === 0 ? (
                      <motion.p
                        key="empty-plan"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="py-6 text-center text-sm text-[#4B645E]"
                      >
                        Включите хотя бы одну процедуру слева для расчёта
                      </motion.p>
                    ) : (
                      selectedServices.map((s) => (
                        <motion.div
                          layout
                          key={s.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 8 }}
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 30,
                          }}
                          className="tactile-well flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-[#102420]"
                        >
                          <span className="truncate font-medium">{s.title}</span>
                          <span className="shrink-0 font-mono font-semibold tabular-nums">
                            {formatUzs(
                              Math.round((s.priceUzs * tier.multiplier) / 5000) *
                                5000
                            )}
                          </span>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </div>

                <div className="mt-6 border-t border-[#102420]/10 pt-5">
                  <div className="flex items-center justify-between text-xs text-[#4B645E]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5 text-[#0D8A72]" />
                      Длительность в кресле
                    </span>
                    <span className="font-mono font-semibold text-[#102420] tabular-nums">
                      {totalMinutes > 0 ? `~ ${totalMinutes} мин` : "—"}
                    </span>
                  </div>

                  {/* Пружинный индикатор загрузки визита */}
                  <div className="tactile-well mt-2 h-2 w-full overflow-hidden rounded-full p-0.5">
                    <motion.div
                      animate={{ width: `${durationProgress}%` }}
                      transition={{ type: "spring", stiffness: 260, damping: 28 }}
                      className="h-full rounded-full bg-[#0D8A72]"
                    />
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#3C5650]">
                      Итого по плану
                    </span>
                    <AnimatedUzsPrice
                      value={totalUzs}
                      data-testid="calculator-total"
                      className="font-display text-2xl font-bold text-[#102420] sm:text-3xl"
                    />
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1.5 }}
                    whileTap={{ y: 3, scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 520, damping: 26 }}
                    onClick={onApplyToBooking}
                    disabled={selectedServices.length === 0}
                    className="tactile-key-emerald mt-5 flex w-full items-center justify-center rounded-2xl px-5 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Перенести расчёт в запись
                  </motion.button>
                </div>
              </TactileTiltCard>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
