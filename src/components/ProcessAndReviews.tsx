"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Star } from "lucide-react";
import { TactileTiltCard } from "./TactilePrimitives";

const SHADE_STOPS = [
  {
    code: "A3",
    name: "Исходный тёплый тон",
    hex: "#EAE0C8",
    procedure: "Осмотр и 3D-фотопротокол",
    cost: "250 000 сум",
    note: "Естественный оттенок эмали с накопленным пигментом от кофе и чая.",
  },
  {
    code: "A1",
    name: "Чистая природная эмаль",
    hex: "#F4EFE2",
    procedure: "Профгигиена AirFlow + фторирование",
    cost: "350 000 сум",
    note: "Возвращение собственного светлого тона зуба за 45 минут без отбеливающей кислоты.",
  },
  {
    code: "B1",
    name: "Светлый дневной оттенок",
    hex: "#FAF8F2",
    procedure: "Холодное отбеливание Beyond Polus",
    cost: "1 650 000 сум",
    note: "Осветление на 6–8 тонов за один визит холодным светом без перегрева нерва.",
  },
  {
    code: "BL2",
    name: "Фарфоровая эстетика",
    hex: "#FFFFFF",
    procedure: "Ультратонкий винир IPS e.max Press",
    cost: "3 400 000 сум / ед.",
    note: "Идеальная форма, микрорельеф и полупрозрачный режущий край на десятилетия.",
  },
] as const;

const CLINIC_GALLERY = [
  {
    src: "/images/clinic-suite.jpg",
    alt: "Терапевтический кабинет стоматологии ORIS ATELIER с панорамным светом",
    caption: "Кабинеты с эргономичными креслами и дневным освещением",
  },
  {
    src: "/images/microscope-care.jpg",
    alt: "Операционный микроскоп Carl Zeiss над керамическим лотком инструментов",
    caption: "Дентальная оптика Carl Zeiss ×25 для лечения каналов и реставраций",
  },
  {
    src: "/images/smile-atelier.jpg",
    alt: "Керамические виниры IPS e.max на подставке и экран 3D-моделирования",
    caption: "Собственная цифровая лаборатория 3D-дизайна улыбки и керамики E.max",
  },
];

const PROTOCOL_STEPS = [
  {
    step: "1",
    title: "3D-КТ и макрофотопротокол",
    desc: "Делаем компьютерную томографию и выводим макроснимки зубов на экран, чтобы вы сами видели реальную картину.",
  },
  {
    step: "2",
    title: "Фиксация плана в сумах",
    desc: "Составляем поэтапную смету в узбекских сумах до начала манипуляций. Стоимость в процессе приёма не меняется.",
  },
  {
    step: "3",
    title: "Лечение под оптикой ×25",
    desc: "Изолируем зуб коффердамом и работаем под микроскопом, сохраняя максимум здорового дентина и эмали.",
  },
  {
    step: "4",
    title: "Паспорт и гарантия 5 лет",
    desc: "Выдаём снимки «до и после», сертификаты имплантата или керамики и письменную гарантию клиники.",
  },
];

const REVIEWS = [
  {
    name: "Мадина Касымова",
    request: "Профгигиена AirFlow и лечение 2 кариесов",
    doctorNote: "Микроскоп Carl Zeiss + композит Estelite",
    cost: "1 310 000 сум",
    text: "Очень спокойная атмосфера без запаха больницы. До начала лечения показали снимки каждого зуба на мониторе и распечатали точную сумму в сумах. Под микроскопом сделали реставрацию так, что границу пломбы вообще не видно.",
  },
  {
    name: "Сардорбек Мирзаев",
    request: "Имплантация Osstem TS III по 3D-шаблону",
    doctorNote: "Хирургический шаблон + КТ-контроль",
    cost: "3 900 000 сум",
    text: "Боялся удаления и имплантации больше года. В итоге сама установка заняла около 40 минут под местной анестезией, отёка на следующий день почти не было. Координатор каждый вечер писала в Telegram и спрашивала самочувствие.",
  },
  {
    name: "Нигора Абдуллаева",
    request: "6 керамических виниров IPS e.max в зоне улыбки",
    doctorNote: "Цифровой дизайн улыбки 3D Smile",
    cost: "20 400 000 сум",
    text: "Сначала примерили будущую форму зубов прямо во рту по 3D-макету, подобрали живой оттенок B1 без искусственной белизны. Керамика тонкая, край у десны идеальный, дали официальную гарантию на 5 лет.",
  },
];

