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

function normalizeString(value: unknown, field: string): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function parseWebhookPayload(body: unknown): ParsedWebhook {
  if (!isRecord(body)) {
    return {
      success: false,
      error: "Request body must be a JSON object",
      status: 400,
    };
  }

  const symbol = normalizeString(body.symbol, "symbol");
  const price = normalizeString(body.price, "price");
  const side = normalizeSide(body.side);
  const timeframe = normalizeString(body.timeframe, "timeframe");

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
