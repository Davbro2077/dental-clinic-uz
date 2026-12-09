"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Clock, Search, Sparkles } from "lucide-react";
import type { ServiceItem } from "@/lib/types";
import { SERVICE_CATEGORIES } from "@/lib/defaults";
import { formatUzs } from "@/lib/format";
import { TactileSwitchIndicator } from "./TactilePrimitives";

interface ServicesSectionProps {
  services: ServiceItem[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  selectedServiceIds: number[];
  onToggleService: (id: number) => void;
}

export function ServicesSection({
  services,
  activeCategory,
  onCategoryChange,
  selectedServiceIds,
  onToggleService,
}: ServicesSectionProps) {
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const existing = new Set<string>(SERVICE_CATEGORIES);
    services.forEach((s) => existing.add(s.category));
    return Array.from(existing);
  }, [services]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((service) => {
      const catMatch =
        activeCategory === "Все услуги" || service.category === activeCategory;
      const textMatch =
        !q ||
        service.title.toLowerCase().includes(q) ||
        service.description.toLowerCase().includes(q) ||
        service.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [services, activeCategory, query]);

  return (
    <section
      id="services"
      className="border-b border-[#102420]/10 bg-[#F4F8F6] py-16 text-[#102420] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#102420] sm:text-3xl">
              Прайс-лист процедур в узбекских сумах
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#4B645E] sm:text-base">
              Включите нужные процедуры тумблером, чтобы мгновенно собрать план
              лечения в калькуляторе ниже.
            </p>
          </div>

          <div className="w-full md:w-80">
            <label htmlFor="services-search" className="sr-only">
              Поиск по стоматологическим процедурам
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B645E]" />
              <input
                id="services-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="AirFlow, микроскоп, винир, Osstem"
                className="tactile-input w-full rounded-2xl py-2.5 pl-10 pr-4 text-sm text-[#102420] placeholder:text-[#637D76]"
              />
            </div>
          </div>
        </div>

        {/* Тактильный сегментированный пульт категорий с пружинным ползунком */}
        <div className="tactile-well mt-8 flex flex-wrap gap-1.5 rounded-2xl p-1.5">
          {categories.map((cat) => {
            const isActive = cat === activeCategory;
            return (
              <motion.button
                key={cat}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onCategoryChange(cat)}
                className={`relative rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isActive
                    ? "text-white"
                    : "text-[#26423C] hover:text-[#102420]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="dental-category-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="tactile-key-emerald absolute inset-0 rounded-xl"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Фарфоровая панель со списком процедур и физическими переключателями */}
        <div className="tactile-card mt-8 overflow-hidden rounded-3xl">
          <div className="hidden grid-cols-12 border-b border-[#102420]/10 bg-[#E8F0ED] px-6 py-3.5 text-xs font-semibold text-[#4B645E] md:grid">
            <div className="col-span-6">Процедура и клинический состав</div>
            <div className="col-span-2">Направление</div>
            <div className="col-span-1 text-center">Визит</div>
            <div className="col-span-2 text-right">Стоимость</div>
            <div className="col-span-1 text-right">В план</div>
          </div>

          <AnimatePresence mode="popLayout">
            {filtered.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center px-6 py-14 text-center text-sm text-[#4B645E]"
              >
                <Sparkles className="h-6 w-6 text-[#0D8A72]" />
                <p className="mt-2 font-medium">
                  По этому запросу процедур не найдено. Очистите строку поиска
                  или смените категорию.
                </p>
              </motion.div>
            ) : (
              filtered.map((service) => {
                const isSelected = selectedServiceIds.includes(service.id);
                return (
                  <motion.div
                    layout
                    key={service.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className={`grid grid-cols-1 items-center gap-3 border-b border-[#102420]/8 px-5 py-4 transition-colors last:border-b-0 md:grid-cols-12 md:gap-4 md:px-6 ${
                      isSelected ? "bg-[#E4F4EF]" : "hover:bg-[#F3F8F6]"
                    }`}
                  >
                    <div className="md:col-span-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[#102420] sm:text-base">
                          {service.title}
                        </h3>
                        {service.isPopular && (
                          <span className="rounded-lg bg-[#0D8A72]/12 px-2 py-0.5 text-[11px] font-semibold text-[#0A6F5C]">
                            Частый выбор
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B645E] sm:text-sm">
                        {service.description}
                      </p>
                    </div>

                    <div className="md:col-span-2">
                      <span className="tactile-well inline-block rounded-xl px-2.5 py-1 text-xs font-medium text-[#213B36]">
                        {service.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-[#4B645E] md:col-span-1 md:justify-center">
                      <Clock className="h-3.5 w-3.5 text-[#0D8A72]" />
                      <span className="font-mono tabular-nums">
                        {service.durationMin} м
                      </span>
                    </div>

                    <div className="flex items-center justify-between md:col-span-3 md:justify-end md:gap-4">
                      <div className="font-mono text-base font-bold text-[#102420] tabular-nums sm:text-lg">
                        {formatUzs(service.priceUzs)}
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.93 }}
                        onClick={() => onToggleService(service.id)}
                        data-testid={`toggle-service-${service.id}`}
                        aria-pressed={isSelected}
                        aria-label={
                          isSelected
                            ? `Убрать ${service.title} из плана лечения`
                            : `Добавить ${service.title} в план лечения`
                        }
                        className="inline-flex items-center gap-2 rounded-full p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D8A72]"
                      >
                        <TactileSwitchIndicator checked={isSelected} />
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
