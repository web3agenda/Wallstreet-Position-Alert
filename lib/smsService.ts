import { getSmsClient } from "@/config/africastalking";
import type { PositionSide, TradingAlert } from "@/lib/types/alert";

export interface SendSmsResult {
  success: boolean;
  recipients: string[];
  providerResponse?: unknown;
  error?: string;
}

function getAlertRecipients(): string[] {
  const phones = [process.env.MY_PHONE, process.env.SECOND_PHONE_NUMBER]
    .map((phone) => phone?.trim().replace(/^"|"$/g, ""))
    .filter((phone): phone is string => Boolean(phone));

  const unique = [...new Set(phones)];

  if (unique.length === 0) {
    throw new Error(
      "No SMS recipients configured. Set MY_PHONE in your environment."
    );
  }

  return unique;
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
  const recipients = recipient ? [recipient] : getAlertRecipients();
  const message = formatTradingAlertMessage(alert);

  try {
    const sms = getSmsClient();
    const response = await sms.send({ to: recipients, message });

    console.info("[smsService] SMS sent", {
      symbol: alert.symbol,
      side: alert.side,
      to: recipients,
      response,
    });

    return {
      success: true,
      recipients,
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
      to: recipients,
      error: errorMessage,
      providerStatus: providerDetails?.status,
      providerResponse: providerDetails?.data,
    });

    return {
      success: false,
      recipients,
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
