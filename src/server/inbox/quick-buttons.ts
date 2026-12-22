/**
 * 030 — Botones de respuesta rápida del agente (quick replies de Meta).
 *
 * La Cloud API permite 1–3 botones por mensaje interactivo, con etiquetas de
 * hasta 20 caracteres, SOLO por WhatsApp y dentro de la ventana de 24 h
 * (salen como mensajes de servicio). En los demás canales no existen: el
 * remitente los degrada a texto para que las opciones no se pierdan.
 *
 * Este módulo es el único que conoce esas reglas. El modelo recibe la guía en
 * el prompt, pero nadie confía en que la respete: aquí se recorta lo que
 * sobre y se descarta lo que no sirva. Un botón que no pasa el filtro JAMÁS
 * tumba el envío — el mensaje sale sin él.
 */

/** Máximo de botones por mensaje (límite de la Cloud API). */
export const MAX_QUICK_BUTTONS = 3;

/** Caracteres por etiqueta de botón (límite de la Cloud API). */
export const MAX_BUTTON_LABEL_CHARS = 20;

/**
 * El cuerpo de un interactivo admite 1024 caracteres (el texto plano, 4096).
 * Con un cuerpo más largo se degrada a texto: partir la respuesta para que
 * quepan los botones sería peor que no mandarlos.
 */
export const QUICK_BUTTON_BODY_LIMIT = 1024;

/**
 * Normaliza lo que el modelo pidió: recorta espacios, descarta vacíos y
 * repetidos, trunca etiquetas largas y se queda con las primeras
 * `MAX_QUICK_BUTTONS` válidas.
 *
 * Devuelve `null` cuando no queda nada utilizable (sin entrada, array vacío,
 * todo basura): el envío sale como texto plano, igual que si el modelo no
 * hubiera pedido botones.
 */
export function sanitizeQuickButtons(
  input: readonly unknown[] | undefined | null
): string[] | null {
  if (!Array.isArray(input)) return null;
  const vistos = new Set<string>();
  const limpios: string[] = [];
  for (const crudo of input) {
    if (typeof crudo !== "string") continue;
    const label = crudo.trim().slice(0, MAX_BUTTON_LABEL_CHARS).trim();
    if (!label || vistos.has(label)) continue;
    vistos.add(label);
    limpios.push(label);
    if (limpios.length === MAX_QUICK_BUTTONS) break;
  }
  return limpios.length > 0 ? limpios : null;
}

/**
 * Renderiza los botones como una línea de texto, para que el registro del
 * hilo (y el Laboratorio, que lee transcripts) vea las mismas opciones que
 * el cliente tocó. Es la misma forma para el canal degradado y para la
 * bitácora del interactivo: quien lea después no tiene que adivinar.
 */
export function appendButtonsToText(
  text: string,
  buttons: readonly string[]
): string {
  if (!buttons.length) return text;
  return `${text}\n\n${buttons.map((b) => `[${b}]`).join(" ")}`;
}
