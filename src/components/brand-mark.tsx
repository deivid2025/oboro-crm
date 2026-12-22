import type { Branding } from "@/lib/branding";
import {
  BRAND_MARK_BLUE_GRADIENT,
  BRAND_MARK_BLUE_PATH,
  BRAND_MARK_PURPLE_GRADIENT,
  BRAND_MARK_PURPLE_PATH,
  BRAND_TILE_BG,
  isOboroName,
} from "@/lib/brand";
import { faviconHref, faviconInitial } from "@/lib/favicon";
import { cn } from "@/lib/utils";

/**
 * Lo que la marca necesita para dibujarse: el nombre, el acento y si hay
 * logo subido (el acento entra en la URL versionada del icono generado).
 */
export type BrandingMark = Pick<Branding, "name" | "accent" | "favicon">;

/**
 * El ícono de la marca: dos pétalos que se persiguen (azul arriba-izquierda,
 * púrpura abajo-derecha) con la profundidad gel de los gradientes radiales.
 * El dibujo es el del kit oficial y NO sigue el acento white-label: es lo que
 * la hace reconocible.
 *
 * Los `id` de los gradientes se repiten entre instancias a propósito: sus
 * definiciones son idénticas (colores de marca fijos), así que todas pintan
 * lo mismo. Es el patrón estándar de los íconos repetidos.
 */
export function BrandMark({
  className,
  blue = BRAND_MARK_BLUE_GRADIENT,
  purple = BRAND_MARK_PURPLE_GRADIENT,
}: {
  className?: string;
  blue?: typeof BRAND_MARK_BLUE_GRADIENT;
  purple?: typeof BRAND_MARK_PURPLE_GRADIENT;
}) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={className}>
      <defs>
        <radialGradient
          id={blue.id}
          gradientUnits="userSpaceOnUse"
          cx={blue.cx}
          cy={blue.cy}
          r={blue.r}
        >
          {blue.stops.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </radialGradient>
        <radialGradient
          id={purple.id}
          gradientUnits="userSpaceOnUse"
          cx={purple.cx}
          cy={purple.cy}
          r={purple.r}
        >
          {purple.stops.map(([offset, color]) => (
            <stop key={offset} offset={offset} stopColor={color} />
          ))}
        </radialGradient>
      </defs>
      <path d={BRAND_MARK_BLUE_PATH} fill={`url(#${blue.id})`} />
      <path d={BRAND_MARK_PURPLE_PATH} fill={`url(#${purple.id})`} />
    </svg>
  );
}

/**
 * Mosaico cuadrado: es el favicon en grande. Con un logo subido lleva el
 * logo (el MISMO archivo y la MISMA URL versionada que la pestaña, así lo
 * que se sube en Ajustes → Marca se ve en los dos sitios). Sin él: el ícono
 * de OboroCRM sobre el navy de la app-icon del kit (los pétalos azul y
 * púrpura necesitan fondo oscuro para brillar), o la inicial del nombre
 * white-label sobre el acento de la instancia.
 */
export function BrandTile({
  branding,
  className,
}: {
  branding: BrandingMark;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "brand-tile flex shrink-0 items-center justify-center overflow-hidden text-brand-fg",
        className
      )}
      aria-hidden
    >
      {branding.favicon ? (
        // Sin next/image a propósito: es un archivo de una ruta propia, ya
        // pequeño; pasarlo por el optimizador sería trabajo para no ahorrar.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={faviconHref(branding)}
          alt=""
          className="h-full w-full object-contain"
        />
      ) : isOboroName(branding.name) ? (
        <span
          className="flex h-full w-full items-center justify-center"
          style={{ background: BRAND_TILE_BG }}
        >
          <BrandMark className="h-[68%] w-[68%]" />
        </span>
      ) : (
        <span className="font-bold leading-none">{faviconInitial(branding.name)}</span>
      )}
    </span>
  );
}

const WORDMARK_SIZE = {
  md: "text-[19px]",
  lg: "text-[27px]",
} as const;

const MARK_SIZE = {
  md: "h-[26px] w-[26px]",
  lg: "h-[36px] w-[36px]",
} as const;

const TILE_SIZE = {
  md: "h-[30px] w-[30px] rounded-[9px] text-[15px]",
  lg: "h-[44px] w-[44px] rounded-[13px] text-[22px]",
} as const;

/**
 * La marca completa, como en el board oficial: el ícono de dos pétalos y el
 * wordmark "OBORO CRM" en Montserrat — OBORO en bold apretado, CRM en medium
 * aireado y azul. Una instancia rebautizada ve en su lugar el mosaico con la
 * inicial y su nombre (white-label). Con logo subido gana el logo, se llame
 * como se llame: quien sube un archivo quiere verlo.
 */
export function BrandLogo({
  branding,
  size = "md",
  className,
}: {
  branding: BrandingMark;
  size?: keyof typeof WORDMARK_SIZE;
  className?: string;
}) {
  if (isOboroName(branding.name) && !branding.favicon) {
    return (
      <span className={cn("flex items-center gap-2 text-foreground", className)}>
        <BrandMark className={cn("shrink-0", MARK_SIZE[size])} />
        {/* `font-brand` es la Montserrat del kit, cargada en el layout raíz. */}
        <span
          className={cn(
            "font-brand flex items-baseline leading-none",
            WORDMARK_SIZE[size]
          )}
        >
          <span className="font-bold tracking-[-0.02em]">OBORO</span>
          {/* CRM azul, como en el board: el degradado de la marca. */}
          <span
            className="ml-[0.35em] bg-clip-text font-medium tracking-[0.12em] text-transparent"
            style={{
              backgroundImage: "linear-gradient(92deg, #4577f5, #2f80f2)",
            }}
          >
            CRM
          </span>
        </span>
      </span>
    );
  }
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <BrandTile branding={branding} className={TILE_SIZE[size]} />
      <span
        className={cn(
          "truncate font-[750] leading-none tracking-tight",
          size === "lg" ? "text-[26px]" : "text-[17px]"
        )}
      >
        {branding.name}
      </span>
    </span>
  );
}
