/**
 * La marca OboroCRM — dos pétalos que se persiguen.
 *
 * Vive aquí, sin React, porque la usan dos mundos: los componentes (el trazo
 * del panel lateral y del login) y el servidor (el favicon generado que se
 * sirve como texto). Tener el dibujo en un solo sitio es lo que garantiza que
 * la pestaña y la barra lateral enseñen el MISMO logo.
 *
 * El ícono son dos pétalos creciente (azul arriba-izquierda, púrpura
 * abajo-derecha) separados por una hoja diagonal que sangra al borde del aro
 * por dos aberturas — el giro sutil de ~3.5° le da el dinamismo de rotación
 * característico. La geometría viene del kit de marca vectorizado
 * (`rebrand/brand/`, forense de píxeles del board oficial) y la "profundidad
 * gel" se reproduce con gradientes radiales cuyos centros de luz viven FUERA
 * del ícono: es lo que la hace reconocible y NO se recalcula con el acento
 * white-label.
 */

/** Pétalo azul (arriba-izquierda), en el viewBox 0 0 512 512 del kit. */
export const BRAND_MARK_BLUE_PATH =
  "M 417.10,80.81 A 238.00,238.00 0 1 0 99.86,435.62 C 100.06,434.01 99.59,430.68 101.06,425.93 C 102.53,421.18 104.91,413.40 108.68,407.13 C 112.45,400.86 118.63,394.63 123.67,388.33 C 128.71,382.02 135.10,375.60 138.90,369.29 C 142.71,362.98 144.02,356.79 146.52,350.49 C 149.02,344.18 152.03,337.75 153.90,331.45 C 155.76,325.14 157.07,318.91 157.71,312.64 C 158.34,306.38 157.71,300.15 157.71,293.84 C 157.71,287.54 157.71,281.11 157.71,274.80 C 157.71,268.50 157.71,259.13 157.71,256.00 C 158.34,252.87 159.61,243.50 161.51,237.20 C 163.42,230.89 166.59,224.47 169.13,218.16 C 171.67,211.85 172.98,205.62 176.75,199.36 C 180.51,193.09 185.47,186.86 191.74,180.55 C 198.01,174.25 203.64,167.82 214.35,161.51 C 225.06,155.21 237.08,149.02 256.00,142.71 C 274.92,136.41 308.36,129.98 327.88,123.67 C 347.39,117.37 361.08,109.27 373.10,104.87 C 385.12,100.47 393.72,99.75 399.99,97.25 C 406.26,94.75 408.12,91.74 410.70,89.88 C 413.28,88.01 414.39,87.58 415.46,86.07 C 416.53,84.56 416.82,81.69 417.10,80.81 Z";

/** Pétalo púrpura (abajo-derecha), en el mismo viewBox. */
export const BRAND_MARK_PURPLE_PATH =
  "M 439.65,104.61 C 437.68,105.93 431.99,109.31 427.84,112.49 C 423.69,115.66 420.10,118.63 414.75,123.67 C 409.39,128.71 401.38,136.41 395.71,142.71 C 390.03,149.02 385.12,155.21 380.71,161.51 C 376.31,167.82 372.46,174.25 369.29,180.55 C 366.11,186.86 364.17,193.09 361.67,199.36 C 359.17,205.62 356.16,211.85 354.29,218.16 C 352.43,224.47 351.12,230.89 350.49,237.20 C 349.85,243.50 350.49,252.87 350.49,256.00 C 349.85,259.13 348.58,268.50 346.68,274.80 C 344.77,281.11 342.20,287.54 339.06,293.84 C 335.93,300.15 332.91,306.38 327.88,312.64 C 322.84,318.91 315.78,325.14 308.84,331.45 C 301.89,337.75 299.44,344.18 286.23,350.49 C 273.02,356.79 239.02,366.15 229.58,369.29 C 222.01,372.46 196.10,382.02 184.12,388.33 C 172.14,394.63 162.74,403.36 157.71,407.13 C 152.67,410.90 155.76,409.67 153.90,410.94 C 152.03,412.21 148.38,413.48 146.52,414.75 C 144.66,416.02 143.98,417.32 142.71,418.55 C 141.44,419.78 140.81,420.89 138.90,422.12 C 137.00,423.35 133.19,424.66 131.29,425.93 C 129.38,427.20 128.75,428.47 127.48,429.74 C 126.21,431.01 124.90,432.28 123.67,433.55 C 122.44,434.82 121.33,435.97 120.10,437.36 C 118.87,438.74 116.96,440.01 116.29,441.88 C 115.63,443.74 116.14,447.43 116.11,448.55 A 238.00,238.00 0 0 0 439.65,104.61 Z";

/** Forma de un gradiente de la marca: se dibuja igual en React y en el SVG plano. */
export type BrandGradient = {
  id: string;
  cx: number;
  cy: number;
  r: number;
  stops: readonly (readonly [number, string])[];
};

/**
 * Gradiente del pétalo azul: la luz entra desde afuera (320°, a ~1.5r del
 * borde). Pares [offset, color] para poder dibujarlo igual en React y en el
 * SVG plano del favicon.
 */
export const BRAND_MARK_BLUE_GRADIENT: BrandGradient = {
  id: "oboro-g-blue",
  cx: 26.52,
  cy: -17.48,
  r: 459.07,
  stops: [
    [0, "#41B3FE"],
    [0.35, "#3087FC"],
    [0.75, "#2768F2"],
    [1, "#1848D7"],
  ],
} as const;

/** Gradiente del pétalo púrpura: luz desde abajo-derecha (145°). */
export const BRAND_MARK_PURPLE_GRADIENT: BrandGradient = {
  id: "oboro-g-purple",
  cx: 460.77,
  cy: 548.44,
  r: 444.3,
  stops: [
    [0, "#7E35FF"],
    [0.35, "#6F49FD"],
    [0.75, "#5D5CFB"],
    [1, "#5059FB"],
  ],
} as const;

/** Fondo del mosaico tipo app-icon (el navy del kit de marca). */
export const BRAND_TILE_BG = "#0A0F1E";

/**
 * ¿Esta instancia se llama OboroCRM? Solo entonces se dibuja el logo: una
 * agencia que rebautizó el CRM para su cliente no debe ver el logo de otro
 * producto en su barra lateral ni en su pestaña. El nombre por defecto es
 * "OboroCRM", así que una instancia sin configurar la ve de inmediato.
 */
export function isOboroName(name: string): boolean {
  return name.trim().toLowerCase() === "oborocrm";
}
