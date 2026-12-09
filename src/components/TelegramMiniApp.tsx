"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Script from "next/script";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Sparkles,
  CalendarCheck,
  Bot,
  Send,
  Phone,
  MapPin,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
  Database,
  Stethoscope,
} from "lucide-react";
import type {
  ChatMessageItem,
  ServiceItem,
  SiteContentMap,
} from "@/lib/types";
import { formatUzPhone, formatUzs, isValidUzPhone } from "@/lib/format";
import { TactileSwitchIndicator } from "./TactilePrimitives";

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy") => void;
    notificationOccurred: (type: "success" | "warning" | "error") => void;
  };
  initDataUnsafe?: {
    user?: {
      id?: number;
      first_name?: string;
      last_name?: string;
      username?: string;
    };
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

type MiniTab = "services" | "booking" | "ai";

interface TelegramMiniAppProps {
  content: SiteContentMap;
  services: ServiceItem[];
}

export function TelegramMiniApp({ content, services }: TelegramMiniAppProps) {
  const [tab, setTab] = useState<MiniTab>("services");
  const [tgUserName, setTgUserName] = useState<string>("");
  const [isInsideTelegram, setIsInsideTelegram] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    services.length > 0 ? [services[0].id] : []
  );

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998 ");
  const [treatmentArea, setTreatmentArea] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingDoneId, setBookingDoneId] = useState<number | null>(null);

  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const initTelegramSdk = () => {
    const webapp = window.Telegram?.WebApp;
    if (!webapp) return;
    webapp.ready();
    webapp.expand();
    setIsInsideTelegram(true);
    const user = webapp.initDataUnsafe?.user;
    if (user?.first_name) {
      const full = [user.first_name, user.last_name].filter(Boolean).join(" ");
      setTgUserName(full);
      setName((prev) => prev || full);
    }
  };

  useEffect(() => {
    initTelegramSdk();

    const key = "oris_tg_chat_session_v1";
    const existing = window.localStorage.getItem(key);
    const sid =
      existing ||
      `tg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    if (!existing) window.localStorage.setItem(key, sid);
    setSessionId(sid);

    fetch(`/api/chat?sessionId=${encodeURIComponent(sid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: ChatMessageItem[] } | null) => {
        if (data?.messages) setMessages(data.messages);
      })
      .catch(() => {});
  }, []);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedIds.includes(s.id)),
    [services, selectedIds]
  );

  const estimatedUzs = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.priceUzs, 0),
    [selectedServices]
  );

  const toggleService = (id: number) => {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred("light");
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBooking = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    if (name.trim().length < 2) {
      setBookingError("Укажите ваше имя");
      return;
    }
    if (!isValidUzPhone(phone)) {
      setBookingError("Введите номер в формате +998 XX XXX XX XX");
      return;
    }
    if (treatmentArea.trim().length < 2) {
      setBookingError("Укажите процедуру или зону зубов");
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
            (selectedServices.length > 0
              ? `Запись из Telegram Mini App: ${selectedServices
                  .map((s) => s.title)
                  .join(", ")}`
              : "Запись на приём через Telegram Mini App"),
          selectedServices: selectedServices.map((s) => s.title).join(", "),
          estimatedUzs,
          source: "telegram_mini_app",
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(d?.error || "Не удалось отправить запись");
      }
      const d = (await res.json()) as { feedback: { id: number } };
      setBookingDoneId(d.feedback.id);
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("success");
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : "Ошибка отправки записи"
      );
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred("error");
    } finally {
      setSubmitting(false);
    }
  };

  const sendChat = async (e: FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || chatLoading) return;
    setChatInput("");
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          userMessage: ChatMessageItem;
          assistantMessage: ChatMessageItem;
        };
        setMessages((prev) => [
          ...prev,
          data.userMessage,
          data.assistantMessage,
        ]);
      }
    } finally {
      setChatLoading(false);
    }
  };

  const saveEdit = async (id: number) => {
    if (!editDraft.trim()) return;
    const res = await fetch(`/api/chat/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editDraft.trim(), sessionId }),
    });
    if (res.ok) {
      const d = (await res.json()) as { message: ChatMessageItem };
      setMessages((prev) => prev.map((m) => (m.id === id ? d.message : m)));
      setEditingId(null);
    }
  };

  const deleteMessage = async (id: number) => {
    const res = await fetch(
      `/api/chat/${id}?sessionId=${encodeURIComponent(sessionId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-[#EDF2F0] pb-24 text-[#102420]">
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="afterInteractive"
        onLoad={initTelegramSdk}
      />

      {/* Тактильная шапка Mini App */}
      <header className="sticky top-0 z-20 border-b border-[#102420]/10 bg-[#F6FAF8]/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="tactile-key-emerald flex h-9 w-9 items-center justify-center rounded-xl text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-xs font-bold tracking-tight text-[#102420]">
                {content.brand_name}
              </div>
              <div className="font-mono text-[10px] text-[#4B645E]">
                {tgUserName
                  ? `Пациент: ${tgUserName}`
                  : isInsideTelegram
                    ? "Telegram Mini App · UZS"
                    : `Клиника · ${content.city}`}
              </div>
            </div>
          </div>

          <Link
            href="/"
            className="tactile-key-light inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#102420]"
          >
            <ArrowLeft className="h-3 w-3" />
            Сайт
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 py-4">
        {/* Вкладка 1: Прайс процедур в сумах */}
        {tab === "services" && (
          <div className="space-y-3" data-testid="tg-services-tab">
            <div className="tactile-card relative h-36 w-full overflow-hidden rounded-3xl">
              <Image
                src="/images/clinic-suite.jpg"
                alt="Стоматологический кабинет клиники ORIS ATELIER"
                fill
                sizes="448px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1D1A]/85 via-[#0B1D1A]/25 to-transparent" />
              <div className="absolute right-3.5 bottom-3 left-3.5 text-xs text-white">
                <div className="font-display text-sm font-bold">
                  {content.brand_name} · {content.city}
                </div>
                <div className="text-[11px] text-[#D8ECE6]">
                  Микроскоп Carl Zeiss, виниры E.max и цены в сумах
                </div>
              </div>
            </div>

            <div className="tactile-card rounded-2xl p-3.5 text-xs text-[#3C5650]">
              <div className="flex items-center gap-2 font-semibold text-[#102420]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D8A72]" />
                <span>{content.address}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 font-mono font-bold text-[#0D8A72] tabular-nums">
                <Phone className="h-3.5 w-3.5" />
                <span>{content.phone}</span>
              </div>
            </div>

            {services.map((s) => {
              const checked = selectedIds.includes(s.id);
              return (
                <motion.button
                  key={s.id}
                  type="button"
                  whileTap={{ y: 2, scale: 0.985 }}
                  onClick={() => toggleService(s.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left ${
                    checked
                      ? "border border-[#0D8A72]/45 bg-[#E2F3EE] shadow-[0_2px_0_#B8D6CD]"
                      : "tactile-card"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#102420]">
                      {s.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[#4B645E]">
                      {s.category} · ~{s.durationMin} мин
                    </div>
                    <div className="mt-1.5 font-mono text-sm font-bold text-[#0D8A72] tabular-nums">
                      {formatUzs(s.priceUzs)}
                    </div>
                  </div>
                  <TactileSwitchIndicator checked={checked} />
                </motion.button>
              );
            })}

            {selectedServices.length > 0 && (
              <div className="tactile-spruce-console sticky bottom-20 rounded-2xl p-3.5 text-white">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBE0DA]">
                    Процедур в плане: {selectedServices.length}
                  </span>
                  <span className="font-mono text-base font-bold text-[#6EE7C8] tabular-nums">
                    {formatUzs(estimatedUzs)}
                  </span>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ y: 2, scale: 0.98 }}
                  onClick={() => setTab("booking")}
                  className="tactile-key-emerald mt-2.5 w-full rounded-xl py-2.5 text-xs font-semibold text-white"
                >
                  Оформить запись на приём
                </motion.button>
              </div>
            )}
          </div>
        )}

        {/* Вкладка 2: Запись на приём */}
        {tab === "booking" && (
          <div data-testid="tg-booking-tab">
            {bookingDoneId ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                data-testid="tg-booking-success"
                className="tactile-card rounded-3xl p-6 text-center"
              >
                <div className="tactile-key-emerald mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="mt-3 font-display text-lg font-bold">
                  Запись #{bookingDoneId} принята
                </h2>
                <p className="mt-2 text-xs text-[#4B645E]">
                  Заявка сохранена в журнале клиники и передана в Telegram-бот
                  регистратуры. Координатор свяжется с вами для подтверждения
                  времени.
                </p>
                <button
                  type="button"
                  onClick={() => setBookingDoneId(null)}
                  className="tactile-key-emerald mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                >
                  Новая запись
                </button>
              </motion.div>
            ) : (
              <form
                onSubmit={handleBooking}
                className="tactile-card space-y-3.5 rounded-3xl p-5"
              >
                <h2 className="font-display text-base font-bold">
                  Запись к врачу
                </h2>
                {selectedServices.length > 0 && (
                  <div className="tactile-well rounded-2xl p-3 text-xs">
                    <div className="flex justify-between font-semibold text-[#0A6F5C]">
                      <span>Выбрано процедур: {selectedServices.length}</span>
                      <span className="font-mono tabular-nums">
                        {formatUzs(estimatedUzs)}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="tg-name"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Ваше имя
                  </label>
                  <input
                    id="tg-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Шахзода"
                    data-testid="tg-name-input"
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm text-[#102420]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tg-phone"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Телефон (+998)
                  </label>
                  <input
                    id="tg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                    placeholder="+998 90 123 45 67"
                    data-testid="tg-phone-input"
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 font-mono text-sm text-[#102420] tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tg-area"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Услуга или беспокоящий зуб
                  </label>
                  <input
                    id="tg-area"
                    type="text"
                    required
                    value={treatmentArea}
                    onChange={(e) => setTreatmentArea(e.target.value)}
                    placeholder="Профгигиена AirFlow / виниры"
                    data-testid="tg-area-input"
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm text-[#102420]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tg-comment"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Удобное время визита
                  </label>
                  <textarea
                    id="tg-comment"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Будни после 18:00"
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm text-[#102420]"
                  />
                </div>

                {bookingError && (
                  <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <motion.button
                  type="submit"
                  whileTap={{ y: 2.5, scale: 0.98 }}
                  disabled={submitting}
                  data-testid="tg-submit-btn"
                  className="tactile-key-emerald flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {submitting ? "Отправка..." : "Подтвердить запись"}
                  </span>
                </motion.button>
              </form>
            )}
          </div>
        )}

        {/* Вкладка 3: Встроенный AI-координатор */}
        {tab === "ai" && (
          <div className="space-y-3" data-testid="tg-ai-tab">
            <div className="space-y-2.5">
              {messages.length === 0 ? (
                <div className="tactile-card rounded-2xl p-4 text-xs leading-relaxed text-[#2C4741]">
                  Задайте вопрос о лечении под микроскопом, винирах IPS e.max
                  или стоимости в сумах. Отвечаю по базе клиники и через AI.
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3 text-xs ${
                      m.role === "user"
                        ? "tactile-key-emerald ml-8 text-white"
                        : "tactile-card mr-6 text-[#102420]"
                    }`}
                  >
                    {m.role === "assistant" && (
                      <div className="mb-1 flex items-center gap-1 font-mono text-[10px] font-semibold text-[#0D8A72]">
                        {m.source === "admin_kb" ? (
                          <>
                            <Database className="h-3 w-3" /> База клиники
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3" /> AI (сохранено в БД)
                          </>
                        )}
                      </div>
                    )}

                    {editingId === m.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          aria-label="Редактировать сообщение"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          className="w-full rounded-xl border border-[#102420]/20 bg-white p-2 text-xs text-[#102420]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => void saveEdit(m.id)}
                            className="rounded-lg bg-[#0D8A72] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Сохранить
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg bg-[#DFE7E4] px-2.5 py-1 text-[11px] font-semibold text-[#102420]"
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    )}

                    <div className="mt-1.5 flex items-center gap-3 text-[10px] opacity-80">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(m.id);
                          setEditDraft(m.content);
                        }}
                        className="inline-flex items-center gap-1"
                      >
                        <Pencil className="h-3 w-3" /> Изм.
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteMessage(m.id)}
                        className="inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3 w-3" /> Удал.
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={sendChat} className="flex gap-2">
              <label htmlFor="tg-ai-question" className="sr-only">
                Вопрос AI-координатору
              </label>
              <input
                id="tg-ai-question"
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Вопрос координатору клиники..."
                className="tactile-input flex-1 rounded-2xl px-3.5 py-2.5 text-sm text-[#102420]"
              />
              <motion.button
                type="submit"
                whileTap={{ y: 2, scale: 0.94 }}
                disabled={chatLoading || !chatInput.trim()}
                aria-label="Отправить вопрос"
                className="tactile-key-emerald flex h-11 w-11 items-center justify-center rounded-2xl text-white disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
              </motion.button>
            </form>
          </div>
        )}
      </main>

      {/* Нижняя тактильная панель навигации Telegram Mini App */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 mx-auto max-w-md border-t border-[#102420]/10 bg-[#F6FAF8]/95 px-3 py-2 backdrop-blur-md">
        <div className="tactile-well grid grid-cols-3 gap-1.5 rounded-2xl p-1">
          {[
            { id: "services" as const, label: "Прайс UZS", icon: Stethoscope },
            { id: "booking" as const, label: "Запись", icon: CalendarCheck },
            { id: "ai" as const, label: "AI-куратор", icon: Bot },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                data-testid={`tg-nav-${item.id}`}
                className={`relative flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold ${
                  active ? "text-white" : "text-[#35524B]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tg-active-nav"
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="tactile-key-emerald absolute inset-0 rounded-xl"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
