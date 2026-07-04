import { getSmsClient } from "@/config/africastalking";
import type { PositionSide, TradingAlert } from "@/lib/types/alert";

export interface SendSmsResult {
  success: boolean;
  recipients: string[];
  providerResponse?: unknown;
  error?: string;
}

function getDefaultRecipient(): string {
  const phone = process.env.MY_PHONE?.trim();
  if (!phone) {
    throw new Error("MY_PHONE is not configured in environment variables.");
  }
  return phone;
}

function formatPositionLine(side: PositionSide): string {
  const isBullish = side === "LONG" || side === "BUY";
  const emoji = isBullish ? "🟢" : "🔴";
  return `Position: ${emoji} ${side}`;
}

export function formatTradingAlertMessage(alert: TradingAlert): string {
  return [
    "🚨 Wallstreet Position Alert 📈📉",
    "",
    `Pair: ${alert.symbol}`,
    "",
    formatPositionLine(alert.side),
    "",
    `Timeframe: ⏳  ${alert.timeframe}`,
    "",
    `Price: ${alert.price}`,
  ].join("\n");
}

export async function sendTradingAlertSms(
  alert: TradingAlert,
  recipient?: string
): Promise<SendSmsResult> {
  const to = recipient ?? getDefaultRecipient();
  const message = formatTradingAlertMessage(alert);

  try {
    const sms = getSmsClient();
    const response = await sms.send({ to: [to], message });

    console.info("[smsService] SMS sent", {
      symbol: alert.symbol,
      side: alert.side,
      to,
      response,
    });

    return {
      success: true,
      recipients: [to],
      providerResponse: response,
    };
  } catch (error) {
    const providerDetails =
      typeof error === "object" &&
      error !== null &&
      "response" in error &&
      typeof (error as { response?: { data?: unknown; status?: number } })
        .response === "object"
        ? (error as { response: { data?: unknown; status?: number } }).response
        : undefined;

    const errorMessage =
      error instanceof Error ? error.message : "Unknown SMS delivery error";

    console.error("[smsService] SMS failed", {
      symbol: alert.symbol,
      to,
      error: errorMessage,
      providerStatus: providerDetails?.status,
      providerResponse: providerDetails?.data,
    });

    return {
      success: false,
      recipients: [to],
      error: errorMessage,
    };
  }
}

/** Future: send to multiple recipients (multi-user support) */
export async function sendTradingAlertSmsBulk(
  alert: TradingAlert,
  recipients: string[]
): Promise<SendSmsResult[]> {
  return Promise.all(
    recipients.map((recipient) => sendTradingAlertSms(alert, recipient))
  );
}
