"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth/client";
import { Sparkles } from "lucide-react";
import {
  AuthFormCard,
  AuthHeading,
  OrDivider,
  SubmitButton,
  fieldInputClass,
  fieldLabelClass,
} from "@/components/ui/sign-in-flow";

/**
 * Acceso de prueba OPCIONAL para entornos de evaluación: solo existe si el
 * despliegue define NEXT_PUBLIC_DEMO_EMAIL y NEXT_PUBLIC_DEMO_PASSWORD, y se
 * apaga con NEXT_PUBLIC_DEMO_LOGIN=off. Sin esas variables el formulario
 * arranca vacío: ninguna credencial viaja en el código ni en el bundle.
 */
const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "";
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";
const DEMO_LOGIN =
  process.env.NEXT_PUBLIC_DEMO_LOGIN !== "off" &&
  DEMO_EMAIL.length > 0 &&
  DEMO_PASSWORD.length > 0;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_LOGIN ? DEMO_EMAIL : "");
  const [password, setPassword] = useState(DEMO_LOGIN ? DEMO_PASSWORD : "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submitLogin(em: string, pw: string) {
    setError(null);
    setLoading(true);
    const { error: err } = await signIn.email({ email: em, password: pw });
    setLoading(false);
    if (err) {
      setError(
        err.status === 429
          ? "Demasiados intentos. Espera unos minutos."
          : "Correo o contraseña incorrectos."
      );
      return;
    }
    // A la raíz, no a la Bandeja: ahí se decide si toca la guía de inicio
    // (#86) o la Bandeja de siempre.
    router.push("/");
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitLogin(email, password);
  }

  return (
    <AuthFormCard>
      <AuthHeading
        title="Bienvenido de nuevo"
        subtitle="Entra para atender tu bandeja de WhatsApp"
      />

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={fieldLabelClass()}>
            Correo
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={fieldInputClass}
          />
        </div>

        <div>
          <label htmlFor="password" className={fieldLabelClass()}>
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={fieldInputClass}
          />
        </div>

        {error && (
          <p
            className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger-text"
            role="alert"
          >
            {error}
          </p>
        )}

        <SubmitButton loading={loading} label="Entrar" />
      </form>

      {DEMO_LOGIN && (
        <>
          <div className="my-5">
            <OrDivider />
          </div>

          <button
            type="button"
            onClick={() => submitLogin(DEMO_EMAIL, DEMO_PASSWORD)}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-border-strong bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-wait disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-brand-ink" aria-hidden />
            Entrar con la cuenta de prueba
          </button>
          <p className="mt-2 text-center font-mono text-[11px] text-text-3">
            {DEMO_EMAIL}
          </p>
        </>
      )}

      <p className="mt-6 text-center text-sm text-text-2">
        ¿Primera vez aquí?{" "}
        <Link
          href="/register"
          className="font-medium text-brand-ink underline-offset-4 transition-colors hover:underline"
        >
          Crear la cuenta inicial
        </Link>
      </p>
    </AuthFormCard>
  );
}
