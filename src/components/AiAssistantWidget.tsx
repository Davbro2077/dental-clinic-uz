"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Bot,
  X,
  Send,
  Pencil,
  Trash2,
  Check,
  Database,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import type { ChatMessageItem } from "@/lib/types";

const QUICK_QUESTIONS = [
  "Сколько стоит профессиональная чистка зубов AirFlow?",
  "Где находится клиника и какой у вас график работы?",
  "Сколько стоит лечение кариеса под микроскопом?",
];

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "server-session";
  const key = "oris_atelier_chat_session_v1";
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const created = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  window.localStorage.setItem(key, created);
  return created;
}

interface AiAssistantWidgetProps {
  defaultOpen?: boolean;
  compact?: boolean;
}

export function AiAssistantWidget({
  defaultOpen = false,
  compact = false,
}: AiAssistantWidgetProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showHint, setShowHint] = useState(!defaultOpen);
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOpenEvent = () => {
      setIsOpen(true);
      setShowHint(false);
    };
    window.addEventListener("oris:open-ai-chat", handleOpenEvent);
    return () => {
      window.removeEventListener("oris:open-ai-chat", handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    const sid = getOrCreateSessionId();
    setSessionId(sid);

    let active = true;
    fetch(`/api/chat?sessionId=${encodeURIComponent(sid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { messages?: ChatMessageItem[] } | null) => {
        if (active && data?.messages) {
          setMessages(data.messages);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading]);

  const sendQuestion = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const sid = sessionId || getOrCreateSessionId();
    if (!sessionId) setSessionId(sid);

    setError(null);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sid,
          message: text,
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(data?.error || "Не удалось получить ответ координатора");
      }

      const data = (await res.json()) as {
        userMessage: ChatMessageItem;
        assistantMessage: ChatMessageItem;
      };

      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Не удалось связаться с координатором. Попробуйте ещё раз."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const startEdit = (msg: ChatMessageItem) => {
    setEditingId(msg.id);
    setEditDraft(msg.content);
  };

  const saveEdit = async (id: number) => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    try {
      const res = await fetch(`/api/chat/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          sessionId,
        }),
      });
      if (!res.ok) throw new Error("Не удалось обновить сообщение");
      const data = (await res.json()) as { message: ChatMessageItem };
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? data.message : m))
      );
      setEditingId(null);
      setEditDraft("");
    } catch {
      setError("Не удалось сохранить изменения сообщения.");
    }
  };

  const deleteMessage = async (id: number) => {
    try {
      const res = await fetch(
        `/api/chat/${id}?sessionId=${encodeURIComponent(sessionId)}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) throw new Error("Не удалось удалить сообщение");
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (editingId === id) {
        setEditingId(null);
        setEditDraft("");
      }
    } catch {
      setError("Не удалось удалить сообщение.");
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        right: compact ? 16 : 24,
        bottom: compact ? 16 : 24,
        zIndex: 9999,
      }}
      className="flex flex-col items-end"
    >
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            aria-label="Чат с AI-координатором стоматологии"
            data-testid="ai-assistant-panel"
            className="tactile-card mb-3 flex h-[540px] max-h-[80vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl text-[#102420] sm:w-[404px]"
          >
            {/* Шапка чата */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#102824] px-4 py-3.5 text-white">
              <div className="flex items-center gap-3">
                <div className="tactile-key-emerald flex h-9 w-9 items-center justify-center rounded-xl text-white">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    AI-координатор клиники
                  </div>
                  <div className="text-[11px] text-[#9DB8B1]">
                    База знаний ORIS и Gemini / Groq
                  </div>
                </div>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(false)}
                aria-label="Закрыть чат"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#CBE0DA] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>

            {/* Лента сообщений */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#EDF2F0] px-4 py-4">
              {messages.length === 0 ? (
                <div className="space-y-3">
                  <div className="tactile-card rounded-2xl p-3.5 text-xs leading-relaxed text-[#243E38]">
                    Подскажу стоимость процедур в узбекских сумах, длительность
                    приёма и подготовку к снимку. Сначала сверяюсь с базой
                    знаний клиники, а новые ответы AI сохраняю в базе.
                  </div>

                  <div className="space-y-2">
                    {QUICK_QUESTIONS.map((q) => (
                      <motion.button
                        key={q}
                        type="button"
                        whileHover={{ y: -1 }}
                        whileTap={{ y: 2, scale: 0.98 }}
                        onClick={() => void sendQuestion(q)}
                        className="tactile-key-light block w-full rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold text-[#102420] hover:text-[#0D8A72]"
                      >
                        {q}
                      </motion.button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const isEditing = editingId === msg.id;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      data-testid={`chat-message-${msg.id}`}
                      className={`group flex flex-col ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13px] ${
                          isUser
                            ? "tactile-key-emerald text-white"
                            : "tactile-card text-[#102420]"
                        }`}
                      >
                        {!isUser && (
                          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold">
                            {msg.source === "admin_kb" ? (
                              <span className="inline-flex items-center gap-1 text-[#0D8A72]">
                                <Database className="h-3 w-3" />
                                Ответ из базы админки
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[#17594B]">
                                <Sparkles className="h-3 w-3" />
                                Ответ AI (сохранён в БД)
                              </span>
                            )}
                          </div>
                        )}

                        {isEditing ? (
                          <div className="space-y-2">
                            <textarea
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              rows={3}
                              data-testid="chat-edit-input"
                              className="w-full rounded-xl border border-[#102420]/20 bg-white p-2 text-xs text-[#102420] focus:border-[#0D8A72] focus:outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="rounded-lg bg-[#DFE7E4] px-2.5 py-1 text-[11px] font-semibold text-[#102420]"
                              >
                                Отмена
                              </button>
                              <button
                                type="button"
                                onClick={() => void saveEdit(msg.id)}
                                data-testid="chat-edit-save"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0D8A72] px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                <Check className="h-3 w-3" />
                                Сохранить
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        )}
                      </div>

                      <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-[#4B645E]">
                        {msg.isEdited && <span>изменено</span>}
                        {!isEditing && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(msg)}
                              aria-label="Редактировать сообщение"
                              data-testid={`edit-msg-${msg.id}`}
                              className="inline-flex items-center gap-0.5 hover:text-[#102420]"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Изм.</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteMessage(msg.id)}
                              aria-label="Удалить сообщение"
                              data-testid={`delete-msg-${msg.id}`}
                              className="inline-flex items-center gap-0.5 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Удал.</span>
                            </button>
                          </>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#4B645E]">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#0D8A72]" />
                  <span
                    className="h-2 w-2 animate-bounce rounded-full bg-[#0D8A72]"
                    style={{ animationDelay: "120ms" }}
                  />
                  <span
                    className="h-2 w-2 animate-bounce rounded-full bg-[#0D8A72]"
                    style={{ animationDelay: "240ms" }}
                  />
                  <span className="ml-1">Проверяю базу клиники...</span>
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Поле ввода */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-[#102420]/10 bg-[#F9FBFA] p-3"
            >
              <div className="flex items-center gap-2">
                <label htmlFor="ai-widget-input" className="sr-only">
                  Ваш вопрос координатору стоматологии
                </label>
                <input
                  id="ai-widget-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Вопрос о лечении, винирах или ценах"
                  data-testid="ai-chat-input"
                  className="tactile-input flex-1 rounded-2xl px-3.5 py-2.5 text-xs text-[#102420] placeholder:text-[#637D76] sm:text-sm"
                />
                <motion.button
                  type="submit"
                  whileTap={{ y: 2, scale: 0.94 }}
                  disabled={loading || !input.trim()}
                  data-testid="ai-chat-send"
                  aria-label="Отправить вопрос"
                  className="tactile-key-emerald flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </motion.button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {!isOpen && showHint && !compact && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="tactile-card mb-2.5 flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-semibold text-[#102420]"
        >
          <span>Спросите цены в сумах у AI-координатора</span>
          <button
            type="button"
            onClick={() => setShowHint(false)}
            aria-label="Скрыть подсказку"
            className="text-[#4B645E] hover:text-[#102420]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}

      <motion.button
        type="button"
        whileHover={{ y: -2, scale: 1.02 }}
        whileTap={{ y: 3, scale: 0.96 }}
        transition={{ type: "spring", stiffness: 500, damping: 26 }}
        onClick={() => {
          setIsOpen((prev) => !prev);
          setShowHint(false);
        }}
        data-testid="ai-assistant-toggle"
        aria-label="Открыть AI-ассистента"
        className="tactile-key-emerald ml-auto flex items-center gap-2.5 rounded-full px-5 py-3.5 text-sm font-bold text-white"
      >
        {isOpen ? (
          <>
            <X className="h-5 w-5" />
            <span className="hidden sm:inline">Свернуть</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-4 w-4" />
            <span>AI-координатор</span>
          </>
        )}
      </motion.button>
    </div>
  );
}
