import { isOboroName } from "@/lib/brand";
import { DEFAULT_BRANDING } from "@/lib/branding";
import { getBranding } from "@/server/branding";
import { enabledChannels } from "@/server/channels/enabled";
import { productName } from "@/lib/channels";
import { BrandLogo } from "@/components/brand-mark";
import { AuthShell } from "@/components/ui/sign-in-flow";

/**
 * Pantalla de entrada con el lenguaje de la app: papel frío, rejilla
 * difuminada y resplandores del acento (AuthShell). Con la marca OboroCRM
 * se remata con el titular de la landing; una instancia white-label ve su
 * nombre y una descripción neutra. (La lógica de marca es la de siempre.)
 */
export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const branding = await getBranding().catch(() => DEFAULT_BRANDING);
  const oboro = isOboroName(branding.name);
  return (
    <AuthShell>
      <div className="mb-7 flex flex-col items-center gap-3 text-center">
        {/* Sobre el papel del fondo, el wordmark hereda la tinta del tema. */}
        <BrandLogo branding={branding} size="lg" />
        {oboro ? (
          <p className="text-[15px] font-medium leading-tight tracking-[-0.01em] text-text-2">
            El CRM{" "}
            <span
              className="bg-clip-text font-semibold text-transparent"
              style={{
                // El degradado de la marca: del azul al púrpura de los pétalos.
                backgroundImage:
                  "linear-gradient(92deg, #4577f5 12%, #7e35ff 88%)",
              }}
            >
              que es tuyo.
            </span>
          </p>
        ) : (
          <div>
            <h1 className="sr-only">{branding.name}</h1>
            <p className="text-sm text-text-2">
              {productName([...enabledChannels()])} con agente de IA
            </p>
          </div>
        )}
      </div>
      {children}
    </AuthShell>
  );
}
