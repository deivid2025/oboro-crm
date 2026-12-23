import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getSessionOrNull } from "@/lib/auth/session";
import { canConfigure } from "@/lib/auth/roles";
import { getDb, schema } from "@/lib/db";
import { businessTimezone } from "@/server/analytics/period";

export const dynamic = "force-dynamic";

/**
 * #117 — Actividad. Qué usuarios iniciaron sesión (la tabla `session` de
 * Better Auth ya guarda IP y dispositivo) y qué pantallas visitaron con su
 * sesión activa (tabla `activity_log`, alimentada por el layout del grupo app).
 * Solo para quien configura la instancia: un miembro del equipo no necesita —
 * ni debe— ver el rastro de sus compañeros.
 */

/** Rutas conocidas → nombre legible de la pantalla. */
const PANTALLAS: [string, string][] = [
  ["/inbox", "Bandeja"],
  ["/pipeline", "Pipeline"],
  ["/contacts", "Contactos"],
  ["/bookings", "Citas"],
  ["/onboarding", "Guía de inicio"],
  ["/agent", "Agente"],
  ["/lab", "Laboratorio"],
  ["/results", "Resultados"],
  ["/actividad", "Actividad"],
];

/** `/inbox/cv_123` → «Bandeja · chat», `/settings/ai` → «Ajustes · ai», etc. */
function etiquetaPantalla(path: string): string {
  if (path.startsWith("/inbox/")) return "Bandeja · chat de cliente";
  if (path.startsWith("/contacts/")) return "Contactos · ficha";
  if (path.startsWith("/settings/")) {
    const resto = path.slice("/settings/".length);
    return resto ? `Ajustes · ${resto}` : "Ajustes";
  }
  for (const [p, nombre] of PANTALLAS) {
    if (path === p) return nombre;
    if (path.startsWith(`${p}/`)) return `${nombre} · detalle`;
  }
  return path;
}

/** Resumen del dispositivo a partir del user-agent de la sesión. */
function dispositivo(ua: string | null): string {
  if (!ua) return "Dispositivo desconocido";
  const plataforma = /Windows/i.test(ua)
    ? "Windows"
    : /iPhone/i.test(ua)
      ? "iPhone"
      : /iPad/i.test(ua)
        ? "iPad"
        : /Android/i.test(ua)
          ? "Android"
          : /Macintosh|Mac OS/i.test(ua)
            ? "Mac"
            : /Linux/i.test(ua)
              ? "Linux"
              : "Otro";
  const navegador = /Edg\//i.test(ua)
    ? "Edge"
    : /Chrome\//i.test(ua)
      ? "Chrome"
      : /Firefox\//i.test(ua)
        ? "Firefox"
        : /Safari\//i.test(ua)
          ? "Safari"
          : "Otro navegador";
  return `${plataforma} · ${navegador}`;
}

export default async function ActividadPage() {
  // El layout ya manda al login sin sesión; esto es por si la página se
  // resuelve primero.
  const session = await getSessionOrNull();
  if (!session) redirect("/login");
  if (!canConfigure(session.role)) redirect("/inbox");

  const db = getDb();
  const timezone = await businessTimezone(session.organizationId);
  const formato = new Intl.DateTimeFormat("es-PY", {
    timeZone: timezone,
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Últimas sesiones abiertas por usuarios de ESTA organización (la tabla
  // session es global: la membresía la acota al negocio).
  const accesos = await db
    .select({
      id: schema.session.id,
      nombre: schema.user.name,
      email: schema.user.email,
      ip: schema.session.ipAddress,
      agente: schema.session.userAgent,
      creado: schema.session.createdAt,
    })
    .from(schema.session)
    .innerJoin(schema.user, eq(schema.user.id, schema.session.userId))
    .innerJoin(
      schema.member,
      and(
        eq(schema.member.userId, schema.session.userId),
        eq(schema.member.organizationId, session.organizationId)
      )
    )
    .orderBy(desc(schema.session.createdAt))
    .limit(40);

  const navegaciones = await db
    .select({
      id: schema.activityLog.id,
      path: schema.activityLog.path,
      creado: schema.activityLog.createdAt,
      nombre: schema.user.name,
      email: schema.user.email,
    })
    .from(schema.activityLog)
    .innerJoin(schema.user, eq(schema.user.id, schema.activityLog.userId))
    .where(eq(schema.activityLog.organizationId, session.organizationId))
    .orderBy(desc(schema.activityLog.createdAt))
    .limit(120);

  return (
    <div className="flex h-full flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 sm:py-4">
        <div className="min-w-0">
          <h2 className="text-[17px] font-bold tracking-tight">Actividad</h2>
          <p className="text-xs text-text-3">
            Quién entra a tu CRM y qué pantallas mira. Solo lo ven el dueño y
            los administradores.
          </p>
        </div>
      </header>

      <div className="relative min-h-0 flex-1 space-y-4 overflow-y-auto p-3 sm:p-6">
        <section className="overflow-hidden rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h3 className="text-sm font-semibold">Accesos recientes</h3>
            <p className="text-xs text-text-3">
              Sesiones iniciadas por tu equipo, con fecha, IP y dispositivo.
            </p>
          </div>
          {accesos.length === 0 ? (
            <p className="px-4 py-6 text-sm text-text-3">
              Aún no hay sesiones registradas.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-text-3">
                    <th className="px-4 py-2 font-medium">Usuario</th>
                    <th className="px-4 py-2 font-medium">Fecha</th>
                    <th className="px-4 py-2 font-medium">Dispositivo</th>
                    <th className="px-4 py-2 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {accesos.map((a) => (
                    <tr key={a.id} className="border-t">
                      <td className="px-4 py-2.5">
                        <span className="font-medium">{a.nombre}</span>
                        <span className="block text-xs text-text-3">{a.email}</span>
                      </td>
                      <td className="px-4 py-2.5 text-text-2">
                        {formato.format(a.creado)}
                      </td>
                      <td className="px-4 py-2.5 text-text-2">
                        {dispositivo(a.agente)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-text-3">
                        {a.ip ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-lg border bg-card">
          <div className="border-b px-4 py-3">
            <h3 className="text-sm font-semibold">Pantallas visitadas</h3>
            <p className="text-xs text-text-3">
              Las últimas navegaciones con sesión activa, la más nueva primero.
            </p>
          </div>
          {navegaciones.length === 0 ? (
            <p className="px-4 py-6 text-sm text-text-3">
              Aún no hay actividad registrada. Entra a cualquier pantalla y
              vuelve aquí: aparecerá en esta lista.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-text-3">
                    <th className="px-4 py-2 font-medium">Usuario</th>
                    <th className="px-4 py-2 font-medium">Pantalla</th>
                    <th className="px-4 py-2 font-medium">Cuándo</th>
                  </tr>
                </thead>
                <tbody>
                  {navegaciones.map((n) => (
                    <tr key={n.id} className="border-t">
                      <td className="px-4 py-2.5">
                        <span className="font-medium">{n.nombre}</span>
                        <span className="block text-xs text-text-3">{n.email}</span>
                      </td>
                      <td className="px-4 py-2.5 text-text-2">
                        {etiquetaPantalla(n.path)}
                      </td>
                      <td className="px-4 py-2.5 text-text-2">
                        {formato.format(n.creado)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
