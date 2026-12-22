import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * 030 — Botones de respuesta rápida del agente.
 *
 * Cuatro contratos:
 * 1. El sanitizador recorta lo que la Cloud API admite (1–3, ≤20) y nunca
 *    tumba el envío: lo que no sirve, se descarta.
 * 2. El esquema de acción acepta `buttons` en reply/update_lead/move_stage
 *    (indulgente: el recorte fino lo hace el remitente) y sobrevive a la
 *    degradación.
 * 3. El prompt del agente documenta los botones con sus límites y cuándo NO
 *    usarlos.
 * 4. `sendText` arma el interactivo correcto por WhatsApp, degrada a texto
 *    cuando el cuerpo no cabe (1024) o el canal no es WhatsApp, y la
 *    bitácora guarda las opciones que se ofrecieron.
 */

const graphRequest = vi.fn();

vi.mock("@/lib/meta/client", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/meta/client")>();
  return { ...original, graphRequest };
});

vi.mock("@/server/whatsapp/credentials", () => ({
  getCredentialsByOrg: async () => ({
    organizationId: "org_1",
    phoneNumberId: "123456",
    token: "tok",
    status: "ok",
  }),
  markReconnectRequired: async () => {},
}));

vi.mock("@/server/channels/enabled", () => ({
  isChannelEnabled: () => true,
}));

vi.mock("@/server/instagram/credentials", () => ({
  getInstagramCredentialsByOrg: async () => ({
    organizationId: "org_1",
    status: "ok",
  }),
  markInstagramReconnectRequired: async () => {},
}));

vi.mock("@/server/instagram/send", () => ({
  sendInstagramText: vi.fn(async () => ({ platformMessageId: "ig_mid" })),
}));

vi.mock("@/server/inbox/ingest", () => ({
  serializeMessage: (m: unknown) => m,
}));

// BD simulada: cola de resultados de select + capturas de insert.
const selectQueue: unknown[][] = [];
const inserts: Record<string, unknown>[] = [];

function chainOf(values: unknown) {
  return {
    onConflictDoNothing: () => chainOf(values),
    returning: () => Promise.resolve([values]),
  };
}

function thenableChain(rows: unknown[]) {
  const chain: Record<string, unknown> = {};
  for (const m of ["from", "innerJoin", "where", "orderBy", "limit"]) {
    chain[m] = () => chain;
  }
  (chain as { then: unknown }).then = (resolve: (v: unknown) => void) =>
    Promise.resolve(rows).then(resolve);
  return chain;
}

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => thenableChain(selectQueue.shift() ?? []),
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        inserts.push(values);
        return chainOf(values);
      },
    }),
    update: () => ({
      set: () => ({
        where: () => ({
          returning: () => Promise.resolve([{ id: "cv_1" }]),
        }),
      }),
    }),
  }),
  schema: new Proxy(
    {},
    {
      get: (_t, tableName) =>
        new Proxy(
          {},
          { get: (_t2, col) => `${String(tableName)}.${String(col)}` }
        ),
    }
  ),
}));

// Los módulos bajo prueba, después de los mocks (top-level await: las
// fábricas de vi.mock ya están registradas para cuando corran).
const {
  sanitizeQuickButtons,
  appendButtonsToText,
  MAX_QUICK_BUTTONS,
  MAX_BUTTON_LABEL_CHARS,
} = await import("@/server/inbox/quick-buttons");
const { agentActionSchema, degradeAction } = await import("@/server/ai/actions");
const { buildAgentSystemPrompt } = await import("@/server/ai/prompts");
const { sendInstagramText } = await import("@/server/instagram/send");

function conversacion(extra: Record<string, unknown> = {}) {
  return {
    id: "cv_1",
    organizationId: "org_1",
    contactId: "ct_1",
    channel: "whatsapp",
    isTest: false,
    lastInboundAt: new Date(),
    ...extra,
  };
}

function encolarWhatsApp(conv: Record<string, unknown> = conversacion()) {
  selectQueue.push([
    {
      conversation: conv,
      contact: {
        id: "ct_1",
        phone: "595981234567",
        waUserId: null,
        waIdentity: "595981234567",
      },
    },
  ]);
}

