"use client";

/**
 * Escenografía de las pantallas de entrada (login/registro).
 *
 * El mismo lenguaje de la app: papel frío, rejilla difuminada y dos
 * resplandores suaves del acento (ver .brand-grid / .brand-glow en
 * globals.css), con el formulario sobre una tarjeta blanca elevada.
 * La tipografía y los controles siguen los tokens del tema, así que la
 * pantalla respeta el tema claro/oscuro y el acento white-label sin
 * trabajo extra.
 */

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Shell y bloques del formulario                                      */
/* ------------------------------------------------------------------ */

/**
 * El fondo de las pantallas de entrada: papel frío del tema, la rejilla
 * difuminada de la marca y dos resplandores que flotan detrás del
 * formulario. Todo con `pointer-events: none`: es escenografía.
 */
export function AuthShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex min-h-dvh flex-col bg-subtle text-foreground",
        className
      )}
    >
      <div className="absolute inset-0 overflow-hidden" aria-hidden>
        <div className="brand-grid absolute inset-0" />
        <div className="brand-glow brand-glow-a" />
        <div className="brand-glow brand-glow-b" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-12 sm:py-16">
        {children}
      </div>

      {/* Micro-copy de confianza: discreto, anclado al pie. */}
      <footer className="relative z-10 pb-6 text-center text-xs text-text-3">
        Conexión cifrada · Tus datos quedan en esta instancia
      </footer>
    </div>
  );
}

/** Contenedor del paso (título + formulario) con entrada suave. */
export function AuthFormCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={cn(
        "w-full max-w-[400px] rounded-lg border bg-card p-6 shadow-md sm:p-8",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

/** Titular sereno + subtítulo, con la jerarquía de la app. */
export function AuthHeading({
  title,
  subtitle,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">
        {title}
      </h1>
      {subtitle ? (
        <p className="text-sm leading-relaxed text-text-2">{subtitle}</p>
      ) : null}
    </div>
  );
}

/** Etiqueta visible de campo, como el resto del CRM. */
export function fieldLabelClass() {
  return "mb-1.5 block text-[13px] font-medium text-text-2";
}

/** Clase compartida de los campos: borde, relleno cómodo y foco con anillo. */
export const fieldInputClass =
  "w-full rounded-md border border-input bg-card px-3.5 py-2.5 text-sm text-foreground shadow-sm transition-colors placeholder:text-text-4 focus:border-brand focus:outline-none focus:ring-2 focus:ring-ring/40";

/**
 * Botón primario de ancho completo: la acción se ve y se invita al clic.
 * Mientras viaja la petición, la flecha cede su sitio a un spinner.
 */
export function SubmitButton({
  loading,
  label,
}: {
  loading: boolean;
  label: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="group flex w-full items-center justify-center gap-2 rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-brand-fg shadow-sm transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-wait disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <>
          {label}
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden
          />
        </>
      )}
    </button>
  );
}

/** Divisor discreto "o" entre la entrada con credenciales y la de prueba. */
export function OrDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-text-3">
        o
      </span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
