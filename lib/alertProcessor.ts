import { sendTradingAlertSms } from "@/lib/smsService";
import type {
  NotificationResult,
  TradingAlert,
} from "@/lib/types/alert";

/**
 * Central alert dispatcher. SMS is active today; other channels are stubbed
 * for future Telegram, WhatsApp, multi-user, and alert-history integrations.
 */
export async function dispatchAlertNotifications(
  alert: TradingAlert
): Promise<NotificationResult[]> {
  const results: NotificationResult[] = [];

  const smsResult = await sendTradingAlertSms(alert);
  results.push({
    channel: "sms",
    success: smsResult.success,
    error: smsResult.error,
  });

  // Future: Telegram
  // results.push(await sendTelegramNotification(alert));

  // Future: WhatsApp
  // results.push(await sendWhatsAppNotification(alert));

  // Future: persist to database
  // await saveAlertHistory(alert, results);

  return results;
}

export function logAlertReceived(alert: TradingAlert): void {
  console.info("[alertProcessor] Alert received", {
    symbol: alert.symbol,
    side: alert.side,
    timeframe: alert.timeframe,
    price: alert.price,
    receivedAt: alert.receivedAt,
  });
}

export function logNotificationResults(
  alert: TradingAlert,
  results: NotificationResult[]
): void {
  console.info("[alertProcessor] Notification dispatch complete", {
    symbol: alert.symbol,
    results,
  });
}
