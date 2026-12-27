import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const webhookSecret = Deno.env.get("PUSH_WEBHOOK_SECRET");
const expoSendUrl = "https://exp.host/--/api/v2/push/send";
const expoReceiptsUrl = "https://exp.host/--/api/v2/push/getReceipts";
const maxAttempts = 8;

const admin =
  supabaseUrl && serviceKey
    ? createClient(supabaseUrl, serviceKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

type PushDelivery = {
  delivery_id: string;
  notification_id: string;
  user_id: string;
  token: string;
  attempt_count: number;
};

type PushReceipt = {
  delivery_id: string;
  user_id: string;
  token: string | null;
  ticket_id: string;
  receipt_attempt_count: number;
  ticketed_at: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorCode(value: unknown): string {
  if (!isRecord(value)) return "ExpoRequestError";
  const details = isRecord(value.details) ? value.details : null;
  const candidate = details?.error ?? value.error;

  if (
    typeof candidate === "string" &&
    /^[A-Za-z0-9_.-]{1,100}$/.test(candidate)
  ) {
    return candidate;
  }
  return "ExpoRequestError";
}

function isRetryableStatus(status: number) {
  return status === 429 || status >= 500;
}

function backoffSeconds(attempt: number, capSeconds = 300) {
  const base = Math.min(capSeconds, 2 ** Math.max(0, attempt - 1));
  return Math.floor(base / 2 + Math.random() * (base / 2)) + 1;
}

function afterSeconds(seconds: number) {
  return new Date(Date.now() + seconds * 1000).toISOString();
}

function delay(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function postWithRetry(url: string, body: unknown) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      if (attempt === 3) return { response: null, body: null };
      await delay(backoffSeconds(attempt, 8) * 1000);
      continue;
    }

    if (isRetryableStatus(response.status) && attempt < 3) {
      await delay(backoffSeconds(attempt, 8) * 1000);
      continue;
    }

    let responseBody: unknown = null;
    try {
      responseBody = await response.json();
    } catch {
      return { response, body: null };
    }
    return { response, body: responseBody };
  }

  return { response: null, body: null };
}

async function updateDelivery(
  deliveryId: string,
  values: Record<string, unknown>,
) {
  const { error } = await admin!
    .from("push_deliveries")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", deliveryId);

  if (error) throw new Error("Unable to persist push delivery state.");
}

async function removeInvalidToken(token: string | null, userId: string) {
  if (!token) return;
  const { error } = await admin!
    .from("push_tokens")
    .delete()
    .eq("token", token)
    .eq("user_id", userId);

  if (error) throw new Error("Unable to remove invalid push token.");
}

async function queueNotification(notificationId: string) {
  const { data: notification, error: notificationError } = await admin!
    .from("notifications")
    .select("id,user_id")
    .eq("id", notificationId)
    .maybeSingle();

  if (notificationError) {
    throw new Error("Unable to retrieve notification for push delivery.");
  }
  if (!notification) return 0;

  const { data: tokens, error: tokenError } = await admin!
    .from("push_tokens")
    .select("token")
    .eq("user_id", notification.user_id);

  if (tokenError) throw new Error("Unable to retrieve push recipients.");
  if (!tokens?.length) return 0;

  const rows = await Promise.all(
    tokens.map(async ({ token }: { token: string }) => {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(token),
      );
      const tokenHash = Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

      return {
        notification_id: notification.id,
        user_id: notification.user_id,
        token_hash: tokenHash,
        token,
      };
    }),
  );

  const { error } = await admin!.from("push_deliveries").upsert(rows, {
    onConflict: "notification_id,token_hash",
    ignoreDuplicates: true,
  });

  if (error) throw new Error("Unable to enqueue push deliveries.");
  return rows.length;
}

async function retryOrFail(delivery: PushDelivery, errorCode: string) {
  const retry = delivery.attempt_count < maxAttempts;
  await updateDelivery(delivery.delivery_id, {
    status: retry ? "pending" : "failed",
    token: retry ? delivery.token : null,
    next_attempt_at: retry
      ? afterSeconds(backoffSeconds(delivery.attempt_count))
      : new Date().toISOString(),
    locked_at: null,
    last_error_code: errorCode,
  });
}

