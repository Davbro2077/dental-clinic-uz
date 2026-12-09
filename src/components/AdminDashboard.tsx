"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  Check,
  Database,
  FileText,
  Inbox,
  KeyRound,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Stethoscope,
  Trash2,
} from "lucide-react";
import type {
  ChatMessageItem,
  FeedbackItem,
  QaEntryItem,
  ServiceItem,
  SiteContentMap,
} from "@/lib/types";
import { DEFAULT_SITE_CONTENT, SERVICE_CATEGORIES } from "@/lib/defaults";
import { formatUzPhone, formatUzs } from "@/lib/format";

type AdminTab = "content" | "services" | "qa" | "messages" | "feedback";

const TABS: { id: AdminTab; label: string; icon: typeof FileText }[] = [
  { id: "content", label: "Контент клиники", icon: FileText },
  { id: "services", label: "Процедуры и цены", icon: Stethoscope },
  { id: "qa", label: "База знаний AI (Q&A)", icon: Database },
  { id: "messages", label: "Сообщения чата", icon: MessageSquare },
  { id: "feedback", label: "Записи на приём", icon: Inbox },
];

export function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>("content");
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [content, setContent] = useState<SiteContentMap>(DEFAULT_SITE_CONTENT);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [qaEntries, setQaEntries] = useState<QaEntryItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);

  const [newService, setNewService] = useState({
    title: "",
    category: "Профгигиена и эстетика",
    description: "",
    priceUzs: "350000",
    durationMin: "45",
    isPopular: false,
  });

  const [newQa, setNewQa] = useState({ question: "", answer: "" });
  const [editingQaId, setEditingQaId] = useState<number | null>(null);
  const [editingQaDraft, setEditingQaDraft] = useState({
    question: "",
    answer: "",
  });

  const [editingMsgId, setEditingMsgId] = useState<number | null>(null);
  const [editingMsgDraft, setEditingMsgDraft] = useState("");

  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [editingServiceDraft, setEditingServiceDraft] = useState({
    title: "",
    category: "",
    description: "",
    priceUzs: "0",
    durationMin: "30",
    isPopular: false,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [contentRes, servicesRes, qaRes, chatRes, feedbackRes] =
        await Promise.all([
          fetch("/api/content"),
          fetch("/api/services"),
          fetch("/api/qa"),
          fetch("/api/chat?all=1"),
          fetch("/api/feedback"),
        ]);

      if (contentRes.ok) {
        const d = (await contentRes.json()) as { content?: SiteContentMap };
        if (d.content) setContent(d.content);
      }
      if (servicesRes.ok) {
        const d = (await servicesRes.json()) as { services?: ServiceItem[] };
        if (d.services) setServices(d.services);
      }
      if (qaRes.ok) {
        const d = (await qaRes.json()) as { entries?: QaEntryItem[] };
        if (d.entries) setQaEntries(d.entries);
      }
      if (chatRes.ok) {
        const d = (await chatRes.json()) as { messages?: ChatMessageItem[] };
        if (d.messages) setChatMessages(d.messages);
      }
      if (feedbackRes.ok) {
        const d = (await feedbackRes.json()) as { feedbacks?: FeedbackItem[] };
        if (d.feedbacks) setFeedbacks(d.feedbacks);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/me")
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data: { authenticated?: boolean }) => {
        const ok = Boolean(data.authenticated);
        setAuthenticated(ok);
        setAuthChecked(true);
        if (ok) void loadAllData();
      })
      .catch(() => {
        setAuthChecked(true);
      });
  }, [loadAllData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Неверный пароль");
      }
      setAuthenticated(true);
      setPassword("");
      await loadAllData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Ошибка входа");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
  };

  const saveContent = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/content", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      showToast("Контент клиники сохранён в базе данных");
    } else {
      showToast("Не удалось сохранить контент");
    }
  };

  const createService = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newService.title,
        category: newService.category,
        description: newService.description,
        priceUzs: Number(newService.priceUzs) || 0,
        durationMin: Number(newService.durationMin) || 30,
        isPopular: newService.isPopular,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { service: ServiceItem };
      setServices((prev) => [...prev, data.service]);
      setNewService({
        title: "",
        category: "Профгигиена и эстетика",
        description: "",
        priceUzs: "350000",
        durationMin: "45",
        isPopular: false,
      });
      showToast("Процедура добавлена в прайс");
    }
  };

  const saveServiceEdit = async (id: number) => {
    const res = await fetch(`/api/services/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editingServiceDraft.title,
        category: editingServiceDraft.category,
        description: editingServiceDraft.description,
        priceUzs: Number(editingServiceDraft.priceUzs) || 0,
        durationMin: Number(editingServiceDraft.durationMin) || 30,
        isPopular: editingServiceDraft.isPopular,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { service: ServiceItem };
      setServices((prev) => prev.map((s) => (s.id === id ? data.service : s)));
      setEditingServiceId(null);
      showToast("Процедура обновлена");
    }
  };

  const deleteService = async (id: number) => {
    const res = await fetch(`/api/services/${id}`, { method: "DELETE" });
    if (res.ok) {
      setServices((prev) => prev.filter((s) => s.id !== id));
      showToast("Процедура удалена");
    }
  };

  const createQa = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/qa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newQa),
    });
    if (res.ok) {
      const data = (await res.json()) as { entry: QaEntryItem };
      setQaEntries((prev) => [data.entry, ...prev]);
      setNewQa({ question: "", answer: "" });
      showToast("Вопрос и ответ сохранены в базе знаний AI");
    }
  };

  const saveQaEdit = async (id: number) => {
    const res = await fetch(`/api/qa/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingQaDraft),
    });
    if (res.ok) {
      const data = (await res.json()) as { entry: QaEntryItem };
      setQaEntries((prev) => prev.map((q) => (q.id === id ? data.entry : q)));
      setEditingQaId(null);
      showToast("Запись Q&A обновлена");
    }
  };

  const deleteQa = async (id: number) => {
    const res = await fetch(`/api/qa/${id}`, { method: "DELETE" });
    if (res.ok) {
      setQaEntries((prev) => prev.filter((q) => q.id !== id));
      showToast("Запись Q&A удалена");
    }
  };

  const saveMsgEdit = async (id: number) => {
    const res = await fetch(`/api/chat/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editingMsgDraft }),
    });
    if (res.ok) {
      const data = (await res.json()) as { message: ChatMessageItem };
      setChatMessages((prev) =>
        prev.map((m) => (m.id === id ? data.message : m))
      );
      setEditingMsgId(null);
      showToast("Сообщение отредактировано");
    }
  };

  const deleteMsg = async (id: number) => {
    const res = await fetch(`/api/chat/${id}`, { method: "DELETE" });
    if (res.ok) {
      setChatMessages((prev) => prev.filter((m) => m.id !== id));
      showToast("Сообщение удалено");
    }
  };

  const updateFeedbackStatus = async (
    id: number,
    status: FeedbackItem["status"]
  ) => {
    const res = await fetch(`/api/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { feedback: FeedbackItem };
      setFeedbacks((prev) => prev.map((f) => (f.id === id ? data.feedback : f)));
      showToast("Статус записи обновлён");
    }
  };

  const deleteFeedback = async (id: number) => {
    const res = await fetch(`/api/feedback/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedbacks((prev) => prev.filter((f) => f.id !== id));
      showToast("Запись удалена");
    }
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#102824] text-sm text-[#9DB8B1]">
        Проверка сессии администратора...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#102824] px-4">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 340, damping: 28 }}
          className="tactile-card w-full max-w-md rounded-3xl p-7 text-[#102420]"
        >
          <div className="flex items-center gap-3">
            <div className="tactile-key-emerald flex h-11 w-11 items-center justify-center rounded-2xl text-white">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold">
                Админ-панель ORIS ATELIER
              </h1>
              <p className="text-xs text-[#4B645E]">
                Управление сайтом, прайсом в сумах, базой AI и записями
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#233E38]"
              >
                Пароль администратора клиники
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Введите пароль..."
                data-testid="admin-password-input"
                className="tactile-input mt-1.5 w-full rounded-2xl px-4 py-3 text-sm text-[#102420]"
              />
            </div>

            {authError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {authError}
              </div>
            )}

            <motion.button
              type="submit"
              whileTap={{ y: 2.5, scale: 0.98 }}
              disabled={loggingIn}
              data-testid="admin-login-btn"
              className="tactile-key-emerald w-full rounded-2xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {loggingIn ? "Вход..." : "Войти в панель"}
            </motion.button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-[#102420]/10 pt-4 text-xs text-[#4B645E]">
            <Link
              href="/"
              className="inline-flex items-center gap-1 font-semibold hover:text-[#102420]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              На сайт клиники
            </Link>
            <span className="font-mono text-[11px]">
              По умолчанию: oris-admin-2026
            </span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EDF2F0] text-[#102420]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#102824] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="tactile-key-spruce inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#D5E8E2] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              На сайт
            </Link>
            <h1 className="font-display text-sm font-bold sm:text-base">
              Управление клиникой · {content.brand_name}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <motion.button
              type="button"
              whileTap={{ y: 1.5, scale: 0.96 }}
              onClick={() => void loadAllData()}
              disabled={loadingData}
              className="tactile-key-spruce inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-[#D5E8E2] hover:text-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              Обновить
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ y: 1.5, scale: 0.96 }}
              onClick={() => void handleLogout()}
              className="tactile-key-spruce inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Выйти
            </motion.button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            role="status"
            className="tactile-spruce-console fixed right-5 bottom-5 z-50 rounded-2xl px-4 py-3 text-xs font-semibold text-white"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Тактильный лоток вкладок с пружинным ползунком */}
        <div className="tactile-well flex flex-wrap gap-1.5 rounded-2xl p-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                data-testid={`admin-tab-${tab.id}`}
                className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold sm:text-sm ${
                  active
                    ? "text-white"
                    : "text-[#223C36] hover:text-[#102420]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-active-tab"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="tactile-key-emerald absolute inset-0 rounded-xl"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{tab.label}</span>
                {tab.id === "feedback" && feedbacks.length > 0 && (
                  <span className="relative z-10 rounded-full bg-[#102824] px-1.5 py-0.5 font-mono text-[10px] text-white">
                    {feedbacks.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Вкладка 1: Контент клиники */}
        {activeTab === "content" && (
          <form
            onSubmit={saveContent}
            className="tactile-card mt-6 rounded-3xl p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#102420]/10 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold">
                  Контент сайта и контакты клиники
                </h2>
                <p className="text-xs text-[#4B645E]">
                  Обновляется на главной странице, в AI-контексте и в Telegram
                  Mini App
                </p>
              </div>
              <motion.button
                type="submit"
                whileTap={{ y: 2, scale: 0.98 }}
                data-testid="save-content-btn"
                className="tactile-key-emerald inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-semibold text-white"
              >
                <Save className="h-4 w-4" />
                Сохранить контент
              </motion.button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="content-brand"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Название клиники
                </label>
                <input
                  id="content-brand"
                  type="text"
                  value={content.brand_name}
                  onChange={(e) =>
                    setContent({ ...content, brand_name: e.target.value })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="content-phone"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Телефон регистратуры (+998)
                </label>
                <input
                  id="content-phone"
                  type="text"
                  value={content.phone}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      phone: formatUzPhone(e.target.value),
                    })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 font-mono text-sm tabular-nums"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="content-hero-title"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Главный заголовок Hero
                </label>
                <input
                  id="content-hero-title"
                  type="text"
                  value={content.hero_title}
                  data-testid="admin-hero-title-input"
                  onChange={(e) =>
                    setContent({ ...content, hero_title: e.target.value })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="content-hero-sub"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Подзаголовок Hero
                </label>
                <textarea
                  id="content-hero-sub"
                  rows={2}
                  value={content.hero_subtitle}
                  onChange={(e) =>
                    setContent({ ...content, hero_subtitle: e.target.value })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="content-promo"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Предложение месяца в шапке
                </label>
                <input
                  id="content-promo"
                  type="text"
                  value={content.promo_banner}
                  onChange={(e) =>
                    setContent({ ...content, promo_banner: e.target.value })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="content-address"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Адрес клиники
                </label>
                <input
                  id="content-address"
                  type="text"
                  value={content.address}
                  onChange={(e) =>
                    setContent({ ...content, address: e.target.value })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="content-hours"
                  className="block text-xs font-semibold text-[#233E38]"
                >
                  Часы приёма
                </label>
                <input
                  id="content-hours"
                  type="text"
                  value={content.work_hours}
                  onChange={(e) =>
                    setContent({ ...content, work_hours: e.target.value })
                  }
                  className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </form>
        )}

        {/* Вкладка 2: Процедуры и цены (UZS) */}
        {activeTab === "services" && (
          <div className="mt-6 space-y-6">
            <form
              onSubmit={createService}
              className="tactile-card rounded-3xl p-6"
            >
              <h2 className="font-display text-base font-bold">
                Добавить процедуру в прайс (цены в сумах)
              </h2>
              <div className="mt-4 grid gap-3 md:grid-cols-4">
                <div className="md:col-span-2">
                  <label
                    htmlFor="new-srv-title"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Название процедуры
                  </label>
                  <input
                    id="new-srv-title"
                    type="text"
                    required
                    placeholder="Например: Фторирование глубокое"
                    value={newService.title}
                    onChange={(e) =>
                      setNewService({ ...newService, title: e.target.value })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-srv-cat"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Направление
                  </label>
                  <select
                    id="new-srv-cat"
                    value={newService.category}
                    onChange={(e) =>
                      setNewService({ ...newService, category: e.target.value })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  >
                    {SERVICE_CATEGORIES.filter((c) => c !== "Все услуги").map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="new-srv-price"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Цена в сумах
                  </label>
                  <input
                    id="new-srv-price"
                    type="number"
                    required
                    min={0}
                    step={5000}
                    value={newService.priceUzs}
                    onChange={(e) =>
                      setNewService({ ...newService, priceUzs: e.target.value })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 font-mono text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label
                    htmlFor="new-srv-desc"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Клиническое описание
                  </label>
                  <input
                    id="new-srv-desc"
                    type="text"
                    required
                    placeholder="Что входит в стоимость визита"
                    value={newService.description}
                    onChange={(e) =>
                      setNewService({
                        ...newService,
                        description: e.target.value,
                      })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-srv-dur"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Длительность (мин)
                  </label>
                  <input
                    id="new-srv-dur"
                    type="number"
                    required
                    min={5}
                    value={newService.durationMin}
                    onChange={(e) =>
                      setNewService({
                        ...newService,
                        durationMin: e.target.value,
                      })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 font-mono text-sm"
                  />
                </div>
                <div className="flex items-end">
                  <motion.button
                    type="submit"
                    whileTap={{ y: 2, scale: 0.98 }}
                    className="tactile-key-emerald inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Добавить
                  </motion.button>
                </div>
              </div>
            </form>

            <div className="tactile-card overflow-hidden rounded-3xl">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="border-b border-[#102420]/10 p-4 last:border-b-0"
                >
                  {editingServiceId === s.id ? (
                    <div className="grid gap-3 md:grid-cols-4">
                      <input
                        type="text"
                        aria-label="Название процедуры"
                        value={editingServiceDraft.title}
                        onChange={(e) =>
                          setEditingServiceDraft({
                            ...editingServiceDraft,
                            title: e.target.value,
                          })
                        }
                        className="tactile-input rounded-xl px-3 py-2 text-sm md:col-span-2"
                      />
                      <input
                        type="number"
                        aria-label="Цена в сумах"
                        value={editingServiceDraft.priceUzs}
                        onChange={(e) =>
                          setEditingServiceDraft({
                            ...editingServiceDraft,
                            priceUzs: e.target.value,
                          })
                        }
                        className="tactile-input rounded-xl px-3 py-2 font-mono text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void saveServiceEdit(s.id)}
                          className="tactile-key-emerald rounded-xl px-3 py-2 text-xs font-semibold text-white"
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingServiceId(null)}
                          className="tactile-key-light rounded-xl px-3 py-2 text-xs font-semibold"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-[#102420]">
                          {s.title}
                        </div>
                        <div className="text-xs text-[#4B645E]">
                          {s.category} · {s.durationMin} мин · {s.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-[#0D8A72] tabular-nums">
                          {formatUzs(s.priceUzs)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingServiceId(s.id);
                            setEditingServiceDraft({
                              title: s.title,
                              category: s.category,
                              description: s.description,
                              priceUzs: String(s.priceUzs),
                              durationMin: String(s.durationMin),
                              isPopular: s.isPopular,
                            });
                          }}
                          className="tactile-key-light rounded-xl p-2"
                          aria-label="Редактировать услугу"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteService(s.id)}
                          className="rounded-xl border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50"
                          aria-label="Удалить услугу"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Вкладка 3: База знаний AI (Q&A) */}
        {activeTab === "qa" && (
          <div className="mt-6 space-y-6">
            <form onSubmit={createQa} className="tactile-card rounded-3xl p-6">
              <h2 className="font-display text-base font-bold">
                Добавить проверенный ответ в базу знаний AI
              </h2>
              <p className="mt-1 text-xs text-[#4B645E]">
                При совпадении вопроса пациента AI-координатор сразу выдаёт этот
                ответ без вызова внешней языковой модели.
              </p>
              <div className="mt-4 grid gap-3">
                <div>
                  <label
                    htmlFor="qa-question-field"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Вопрос пациента
                  </label>
                  <input
                    id="qa-question-field"
                    type="text"
                    required
                    placeholder="Например: Можно ли лечить зубы при беременности?"
                    value={newQa.question}
                    data-testid="admin-qa-question-input"
                    onChange={(e) =>
                      setNewQa({ ...newQa, question: e.target.value })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="qa-answer-field"
                    className="block text-xs font-semibold text-[#233E38]"
                  >
                    Ответ клиники
                  </label>
                  <textarea
                    id="qa-answer-field"
                    rows={3}
                    required
                    placeholder="Точный ответ врача или координатора с ценами в сумах"
                    value={newQa.answer}
                    data-testid="admin-qa-answer-input"
                    onChange={(e) =>
                      setNewQa({ ...newQa, answer: e.target.value })
                    }
                    className="tactile-input mt-1 w-full rounded-2xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <motion.button
                    type="submit"
                    whileTap={{ y: 2, scale: 0.98 }}
                    data-testid="admin-qa-add-btn"
                    className="tactile-key-emerald inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Добавить в базу Q&A
                  </motion.button>
                </div>
              </div>
            </form>

            <div className="space-y-3">
              {qaEntries.map((entry) => (
                <div
                  key={entry.id}
                  data-testid={`admin-qa-item-${entry.id}`}
                  className="tactile-card rounded-3xl p-5"
                >
                  {editingQaId === entry.id ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        aria-label="Вопрос Q&A"
                        value={editingQaDraft.question}
                        onChange={(e) =>
                          setEditingQaDraft({
                            ...editingQaDraft,
                            question: e.target.value,
                          })
                        }
                        className="tactile-input w-full rounded-2xl px-3.5 py-2 text-sm font-semibold"
                      />
                      <textarea
                        rows={3}
                        aria-label="Ответ Q&A"
                        value={editingQaDraft.answer}
                        onChange={(e) =>
                          setEditingQaDraft({
                            ...editingQaDraft,
                            answer: e.target.value,
                          })
                        }
                        className="tactile-input w-full rounded-2xl px-3.5 py-2 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void saveQaEdit(entry.id)}
                          className="tactile-key-emerald inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingQaId(null)}
                          className="tactile-key-light rounded-xl px-3.5 py-2 text-xs font-semibold"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {entry.source === "admin" ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#0D8A72]/14 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0A6F5C]">
                              <Database className="h-3 w-3" />
                              Админка
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#102824]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#102824]">
                              <Sparkles className="h-3 w-3" />
                              Авто от AI
                            </span>
                          )}
                          <span className="font-mono text-[11px] text-[#4B645E]">
                            Ответов: {entry.usageCount}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQaId(entry.id);
                              setEditingQaDraft({
                                question: entry.question,
                                answer: entry.answer,
                              });
                            }}
                            className="tactile-key-light rounded-xl p-1.5"
                            aria-label="Редактировать Q&A"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteQa(entry.id)}
                            className="rounded-xl border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                            aria-label="Удалить Q&A"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3 className="mt-2.5 text-sm font-bold text-[#102420]">
                        {entry.question}
                      </h3>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#3E5852]">
                        {entry.answer}
                      </p>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Вкладка 4: Сообщения чата */}
        {activeTab === "messages" && (
          <div className="mt-6 space-y-3">
            {chatMessages.length === 0 ? (
              <div className="tactile-card rounded-3xl p-10 text-center text-sm text-[#4B645E]">
                Диалогов с AI-координатором пока нет. Отправьте вопрос через
                виджет на главной странице.
              </div>
            ) : (
              chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  data-testid={`admin-chat-msg-${msg.id}`}
                  className="tactile-card rounded-3xl p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-lg px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                          msg.role === "user"
                            ? "bg-[#102824] text-white"
                            : "bg-[#0D8A72]/14 text-[#0A6F5C]"
                        }`}
                      >
                        {msg.role === "user" ? "Пациент" : "Координатор AI"}
                      </span>
                      <span className="font-mono text-[11px] text-[#4B645E]">
                        {msg.sessionId}
                      </span>
                      {msg.isEdited && (
                        <span className="text-[11px] text-[#4B645E]">
                          изменено
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingMsgDraft(msg.content);
                        }}
                        className="tactile-key-light rounded-xl p-1.5"
                        aria-label="Редактировать сообщение"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteMsg(msg.id)}
                        className="rounded-xl border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                        aria-label="Удалить сообщение"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingMsgId === msg.id ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        rows={3}
                        aria-label="Текст сообщения"
                        value={editingMsgDraft}
                        onChange={(e) => setEditingMsgDraft(e.target.value)}
                        className="tactile-input w-full rounded-2xl p-2.5 text-sm"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void saveMsgEdit(msg.id)}
                          className="tactile-key-emerald rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMsgId(null)}
                          className="tactile-key-light rounded-xl px-3 py-1.5 text-xs font-semibold"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-[#102420]">
                      {msg.content}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Вкладка 5: Записи на приём */}
        {activeTab === "feedback" && (
          <div className="mt-6 space-y-3">
            {feedbacks.length === 0 ? (
              <div className="tactile-card rounded-3xl p-10 text-center text-sm text-[#4B645E]">
                Записей с сайта и из Telegram Mini App пока нет.
              </div>
            ) : (
              feedbacks.map((item) => (
                <div
                  key={item.id}
                  data-testid={`admin-feedback-item-${item.id}`}
                  className="tactile-card rounded-3xl p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-[#102420]">
                          {item.name}
                        </span>
                        <span className="font-mono text-sm font-semibold text-[#0D8A72] tabular-nums">
                          {item.phone}
                        </span>
                        <span className="tactile-well rounded-xl px-2.5 py-0.5 text-xs font-medium text-[#1E3934]">
                          {item.treatmentArea}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#0D8A72]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0A6F5C]">
                          <Send className="h-3 w-3" />
                          {item.source === "telegram_mini_app"
                            ? "Telegram Mini App"
                            : "Сайт"}
                        </span>
                        {item.telegramSent && (
                          <span className="rounded-xl bg-[#102824] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#6EE7C8]">
                            Доставлено в TG-бот
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-[#2A453F]">
                        {item.message}
                      </p>
                      {item.selectedServices && (
                        <p className="mt-1 text-xs text-[#4B645E]">
                          План процедур: {item.selectedServices} (
                          {formatUzs(item.estimatedUzs)})
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`status-${item.id}`}
                        className="sr-only"
                      >
                        Статус заявки
                      </label>
                      <select
                        id={`status-${item.id}`}
                        value={item.status}
                        onChange={(e) =>
                          void updateFeedbackStatus(
                            item.id,
                            e.target.value as FeedbackItem["status"]
                          )
                        }
                        className="tactile-input rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        <option value="new">Новая</option>
                        <option value="in_progress">В работе</option>
                        <option value="done">Завершена</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void deleteFeedback(item.id)}
                        className="rounded-xl border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                        aria-label="Удалить заявку"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
