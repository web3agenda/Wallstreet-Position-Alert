export type PositionSide = "LONG" | "SHORT" | "BUY" | "SELL";

export interface TradingAlert {
  symbol: string;
  price: string;
  side: PositionSide;
  timeframe: string;
  receivedAt: string;
}

export interface WebhookValidationResult {
  success: true;
  alert: TradingAlert;
}

export interface WebhookValidationError {
  success: false;
  error: string;
  status: number;
}

export type ParsedWebhook = WebhookValidationResult | WebhookValidationError;

/** Reserved for future multi-channel delivery (Telegram, WhatsApp, etc.) */
export type NotificationChannel = "sms" | "telegram" | "whatsapp";

export interface NotificationResult {
  channel: NotificationChannel;
  success: boolean;
  error?: string;
}
