import type { ParsedWebhook, PositionSide, TradingAlert } from "@/lib/types/alert";

const VALID_SIDES: PositionSide[] = ["LONG", "SHORT", "BUY", "SELL"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeSide(value: unknown): PositionSide | null {
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  return VALID_SIDES.includes(upper as PositionSide) ? (upper as PositionSide) : null;
}

function normalizeString(value: unknown): string | null {
  if (typeof value === "number" && !Number.isNaN(value)) {
    return String(value);
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeSymbol(raw: string): string {
  const trimmed = raw.trim();
  const colonIndex = trimmed.lastIndexOf(":");
  if (colonIndex > 0) {
    return trimmed.slice(colonIndex + 1).trim();
  }
  return trimmed;
}

function normalizePrice(raw: string): string {
  return raw.replace(/,/g, "").trim();
}

function inferSideFromText(text: string): PositionSide {
  const lower = text.toLowerCase();

  if (
    /\b(short|sell|down|below|lower|bear|crossing down|crossed down)\b/.test(
      lower
    )
  ) {
    return "SHORT";
  }

  if (
    /\b(long|buy|up|above|higher|bull|crossing up|crossed up)\b/.test(lower)
  ) {
    return "LONG";
  }

  return "LONG";
}

/** Parses TradingView default alert text, e.g. "BTCUSD Crossing 62,794". */
function parseTradingViewPlainText(text: string): ParsedWebhook | null {
  const trimmed = text.trim();

  const crossingMatch = trimmed.match(
    /^(.+?)\s+(?:Crossing|crossed)\s*(?:(Up|Down|Above|Below)\s+)?([\d][\d,.\s]*)$/i
  );

  if (crossingMatch) {
    const [, rawSymbol, direction, rawPrice] = crossingMatch;
    const side = direction
      ? inferSideFromText(direction)
      : inferSideFromText(trimmed);

    return {
      success: true,
      alert: {
        symbol: normalizeSymbol(rawSymbol),
        price: normalizePrice(rawPrice),
        side,
        timeframe: "Alert",
        receivedAt: new Date().toISOString(),
      },
    };
  }

  const atPriceMatch = trimmed.match(
    /^(.+?)\s+(LONG|SHORT|BUY|SELL)\s+@?\s*([\d][\d,.\s]*)/i
  );

  if (atPriceMatch) {
    const [, rawSymbol, rawSide, rawPrice] = atPriceMatch;
    const side = normalizeSide(rawSide);
    if (!side) return null;

    return {
      success: true,
      alert: {
        symbol: normalizeSymbol(rawSymbol),
        price: normalizePrice(rawPrice),
        side,
        timeframe: "Alert",
        receivedAt: new Date().toISOString(),
      },
    };
  }

  return null;
}

/** TradingView sends the alert message as plain text, not application/json. */
export async function parseWebhookRequest(
  request: Request
): Promise<ParsedWebhook> {
  const raw = await request.text();
  const trimmed = raw.trim();

  if (!trimmed) {
    return { success: false, error: "Empty request body", status: 400 };
  }

  const attempts = [trimmed];
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (jsonMatch && jsonMatch[0] !== trimmed) {
    attempts.push(jsonMatch[0]);
  }

  for (const candidate of attempts) {
    try {
      let parsed: unknown = JSON.parse(candidate);

      if (typeof parsed === "string") {
        parsed = JSON.parse(parsed.trim());
      }

      const result = parseWebhookPayload(parsed);
      if (result.success) {
        return result;
      }
    } catch {
      continue;
    }
  }

  const plainTextResult = parseTradingViewPlainText(trimmed);
  if (plainTextResult) {
    return plainTextResult;
  }

  console.warn("[webhook] Unparseable body preview:", trimmed.slice(0, 200));
  return {
    success: false,
    error:
      "Could not parse alert body. Use JSON in the TradingView message field, or a supported plain-text format like \"BTCUSD Crossing 62794\".",
    status: 400,
  };
}

/** @deprecated Use parseWebhookRequest instead. */
export async function parseRequestBody(
  request: Request
): Promise<{ ok: true; body: unknown } | { ok: false; error: string }> {
  const result = await parseWebhookRequest(request);
  if (!result.success) {
    return { ok: false, error: result.error };
  }
  return { ok: true, body: result.alert };
}

export function parseWebhookPayload(body: unknown): ParsedWebhook {
  if (!isRecord(body)) {
    return {
      success: false,
      error: "Request body must be a JSON object",
      status: 400,
    };
  }

  const symbol = normalizeString(body.symbol);
  const price = normalizeString(body.price);
  const side = normalizeSide(body.side);
  const timeframe = normalizeString(body.timeframe);

  const missing: string[] = [];
  if (!symbol) missing.push("symbol");
  if (!price) missing.push("price");
  if (!side) missing.push("side (LONG, SHORT, BUY, or SELL)");
  if (!timeframe) missing.push("timeframe");

  if (missing.length > 0) {
    return {
      success: false,
      error: `Missing or invalid fields: ${missing.join(", ")}`,
      status: 400,
    };
  }

  const alert: TradingAlert = {
    symbol: symbol!,
    price: price!,
    side: side!,
    timeframe: timeframe!,
    receivedAt: new Date().toISOString(),
  };

  return { success: true, alert };
}

export function formatAlertLog(alert: TradingAlert): string {
  return `[Wallstreet Alert] ${alert.symbol} | ${alert.side} | ${alert.timeframe} | ${alert.price} | ${alert.receivedAt}`;
}
