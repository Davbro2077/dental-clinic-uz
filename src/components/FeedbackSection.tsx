"use client";

import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Send,
  AlertCircle,
} from "lucide-react";
import type { SiteContentMap } from "@/lib/types";
import { formatUzPhone, formatUzs, isValidUzPhone } from "@/lib/format";

const QUICK_AREAS = [
  "Профгигиена AirFlow и осмотр",
  "Лечение кариеса под микроскопом",
  "Виниры IPS e.max — зона улыбки",
  "Имплантация Osstem / Straumann",
  "Острая боль / лечение каналов",
  "3D-сканирование и элайнеры",
];

interface FeedbackSectionProps {
  content: SiteContentMap;
  selectedServiceTitles: string[];
  estimatedUzs: number;
  source?: "website" | "telegram_mini_app";
}

export function FeedbackSection({
  content,
  selectedServiceTitles,
  estimatedUzs,
  source = "website",
}: FeedbackSectionProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [treatmentArea, setTreatmentArea] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    id?: number;
    telegramSent?: boolean;
  } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Укажите ваше имя (минимум 2 символа).");
      return;
    }
    if (!isValidUzPhone(phone)) {
      setError("Введите номер Узбекистана в формате +998 XX XXX XX XX.");
      return;
    }
    if (treatmentArea.trim().length < 2) {
      setError("Укажите интересующую процедуру или беспокоящую зону.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          treatmentArea: treatmentArea.trim(),
          message:
            message.trim() ||
            (selectedServiceTitles.length > 0
              ? `Запись по плану из калькулятора: ${selectedServiceTitles.join(", ")}`
              : "Запрос на первичный осмотр и составление плана лечения"),
          selectedServices: selectedServiceTitles.join(", "),
          estimatedUzs,
          source,
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Не удалось отправить запись");
      }

      const data = (await res.json()) as {
        feedback?: { id: number; telegramSent?: boolean };
      };
      setSubmittedInfo({
        id: data.feedback?.id,
        telegramSent: data.feedback?.telegramSent,
      });
      setName("");
      setPhone("+998 ");
      setTreatmentArea("");
      setMessage("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Не удалось отправить заявку. Позвоните в регистратуру клиники."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="booking"
      className="border-b border-[#102420]/10 bg-[#EDF2F0] py-16 text-[#102420] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Запись на приём в клинику
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4B645E] sm:text-base">
              Заявка мгновенно поступает в админ-панель регистратуры и в
              Telegram-бот клиники. Координатор перезвонит, чтобы согласовать
              врача и удобное окно визита.
            </p>

            <div className="mt-8 space-y-3">
              <div className="tactile-card flex items-start gap-3.5 rounded-2xl p-4">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#0D8A72]" />
                <div>
                  <div className="text-xs font-medium text-[#4B645E]">
                    Телефон регистратуры
                  </div>
                  <a
                    href={`tel:${content.phone.replace(/[^\d+]/g, "")}`}
                    className="mt-0.5 block font-mono text-base font-bold text-[#102420] tabular-nums hover:text-[#0D8A72]"
                  >
                    {content.phone}
                  </a>
                </div>
              </div>

              <div className="tactile-card flex items-start gap-3.5 rounded-2xl p-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#0D8A72]" />
                <div>
                  <div className="text-xs font-medium text-[#4B645E]">
                    Адрес в Ташкенте
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[#102420]">
                    {content.address}
                  </div>
                </div>
              </div>

              <div className="tactile-card flex items-start gap-3.5 rounded-2xl p-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#0D8A72]" />
                <div>
                  <div className="text-xs font-medium text-[#4B645E]">
                    Часы приёма
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[#102420]">
                    {content.work_hours}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="tactile-card rounded-3xl p-6 sm:p-8">
              {submittedInfo ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  data-testid="feedback-success"
                  className="py-8 text-center"
                >
                  <div className="tactile-key-emerald mx-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-bold text-[#102420] sm:text-2xl">
                    Запись зарегистрирована
                    {submittedInfo.id ? ` #${submittedInfo.id}` : ""}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[#4B645E]">
                    Заявка сохранена в журнале приёма клиники
                    {submittedInfo.telegramSent
                      ? " и передана координатору в Telegram-бот."
                      : ". Координатор свяжется с вами в часы работы клиники."}
                  </p>
                  <motion.button
                    type="button"
                    whileTap={{ y: 2, scale: 0.97 }}
                    onClick={() => setSubmittedInfo(null)}
                    className="tactile-key-light mt-6 rounded-2xl px-5 py-2.5 text-sm font-semibold text-[#102420]"
                  >
                    Оформить ещё одну запись
                  </motion.button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {selectedServiceTitles.length > 0 && (
                    <div className="tactile-well rounded-2xl p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#0A6F5C]">
                        <span>
                          План из калькулятора ({selectedServiceTitles.length})
                        </span>
                        <span className="font-mono text-sm font-bold tabular-nums">
                          {formatUzs(estimatedUzs)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#2E4C45]">
                        {selectedServiceTitles.join(", ")}
                      </p>
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="booking-name"
                        className="block text-xs font-semibold text-[#233E38]"
                      >
                        Имя пациента
                      </label>
                      <input
                        id="booking-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Дильноза"
                        className="tactile-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm text-[#102420]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="booking-phone"
                        className="block text-xs font-semibold text-[#233E38]"
                      >
                        Телефон (+998)
                      </label>
                      <input
                        id="booking-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                        placeholder="+998 90 123 45 67"
                        className="tactile-input mt-1.5 w-full rounded-2xl px-4 py-3 font-mono text-sm text-[#102420] tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-area"
                      className="block text-xs font-semibold text-[#233E38]"
                    >
                      Интересующая услуга или зона зубов
                    </label>
                    <input
                      id="booking-area"
                      type="text"
                      required
                      value={treatmentArea}
                      onChange={(e) => setTreatmentArea(e.target.value)}
                      placeholder="Чистка AirFlow и осмотр под микроскопом"
                      className="tactile-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm text-[#102420]"
                    />
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {QUICK_AREAS.map((area) => (
                        <motion.button
                          key={area}
                          type="button"
                          whileTap={{ y: 1.5, scale: 0.97 }}
                          onClick={() => setTreatmentArea(area)}
                          className={`rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            treatmentArea === area
                              ? "tactile-key-emerald text-white"
                              : "tactile-key-light text-[#233E38] hover:text-[#0D8A72]"
                          }`}
                        >
                          {area}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-message"
                      className="block text-xs font-semibold text-[#233E38]"
                    >
                      Удобный день, время или комментарий для врача
                    </label>
                    <textarea
                      id="booking-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Чувствительность на холодное справа сверху, удобно в субботу после 12:00"
                      className="tactile-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm text-[#102420]"
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <motion.button
                    type="submit"
                    whileHover={{ y: -1.5 }}
                    whileTap={{ y: 3, scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 520, damping: 26 }}
                    disabled={submitting}
                    className="tactile-key-emerald flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {submitting
                        ? "Отправка записи..."
                        : "Записаться на приём в клинику"}
                    </span>
                  </motion.button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
