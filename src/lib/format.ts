export function formatUzs(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${new Intl.NumberFormat("ru-RU").format(safe).replace(/\u00A0/g, " ")} сум`;
}

export function formatUzPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("998")) {
    local = local.slice(3);
  } else if (local.startsWith("8") && local.length > 9) {
    local = local.slice(1);
  }
  local = local.slice(0, 9);

  if (local.length === 0) return "+998 ";
  const p1 = local.slice(0, 2);
  const p2 = local.slice(2, 5);
  const p3 = local.slice(5, 7);
  const p4 = local.slice(7, 9);

  let result = `+998 ${p1}`;
  if (p2) result += ` ${p2}`;
  if (p3) result += ` ${p3}`;
  if (p4) result += ` ${p4}`;
  return result;
}

export const UZ_PHONE_REGEX = /^\+998 \d{2} \d{3} \d{2} \d{2}$/;

export function isValidUzPhone(phone: string): boolean {
  return UZ_PHONE_REGEX.test(phone.trim());
}

export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}