export function ProcessAndReviews() {
  const [shadeIdx, setShadeIdx] = useState(1);
  const activeShade = SHADE_STOPS[shadeIdx] ?? SHADE_STOPS[1];

  return (
    <>
      <section
        id="process"
        className="border-b border-[#102420]/10 bg-[#EDF2F0] py-16 text-[#102420] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Кабинеты клиники, шкала эмали и этапы приёма
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#4B645E] sm:text-base">
                Переключайте тактильную шкалу оттенков VITA, чтобы сравнить
                результат профгигиены, отбеливания и керамических реставраций.
              </p>
            </div>
          </div>

          {/* Интерактивный тактильный стенд подбора оттенка эмали */}
          <div className="tactile-card mt-8 rounded-3xl p-5 sm:p-7">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="text-xs font-semibold text-[#4B645E]">
                  Тактильная шкала оттенков эмали VITA
                </div>
                <div className="tactile-well mt-3 grid grid-cols-4 gap-2 rounded-2xl p-2">
                  {SHADE_STOPS.map((stop, idx) => {
                    const active = idx === shadeIdx;
                    return (
                      <motion.button
                        key={stop.code}
                        type="button"
                        whileHover={{ y: -1.5 }}
                        whileTap={{ y: 2, scale: 0.97 }}
                        transition={{
                          type: "spring",
                          stiffness: 500,
                          damping: 28,
                        }}
                        onClick={() => setShadeIdx(idx)}
                        className={`relative flex flex-col items-center rounded-xl px-2 py-3 text-center ${
                          active
                            ? "tactile-key-emerald text-white"
                            : "tactile-key-light text-[#102420]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: stop.hex }}
                          className="h-6 w-10 rounded-lg border border-[#102420]/15 shadow-inner"
                        />
                        <span className="mt-2 font-mono text-xs font-bold">
                          {stop.code}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeShade.code}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#E4ECE9] px-4 py-3.5"
                  >
                    <div className="max-w-lg">
                      <div className="text-sm font-bold text-[#102420]">
                        Оттенок {activeShade.code} — {activeShade.name}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B645E]">
                        {activeShade.note}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] font-medium text-[#4B645E]">
                        {activeShade.procedure}
                      </div>
                      <div className="font-mono text-base font-bold text-[#0D8A72] tabular-nums">
                        {activeShade.cost}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Визуальный образец керамических коронок с живым переходом оттенка */}
              <div className="lg:col-span-5">
                <div className="tactile-spruce-console flex flex-col items-center justify-center rounded-2xl p-6 text-white">
                  <div className="text-xs text-[#9DB8B1]">
                    Визуализация тона фронтальных резцов
                  </div>
                  <div className="mt-4 flex items-end justify-center gap-2">
                    {[
                      { w: "w-9", h: "h-12" },
                      { w: "w-11", h: "h-14" },
                      { w: "w-11", h: "h-14" },
                      { w: "w-9", h: "h-12" },
                    ].map((dim, i) => (
                      <motion.div
                        key={i}
                        animate={{
                          backgroundColor: activeShade.hex,
                          y: [0, -2, 0],
                        }}
                        transition={{
                          backgroundColor: { duration: 0.35 },
                          y: { duration: 0.3, delay: i * 0.04 },
                        }}
                        className={`${dim.w} ${dim.h} rounded-b-2xl rounded-t-lg border border-white/40 shadow-[0_8px_18px_rgba(0,0,0,0.35),inset_0_-4px_8px_rgba(16,36,32,0.12),inset_0_2px_4px_rgba(255,255,255,0.9)]`}
                      />
                    ))}
                  </div>
                  <div className="mt-4 font-mono text-xs text-[#6EE7C8]">
                    Тон {activeShade.code} · {activeShade.procedure}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Галерея кабинетов и оборудования с 3D-tilt откликом */}
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {CLINIC_GALLERY.map((photo) => (
              <TactileTiltCard
                key={photo.src}
                maxTilt={4}
                glowColor="rgba(255, 255, 255, 0.24)"
                className="tactile-card overflow-hidden rounded-3xl"
              >
                <figure>
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  </div>
                  <figcaption className="px-5 py-3.5 text-xs font-semibold text-[#1E3934]">
                    {photo.caption}
                  </figcaption>
                </figure>
              </TactileTiltCard>
            ))}
          </div>

          {/* 4 последовательных этапа клинического протокола */}
          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROTOCOL_STEPS.map((item) => (
              <motion.li
                key={item.step}
                whileHover={{ y: -3 }}
                transition={{ type: "spring", stiffness: 420, damping: 28 }}
                className="tactile-card flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <span className="tactile-key-emerald inline-flex h-9 w-9 items-center justify-center rounded-xl font-mono text-sm font-bold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-[#102420]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#4B645E] sm:text-sm">
                    {item.desc}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      <section
        id="reviews"
        className="border-b border-white/10 bg-[#102824] py-16 text-[#F2F8F6] sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Отзывы пациентов из Ташкента
            </h2>
            <div className="tactile-key-spruce inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm">
              <Star className="h-4 w-4 fill-[#F4B400] text-[#F4B400]" />
              <span className="font-bold tabular-nums">4.9 / 5.0</span>
              <span className="text-xs text-[#9DB8B1]">410+ оценок</span>
            </div>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {REVIEWS.map((rev) => (
              <TactileTiltCard
                key={rev.name}
                maxTilt={3.5}
                glowColor="rgba(110, 231, 200, 0.12)"
                className="tactile-spruce-console flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="tactile-spruce-well rounded-xl px-2.5 py-1 text-[11px] font-medium text-[#D8ECE6]">
                      {rev.doctorNote}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#6EE7C8] tabular-nums">
                      {rev.cost}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#E3F1ED]">
                    «{rev.text}»
                  </p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4">
                  <div className="text-sm font-bold text-white">{rev.name}</div>
                  <div className="mt-0.5 text-xs text-[#9DB8B1]">
                    {rev.request}
                  </div>
                </div>
              </TactileTiltCard>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