describe("sanitizeQuickButtons", () => {
  it("sin entrada, null o vacío → null (envío de texto normal)", () => {
    expect(sanitizeQuickButtons(undefined)).toBeNull();
    expect(sanitizeQuickButtons(null)).toBeNull();
    expect(sanitizeQuickButtons([])).toBeNull();
    expect(sanitizeQuickButtons(["   ", ""])).toBeNull();
    expect(sanitizeQuickButtons([42, null, {}])).toBeNull();
  });

  it("recorta espacios y repetidos, y se queda con los primeros 3", () => {
    expect(
      sanitizeQuickButtons([" Sí ", "", "Sí", "No", "Tal vez", "Otro"])
    ).toEqual(["Sí", "No", "Tal vez"]);
  });

  it("etiquetas de más de 20 caracteres se truncan, no se pierden", () => {
    expect(sanitizeQuickButtons(["Veinticuatro caracteres exactos ya"])).toEqual([
      "Veinticuatro caracte",
    ]);
  });

  it("los límites exportados son los de la Cloud API", () => {
    expect(MAX_QUICK_BUTTONS).toBe(3);
    expect(MAX_BUTTON_LABEL_CHARS).toBe(20);
  });
});

describe("appendButtonsToText", () => {
  it("pega las opciones como línea de chips tras el texto", () => {
    expect(appendButtonsToText("Elegí", ["Sí", "No"])).toBe("Elegí\n\n[Sí] [No]");
  });

  it("sin botones, el texto queda igual", () => {
    expect(appendButtonsToText("Hola", [])).toBe("Hola");
  });
});

describe("esquema de acción del agente (030)", () => {
  it("reply/update_lead/move_stage aceptan buttons, con y sin agenda", () => {
    for (const agenda of [false, true]) {
      expect(
        agentActionSchema(agenda).parse({
          action: "reply",
          text: "¿Confirmo?",
          buttons: ["Sí", "No"],
        })
      ).toMatchObject({ buttons: ["Sí", "No"] });
      expect(
        agentActionSchema(agenda).parse({
          action: "update_lead",
          note: "preguntó precio",
          reply: "te paso el link",
          buttons: ["Ok"],
        })
      ).toMatchObject({ buttons: ["Ok"] });
      expect(
        agentActionSchema(agenda).parse({
          action: "move_stage",
          stage: "Interesado",
          reply: "anotado",
          buttons: ["Perfecto"],
        })
      ).toMatchObject({ buttons: ["Perfecto"] });
    }
  });

  it("el esquema es indulgente: vacío pasa, 11 botones no", () => {
    expect(
      agentActionSchema(false).parse({
        action: "reply",
        text: "hola",
        buttons: [],
      })
    ).toMatchObject({ buttons: [] });
    expect(() =>
      agentActionSchema(false).parse({
        action: "reply",
        text: "hola",
        buttons: Array.from({ length: 11 }, (_, i) => `b${i}`),
      })
    ).toThrow();
  });

  it("los botones sobreviven a la degradación de move_stage", () => {
    expect(
      degradeAction({
        action: "move_stage",
        stage: "Etapa Inexistente",
        reply: "igual te respondo",
        buttons: ["Sí", "No"],
      })
    ).toEqual({
      action: "reply",
      text: "igual te respondo",
      buttons: ["Sí", "No"],
    });
  });
});

describe("prompt del agente (030)", () => {
  const profile = {
    name: "Sofía",
    tone: null,
    instructions: null,
    escalationRules: null,
    greeting: null,
  } as unknown as Parameters<typeof buildAgentSystemPrompt>[0]["profile"];

  const p = buildAgentSystemPrompt({
    profile,
    kb: [],
    stages: [{ name: "Nuevo" }],
    agenda: false,
  });

  it("documenta los botones con su límite (1–3, ≤20)", () => {
    expect(p).toMatch(/buttons.*1 a 3/);
    expect(p).toMatch(/20 caracteres o menos/);
  });

  it("dice cuándo NO usarlos", () => {
    expect(p).toMatch(/No los mandes en cada mensaje/);
  });

  it("la línea simple de reply sigue primera (la busca agent-prompt.test.ts)", () => {
    const linea = p
      .split("\n")
      .find((l) => l.startsWith('- {"action":"reply"'));
    expect(linea).toBe(
      '- {"action":"reply","text":"..."} — responder al cliente.'
    );
  });
});

