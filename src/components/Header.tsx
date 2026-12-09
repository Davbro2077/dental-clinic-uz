"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useScroll, useSpring, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Phone,
  Menu,
  X,
  ShieldCheck,
  Send,
  Bot,
} from "lucide-react";
import type { SiteContentMap } from "@/lib/types";

interface HeaderProps {
  content: SiteContentMap;
}

const NAV_ITEMS = [
  { href: "#services", label: "Услуги и цены" },
  { href: "#calculator", label: "Калькулятор лечения" },
  { href: "#process", label: "Кабинеты и этапы" },
  { href: "#reviews", label: "Отзывы" },
  { href: "#booking", label: "Запись" },
];

export function Header({ content }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  const cleanPhoneHref = `tel:${content.phone.replace(/[^\d+]/g, "")}`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#102420]/10 bg-[#F4F8F6]/92 text-[#102420] shadow-[0_2px_0_#CFDCD7,0_10px_24px_-14px_rgba(16,40,36,0.18)] backdrop-blur-md">
      <motion.div
        style={{ scaleX }}
        className="h-[3px] w-full origin-left bg-[#0D8A72]"
      />

      {content.promo_banner ? (
        <div className="border-b border-white/10 bg-[#102824] px-4 py-1.5 text-center text-xs font-medium text-[#D9ECE6]">
          <span>{content.promo_banner}</span>
        </div>
      ) : null}

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <motion.div
            whileHover={{ y: -1.5, rotate: -4 }}
            whileTap={{ y: 2, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 26 }}
            className="tactile-key-emerald flex h-10 w-10 items-center justify-center rounded-xl text-white"
          >
            <Sparkles className="h-5 w-5" />
          </motion.div>
          <div>
            <div className="font-display text-sm font-bold tracking-tight text-[#102420] sm:text-base">
              {content.brand_name}
            </div>
            <div className="text-xs font-medium text-[#4B645E]">
              {content.city}
            </div>
          </div>
        </Link>

        <nav
          onMouseLeave={() => setHoveredHref(null)}
          className="tactile-well hidden items-center gap-1 rounded-2xl px-1.5 py-1 xl:flex"
          aria-label="Основная навигация"
        >
          {NAV_ITEMS.map((item) => {
            const isHovered = hoveredHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onMouseEnter={() => setHoveredHref(item.href)}
                className="relative rounded-xl px-3.5 py-1.5 text-xs font-semibold text-[#1E3833] transition-colors hover:text-[#102420]"
              >
                {isHovered && (
                  <motion.span
                    layoutId="header-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_0_#C9D7D2,0_4px_10px_rgba(16,40,36,0.08)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <motion.button
            type="button"
            whileHover={{ y: -1.5 }}
            whileTap={{ y: 2.5, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            onClick={() =>
              window.dispatchEvent(new CustomEvent("oris:open-ai-chat"))
            }
            className="tactile-key-emerald flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>AI-координатор</span>
          </motion.button>

          <motion.a
            href={cleanPhoneHref}
            whileHover={{ y: -1.5 }}
            whileTap={{ y: 2, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            className="tactile-key-light flex items-center gap-2 rounded-xl px-3.5 py-2 font-mono text-xs font-semibold text-[#102420] tabular-nums"
          >
            <Phone className="h-3.5 w-3.5 text-[#0D8A72]" />
            <span>{content.phone}</span>
          </motion.a>

          <Link
            href="/tg"
            className="tactile-key-light flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#1E3833] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            title="Открыть Telegram Mini App"
          >
            <Send className="h-3.5 w-3.5 text-[#0D8A72]" />
            <span>Mini App</span>
          </Link>

          <Link
            href="/admin"
            className="tactile-key-light flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#1E3833] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#0D8A72]" />
            <span>Админка</span>
          </Link>
        </div>

        <motion.button
          type="button"
          whileTap={{ y: 2, scale: 0.95 }}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="tactile-key-light flex h-10 w-10 items-center justify-center rounded-xl text-[#102420] xl:hidden"
          aria-label="Открыть меню"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </motion.button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="overflow-hidden border-t border-[#102420]/10 bg-[#EAF1EE] xl:hidden"
          >
            <div className="flex flex-col gap-2 px-4 py-4">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="tactile-key-light rounded-xl px-4 py-2.5 text-sm font-semibold text-[#102420]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/tg"
                  onClick={() => setMobileOpen(false)}
                  className="tactile-key-light flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#102420]"
                >
                  <Send className="h-3.5 w-3.5 text-[#0D8A72]" />
                  <span>Telegram Mini App</span>
                </Link>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="tactile-key-light flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#102420]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0D8A72]" />
                  <span>Админка</span>
                </Link>
              </div>
              <a
                href={cleanPhoneHref}
                className="tactile-key-emerald mt-1 flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-mono text-sm font-semibold text-white tabular-nums"
              >
                <Phone className="h-4 w-4" />
                <span>{content.phone}</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
