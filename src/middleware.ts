import { NextResponse, type NextRequest } from "next/server";

/**
 * Los componentes de servidor (layouts y páginas) no conocen el pathname del
 * request. Este middleware solo lo copia a un header, para que el registro de
 * actividad en el layout del grupo `(app)` sepa QUÉ pantalla se visitó.
 * No toca la respuesta, no accede a la BD, no llama a nada: un header y listo.
 */
export function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-pathname", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Solo navegación de la app: fuera estáticos, adjuntos, API y el bundle.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|api/|oboro-crm.bundle|media/).*)",
  ],
};