describe("sendText con botones (payload y bitácora)", () => {
  let sendText: typeof import("@/server/inbox/send").sendText;

  beforeEach(async () => {
    ({ sendText } = await import("@/server/inbox/send"));
    graphRequest.mockReset();
    vi.mocked(sendInstagramText).mockClear();
    selectQueue.length = 0;
    inserts.length = 0;
    graphRequest.mockResolvedValue({ messages: [{ id: "wamid.TEST" }] });
  });

  it("WhatsApp con botones → interactivo con quick replies; bitácora con chips", async () => {
    encolarWhatsApp();
    await sendText({
      conversationId: "cv_1",
      organizationId: "org_1",
      text: "¿Te confirmo el turno?",
      aiGenerated: true,
      buttons: ["Sí", "No", "Cambiá el horario"],
    });

    expect(graphRequest).toHaveBeenCalledTimes(1);
    const body = graphRequest.mock.calls[0]![1]!.body as Record<string, unknown>;
    expect(body.type).toBe("interactive");
    expect(body.interactive).toEqual({
      type: "button",
      body: { text: "¿Te confirmo el turno?" },
      action: {
        buttons: [
          { type: "reply", reply: { id: "Sí", title: "Sí" } },
          { type: "reply", reply: { id: "No", title: "No" } },
          {
            type: "reply",
            reply: { id: "Cambiá el horario", title: "Cambiá el horario" },
          },
        ],
      },
    });
    // La bitácora guarda las opciones: quien lea el hilo después sabe a qué
    // respondió el «Sí» del cliente.
    expect(inserts[0]).toMatchObject({
      type: "text",
      text: "¿Te confirmo el turno?\n\n[Sí] [No] [Cambiá el horario]",
      origin: "ai",
    });
  });

  it("sin botones → texto plano, como siempre (regresión)", async () => {
    encolarWhatsApp();
    await sendText({
      conversationId: "cv_1",
      organizationId: "org_1",
      text: "Hola!",
    });

    const body = graphRequest.mock.calls[0]![1]!.body as Record<string, unknown>;
    expect(body.type).toBe("text");
    expect(body.text).toEqual({ body: "Hola!" });
    expect(inserts[0]).toMatchObject({ text: "Hola!" });
  });

  it("cuerpo de más de 1024 → degrada a texto con las opciones pegadas", async () => {
    encolarWhatsApp();
    const largo = "a".repeat(1100);
    await sendText({
      conversationId: "cv_1",
      organizationId: "org_1",
      text: largo,
      aiGenerated: true,
      buttons: ["Sí", "No"],
    });

    const body = graphRequest.mock.calls[0]![1]!.body as Record<string, unknown>;
    expect(body.type).toBe("text");
    expect((body.text as { body: string }).body).toBe(`${largo}\n\n[Sí] [No]`);
    expect(inserts[0]).toMatchObject({ text: `${largo}\n\n[Sí] [No]` });
  });

  it("botones inservibles → se ignoran y sale texto normal", async () => {
    encolarWhatsApp();
    await sendText({
      conversationId: "cv_1",
      organizationId: "org_1",
      text: "¿Todo bien?",
      aiGenerated: true,
      buttons: ["   ", ""],
    });

    const body = graphRequest.mock.calls[0]![1]!.body as Record<string, unknown>;
    expect(body.type).toBe("text");
    expect((body.text as { body: string }).body).toBe("¿Todo bien?");
    expect(inserts[0]).toMatchObject({ text: "¿Todo bien?" });
  });

  it("Instagram no tiene botones: las opciones salen como texto", async () => {
    encolarWhatsApp(
      conversacion({ channel: "instagram", channelThreadRef: "ig_thread" })
    );
    await sendText({
      conversationId: "cv_1",
      organizationId: "org_1",
      text: "Elegí",
      aiGenerated: true,
      buttons: ["Sí", "No"],
    });

    expect(graphRequest).not.toHaveBeenCalled();
    expect(sendInstagramText).toHaveBeenCalledTimes(1);
    expect(sendInstagramText).toHaveBeenCalledWith(
      expect.objectContaining({ text: "Elegí\n\n[Sí] [No]" })
    );
    expect(inserts[0]).toMatchObject({ text: "Elegí\n\n[Sí] [No]" });
  });
});