async function handleTicket(
  delivery: PushDelivery,
  ticket: unknown,
) {
  if (
    isRecord(ticket) &&
    ticket.status === "ok" &&
    typeof ticket.id === "string"
  ) {
    await updateDelivery(delivery.delivery_id, {
      status: "ticketed",
      ticket_id: ticket.id,
      ticketed_at: new Date().toISOString(),
      next_receipt_attempt_at: null,
      receipt_locked_at: null,
      last_error_code: null,
      locked_at: null,
    });
    return;
  }

  const code = getErrorCode(ticket);
  if (code === "DeviceNotRegistered") {
    await updateDelivery(delivery.delivery_id, {
      status: "failed",
      token: null,
      locked_at: null,
      last_error_code: code,
    });
    await removeInvalidToken(delivery.token, delivery.user_id);
    return;
  }

  if (code === "MessageRateExceeded" || code === "ExpoServerError") {
    await retryOrFail(delivery, code);
    return;
  }

  await updateDelivery(delivery.delivery_id, {
    status: "failed",
    token: null,
    locked_at: null,
    last_error_code: code,
  });
}

async function processPushQueue() {
  const { data: deliveries, error } = await admin!.rpc(
    "claim_push_deliveries",
    { p_limit: 100 },
  );
  if (error) throw new Error("Unable to claim queued push deliveries.");
  if (!deliveries?.length) return 0;

  const claimed = deliveries as PushDelivery[];
  for (let start = 0; start < claimed.length; start += 100) {
    const batch = claimed.slice(start, start + 100);
    const messages = batch.map((delivery) => ({
      to: delivery.token,
      sound: "default",
      channelId: "project-updates",
      title: "After Hours update",
      body: "You have a new project update.",
      data: {},
    }));

    const { response, body } = await postWithRetry(expoSendUrl, messages);
    const tickets =
      isRecord(body) && Array.isArray(body.data) ? body.data : null;
    if (!response?.ok || !tickets) {
      const retryable =
        !response ||
        !tickets ||
        isRetryableStatus(response.status);
      const code = retryable ? "ExpoTemporaryFailure" : "ExpoRequestRejected";
      await Promise.all(
        batch.map((delivery) =>
          retryable
            ? retryOrFail(delivery, code)
            : updateDelivery(delivery.delivery_id, {
                status: "failed",
                token: null,
                locked_at: null,
                last_error_code: code,
              }),
        ),
      );
      if (!retryable) {
        console.error("Expo rejected a push batch", response.status);
      }
      continue;
    }

    if (tickets.length !== batch.length) {
      await Promise.all(
        batch.map((delivery) =>
          retryOrFail(delivery, "ExpoTicketCountMismatch"),
        ),
      );
      console.error("Expo returned an unexpected ticket count");
      continue;
    }

    await Promise.all(
      batch.map((delivery, index) =>
        handleTicket(delivery, tickets[index]),
      ),
    );
  }

  return claimed.length;
}

async function releaseReceiptForRetry(
  receipt: PushReceipt,
  errorCode: string,
) {
  const retry = Date.now() - new Date(receipt.ticketed_at).getTime() < 23 * 60 * 60 * 1000;
  await updateDelivery(receipt.delivery_id, {
    status: retry ? "ticketed" : "failed",
    token: retry ? receipt.token : null,
    receipt_locked_at: null,
    receipt_checked_at: retry ? null : new Date().toISOString(),
    next_receipt_attempt_at: retry
      ? afterSeconds(Math.min(900, backoffSeconds(receipt.receipt_attempt_count, 900)))
      : null,
    last_error_code: retry ? errorCode : "ReceiptUnavailable",
  });
}

