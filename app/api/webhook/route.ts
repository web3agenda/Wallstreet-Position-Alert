import { after } from "next/server";
import {
  dispatchAlertNotifications,
  logAlertReceived,
  logNotificationResults,
} from "@/lib/alertProcessor";
import { formatAlertLog, parseRequestBody, parseWebhookPayload } from "@/lib/validators/webhookValidator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEALTH_MESSAGE = "Wallstreet Alert System Running 🚀";

function validateWebhookSecret(request: Request): boolean {
  const configuredSecret = process.env.WEBHOOK_SECRET?.trim();
  if (!configuredSecret) return true;

  const providedSecret = request.headers.get("x-webhook-secret");
  return providedSecret === configuredSecret;
}

export async function GET() {
  return new Response(HEALTH_MESSAGE, {
    status: 200,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  if (!validateWebhookSecret(request)) {
    console.warn("[webhook] Rejected request: invalid x-webhook-secret");
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyResult = await parseRequestBody(request);

  if (!bodyResult.ok) {
    console.warn("[webhook] Rejected request:", bodyResult.error);
    return Response.json({ error: bodyResult.error }, { status: 400 });
  }

  const parsed = parseWebhookPayload(bodyResult.body);

  if (!parsed.success) {
    console.warn("[webhook] Validation failed:", parsed.error);
    return Response.json({ error: parsed.error }, { status: parsed.status });
  }

  const { alert } = parsed;
  logAlertReceived(alert);
  console.info(formatAlertLog(alert));

  // Respond quickly; SMS runs after the response is sent (Vercel-safe).
  after(async () => {
    try {
      const results = await dispatchAlertNotifications(alert);
      logNotificationResults(alert, results);
    } catch (error) {
      console.error("[webhook] Background notification failed", {
        symbol: alert.symbol,
        error: error instanceof Error ? error.message : error,
      });
    }
  });

  const elapsedMs = Date.now() - startedAt;

  return Response.json(
    {
      success: true,
      message: "Alert received and queued for delivery",
      alert: {
        symbol: alert.symbol,
        side: alert.side,
        timeframe: alert.timeframe,
        price: alert.price,
      },
      elapsedMs,
    },
    { status: 200 }
  );
}

export async function PUT() {
  return methodNotAllowed();
}

export async function PATCH() {
  return methodNotAllowed();
}

export async function DELETE() {
  return methodNotAllowed();
}

function methodNotAllowed() {
  return Response.json({ error: "Method not allowed" }, { status: 405 });
}
