import { z } from 'zod';
import { sendSms } from './client.ts';

const APPLINK_SMS_ENDPOINT = 'https://api.applink.com.bd/sms/send';
const DEFAULT_SMS_TIMEOUT_MS = 10_000;

export type ApplinkSmsEncoding = '0' | '8' | '245';
export type ApplinkDeliveryStatusRequest = '0' | '1';

export interface ApplinkSmsConfig {
  applicationId: string;
  password: string;
  sourceAddress?: string;
}

export interface SendApplinkSmsInput {
  message: string;
  destinationAddresses: string[];
  encoding?: ApplinkSmsEncoding;
  version?: string;
  sourceAddress?: string;
  deliveryStatusRequest?: ApplinkDeliveryStatusRequest;
}

export interface ApplinkSmsSendResult {
  ok: boolean;
  /**
   * True only when AppLink's /sms/send API synchronously returns statusCode "S1000".
   * API acceptance does NOT guarantee final handset delivery.
   */
  acceptedByGateway: boolean;
  /**
   * Always false for synchronous /sms/send responses; actual delivery requires
   * asynchronous delivery report verification.
   */
  delivered: false;
  httpStatus: number | null;
  statusCode: string | null;
  statusDetail: string | null;
  requestId: string | null;
  error: string | null;
}

const sendSmsInputSchema = z.object({
  message: z.string().trim().min(1, 'SMS message cannot be empty.'),
  destinationAddresses: z
    .array(z.string().trim().min(1))
    .min(1, 'At least one destination address is required.'),
  encoding: z.enum(['0', '8', '245']).optional(),
  version: z.string().trim().min(1).optional(),
  sourceAddress: z.string().trim().min(1).optional(),
  deliveryStatusRequest: z.enum(['0', '1']).optional(),
});

function shouldUseRelay(): boolean {
  const relayUrl = process.env.RELAY_URL?.trim();
  const relaySecret = process.env.RELAY_SHARED_SECRET?.trim();
  return !!relayUrl && !!relaySecret;
}

function assertServerOnly() {
  if (typeof window !== 'undefined') {
    throw new Error('AppLink SMS client can only be used on the server.');
  }
}

export function getApplinkSmsConfig(): ApplinkSmsConfig | null {
  assertServerOnly();
  const applicationId = process.env.APPLINK_APPLICATION_ID?.trim();
  const password = process.env.APPLINK_PASSWORD?.trim();
  const sourceAddress = process.env.APPLINK_SMS_SOURCE_ADDRESS?.trim();

  if (!applicationId || !password) {
    return null;
  }

  return {
    applicationId,
    password,
    ...(sourceAddress ? { sourceAddress } : {}),
  };
}

export function isApplinkSmsConfigured(): boolean {
  return getApplinkSmsConfig() !== null;
}

/**
 * Sends an SMS request to AppLink's official /sms/send endpoint.
 * Never logs credentials, phone numbers, or message contents.
 */
export async function sendApplinkSms(
  input: SendApplinkSmsInput,
  fetchImpl?: typeof fetch
): Promise<ApplinkSmsSendResult> {
  assertServerOnly();

  // Route through SMS relay when configured (provides static outbound IP).
  if (shouldUseRelay()) {
    return (await sendSms(input)) as unknown as ApplinkSmsSendResult;
  }

  const config = getApplinkSmsConfig();
  if (!config) {
    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error:
        'AppLink SMS is not configured. Set APPLINK_APPLICATION_ID and APPLINK_PASSWORD on the server.',
    };
  }

  const parsedInput = sendSmsInputSchema.safeParse(input);
  if (!parsedInput.success) {
    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error: parsedInput.error.issues[0]?.message ?? 'Invalid SMS request parameters.',
    };
  }

  const {
    message,
    destinationAddresses,
    encoding = '0',
    version = '1.0',
    sourceAddress,
    deliveryStatusRequest,
  } = parsedInput.data;

  const resolvedSourceAddress = sourceAddress ?? config.sourceAddress;

  const body: Record<string, unknown> = {
    version,
    applicationId: config.applicationId,
    password: config.password,
    message,
    destinationAddresses,
    encoding,
  };

  if (resolvedSourceAddress) {
    body.sourceAddress = resolvedSourceAddress;
  }

  if (deliveryStatusRequest !== undefined) {
    body.deliveryStatusRequest = deliveryStatusRequest;
  }

  const fetchToUse = fetchImpl ?? fetch;

  try {
    const response = await fetchToUse(APPLINK_SMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=utf-8',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(DEFAULT_SMS_TIMEOUT_MS),
    });

    let responseData: Record<string, unknown> | null = null;
    try {
      const json: unknown = await response.json();
      if (json && typeof json === 'object' && !Array.isArray(json)) {
        responseData = json as Record<string, unknown>;
      }
    } catch {
      responseData = null;
    }

    const statusCode =
      typeof responseData?.statusCode === 'string' ? responseData.statusCode : null;
    const statusDetail =
      typeof responseData?.statusDetail === 'string' ? responseData.statusDetail : null;
    const requestId =
      typeof responseData?.requestId === 'string' ? responseData.requestId : null;

    const acceptedByGateway = response.ok && statusCode === 'S1000';

    return {
      ok: acceptedByGateway,
      acceptedByGateway,
      delivered: false,
      httpStatus: response.status,
      statusCode,
      statusDetail,
      requestId,
      error: acceptedByGateway
        ? null
        : statusDetail || `AppLink SMS gateway rejected request (HTTP ${response.status}).`,
    };
  } catch (error) {
    const messageText =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'AppLink SMS request timed out.'
        : 'Failed to reach AppLink SMS gateway.';

    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error: messageText,
    };
  }
}