async function handleReceipt(
  receipt: PushReceipt,
  result: unknown,
) {
  if (!isRecord(result)) {
    await releaseReceiptForRetry(receipt, "ReceiptNotAvailable");
    return;
  }

  if (result.status === "ok") {
    await updateDelivery(receipt.delivery_id, {
      status: "provider_accepted",
      token: null,
      receipt_locked_at: null,
      receipt_checked_at: new Date().toISOString(),
      next_receipt_attempt_at: null,
      last_error_code: null,
    });
    return;
  }

  const code = getErrorCode(result);
  if (code === "DeviceNotRegistered") {
    await updateDelivery(receipt.delivery_id, {
      status: "failed",
      token: null,
      receipt_locked_at: null,
      receipt_checked_at: new Date().toISOString(),
      next_receipt_attempt_at: null,
      last_error_code: code,
    });
    await removeInvalidToken(receipt.token, receipt.user_id);
    return;
  }

  if (code === "MessageRateExceeded") {
    const retry = receipt.receipt_attempt_count < maxAttempts;
    await updateDelivery(receipt.delivery_id, {
      status: retry ? "pending" : "failed",
      token: retry ? receipt.token : null,
      ticket_id: null,
      ticketed_at: null,
      receipt_locked_at: null,
      receipt_checked_at: null,
      next_receipt_attempt_at: null,
      next_attempt_at: retry
        ? afterSeconds(backoffSeconds(receipt.receipt_attempt_count))
        : new Date().toISOString(),
      last_error_code: code,
    });
    return;
  }

  await updateDelivery(receipt.delivery_id, {
    status: "failed",
    token: null,
    receipt_locked_at: null,
    receipt_checked_at: new Date().toISOString(),
    next_receipt_attempt_at: null,
    last_error_code: code,
  });
}

async function processPushReceipts() {
  const { data: receipts, error } = await admin!.rpc(
    "claim_push_receipts",
    { p_limit: 1000 },
  );
  if (error) throw new Error("Unable to claim push receipts.");
  if (!receipts?.length) return 0;

  const claimed = receipts as PushReceipt[];
  const { response, body } = await postWithRetry(
    expoReceiptsUrl,
    { ids: claimed.map((receipt) => receipt.ticket_id) },
  );

  if (!response?.ok || !isRecord(body) || !isRecord(body.data)) {
    const retryable =
      !response ||
      !isRecord(body) ||
      isRetryableStatus(response.status);
    await Promise.all(
      claimed.map((receipt) =>
        releaseReceiptForRetry(
          receipt,
          retryable ? "ExpoReceiptTemporaryFailure" : "ExpoReceiptRequestRejected",
        ),
      ),
    );
    if (!retryable) {
      console.error("Expo rejected a receipt batch", response.status);
    }
    return 0;
  }

  const receiptResults = body.data;
  await Promise.all(
    claimed.map((receipt) =>
      handleReceipt(receipt, receiptResults[receipt.ticket_id]),
    ),
  );

  return claimed.length;
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  if (!webhookSecret || !admin) {
    console.error("Push function configuration is incomplete");
    return new Response("Function is not configured", { status: 500 });
  }

  if (request.headers.get("x-webhook-secret") !== webhookSecret) {
    return new Response("Unauthorized", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  try {
    if (
      isRecord(payload) &&
      payload.action === "process-queue"
    ) {
      const receipts = await processPushReceipts();
      const submitted = await processPushQueue();
      return Response.json({ success: true, receipts, submitted });
    }

    if (
      !isRecord(payload) ||
      payload.type !== "INSERT" ||
      payload.table !== "notifications" ||
      !isRecord(payload.record) ||
      typeof payload.record.id !== "string"
    ) {
      return new Response("Invalid payload", { status: 400 });
    }

    const queued = await queueNotification(payload.record.id);
    const receipts = await processPushReceipts();
    const submitted = await processPushQueue();

    return Response.json({
      success: true,
      queued,
      receipts,
      submitted,
    });
  } catch {
    console.error("Push delivery processing failed");
    return new Response("Push delivery processing failed", { status: 500 });
  }
});
