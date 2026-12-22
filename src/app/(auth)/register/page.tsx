"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth/client";
import {
  AuthFormCard,
  AuthHeading,
  SubmitButton,
  fieldInputClass,
  fieldLabelClass,
} from "@/components/ui/sign-in-flow";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await signUp.email({ name, email, password });
    setLoading(false);
    if (err) {
      if (err.status === 403) {
        setError(
          "El registro está cerrado: esta instancia ya tiene su organización. Pide acceso al propietario."
        );
      } else if (err.status === 429) {
        setError("Demasiados intentos. Espera unos minutos.");
      } else {
        setError(err.message ?? "No se pudo crear la cuenta.");
      }
      return;
    }
    // A la raíz, no a la Bandeja: ahí se decide si toca la guía de inicio
    // (#86) o la Bandeja de siempre.
    router.push("/");
    router.refresh();
  }

  return (
    <AuthFormCard>
      <AuthHeading
        title="Crear cuenta"
        subtitle="El primer registro crea la organización de esta instancia y queda como propietario"
      />

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className={fieldLabelClass()}>
            Tu nombre
          </label>
          <input
            id="name"
            autoComplete="name"
            required
            placeholder="¿Cómo te llamas?"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={fieldInputClass}
          />
        </div>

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
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Mínimo 8 caracteres"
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

        <SubmitButton loading={loading} label="Crear cuenta" />
      </form>

      <p className="mt-6 text-center text-sm text-text-2">
        ¿Ya tienes cuenta?{" "}
        <Link
          href="/login"
          className="font-medium text-brand-ink underline-offset-4 transition-colors hover:underline"
        >
          Inicia sesión
        </Link>
      </p>
    </AuthFormCard>
  );
}
