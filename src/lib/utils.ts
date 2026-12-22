import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Iniciales (máx 2) para el avatar de un contacto. */
export function initials(name: string): string {
  // 028 — La primera letra o cifra de cada palabra. Los nombres de Instagram y
  // Facebook traen emojis («Ana García 🐑», «Vivir con virtud ⚖️»): tomar el
  // primer carácter partía el emoji a la mitad («K�») o lo usaba de inicial.
  const parts = name
    .trim()
    .split(/\s+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0])
    .filter((c): c is string => Boolean(c));
  if (parts.length === 0) return "?";
  const first = parts[0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
  return (first + second).toUpperCase();
}

/* Paleta de los avatares: tonos medios con la MISMA saturación y luminosidad
   (~hsl(h 38% 57%)), para que la lista se lea como un conjunto y no como un
   arcoíris. Legibles con inicial blanca en los dos temas. */
const AVATAR_COLORS = [
  "bg-[#5a7fc4]", // azul sereno
  "bg-[#c48a5a]", // arena
  "bg-[#8f7cc4]", // lavanda
  "bg-[#5aa37e]", // jade
  "bg-[#c47b8b]", // rosa palo
  "bg-[#a89a55]", // oliva suave
  "bg-[#5aa0a8]", // turquesa apagado
  "bg-[#7b88c9]", // índigo niebla
] as const;

/** Color estable por contacto: hash simple del id/teléfono → misma clase siempre. */
export function avatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length] ?? AVATAR_COLORS[0];
}

export function formatPhone(phone: string | null | undefined): string {
  // 003: contactos BSUID pueden no tener teléfono.
  return phone ? `+${phone}` : "Sin teléfono";
}
