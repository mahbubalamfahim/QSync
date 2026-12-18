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
  /**
   * The public outbound IP address observed from this server when making the
   * AppLink SMS request. Used to diagnose IP allowlist issues with AppLink.
   * Collected immediately before the SMS request is dispatched.
   */
  outboundIp: string | null;
}

const sendSmsInputSchema = z.object({
  message: z.string().trim().min(1, 'SMS message cannot be empty.').max(160, 'SMS message cannot exceed 160 characters.'),
  destinationAddresses: z
    .array(z.string().trim().min(1))
    .min(1, 'At least one destination address is required.')
    .max(10, 'Maximum 10 recipients per SMS request.'),
  encoding: z.enum(['0', '8', '245']).optional(),
  version: z.string().trim().min(1).optional(),
  sourceAddress: z.string().trim().min(1).optional(),
  deliveryStatusRequest: z.enum(['0', '1']).optional(),
});

const bangladeshiPhoneRegex = /^(\+?880|0)?1[3-9]\d{8}$/;

/**
 * Validates and normalizes a Bangladeshi mobile number to international format (+880XXXXXXXXX).
 * Returns null if the number is invalid.
 */
export function normalizeBangladeshiPhone(phone: string): string | null {
  const trimmed = phone.trim();
  const match = trimmed.match(bangladeshiPhoneRegex);
  if (!match) return null;
  const digits = match[0].replace(/^\+?880/, '').replace(/^0/, '');
  return `+880${digits}`;
}

/**
 * Formats a normalized Bangladeshi phone number for AppLink's SMS API.
 * AppLink requires destination addresses in the tel: URI scheme format
 * WITHOUT the leading plus, e.g. tel:8801712345678.
 */
export function formatApplinkAddress(normalizedPhone: string): string {
  return `tel:${normalizedPhone.replace(/^\+/, '')}`;
}

/**
 * Checks whether a phone number is a valid Bangladeshi mobile number.
 */
export function isValidBangladeshiPhone(phone: string): boolean {
  return normalizeBangladeshiPhone(phone) !== null;
}

/**
 * In-memory deduplication cache for SMS sends.
 * Key: normalized phone number + message hash. Value: timestamp of last send.
 * Prevents duplicate SMS sends for the same logical event within the TTL window.
 */
const smsSendCache = new Map<string, number>();
const SMS_DEDUP_TTL_MS = 60_000; // 1 minute

function smsSendCacheKey(phone: string, message: string): string {
  return `${phone}:${message}`;
}

function isDuplicateSms(phone: string, message: string): boolean {
  const key = smsSendCacheKey(phone, message);
  const lastSent = smsSendCache.get(key);
  if (lastSent === undefined) return false;
  if (Date.now() - lastSent > SMS_DEDUP_TTL_MS) {
    smsSendCache.delete(key);
    return false;
  }
  return true;
}

function markSmsSent(phone: string, message: string): void {
  const key = smsSendCacheKey(phone, message);
  smsSendCache.set(key, Date.now());
}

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

  // Validate and normalize all phone numbers.
  const normalizedAddresses: string[] = [];
  for (const addr of input.destinationAddresses) {
    const normalized = normalizeBangladeshiPhone(addr);
    if (normalized === null) {
      return {
        ok: false,
        acceptedByGateway: false,
        delivered: false,
        httpStatus: null,
        statusCode: null,
        statusDetail: null,
        requestId: null,
        error: `Invalid phone number: ${addr}. Expected Bangladeshi mobile format (e.g., +8801712345678 or 01712345678).`,
        outboundIp: null,
      };
    }
    normalizedAddresses.push(normalized);
  }

  // Check for duplicate SMS sends (same phone + message within TTL window).
  for (const phone of normalizedAddresses) {
    if (isDuplicateSms(phone, input.message)) {
      return {
        ok: false,
        acceptedByGateway: false,
        delivered: false,
        httpStatus: null,
        statusCode: null,
        statusDetail: null,
        requestId: null,
        error: `Duplicate SMS suppressed for ${phone}. A message with the same content was recently sent to this number.`,
        outboundIp: null,
      };
    }
  }

  // Route through SMS relay when configured (provides static outbound IP).
  if (shouldUseRelay()) {
    const relayInput = {
      message: input.message,
      destinationAddresses: normalizedAddresses.map(formatApplinkAddress),
      encoding: input.encoding,
      version: input.version,
      sourceAddress: input.sourceAddress,
      deliveryStatusRequest: input.deliveryStatusRequest,
    };
    const relayResult = await sendSms(relayInput);
    // Mark as sent for dedup on relay success too.
    if (relayResult.ok) {
      for (const phone of normalizedAddresses) {
        markSmsSent(phone, input.message);
      }
    }
    return relayResult as unknown as ApplinkSmsSendResult;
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
      outboundIp: null,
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
      outboundIp: null,
    };
  }

  const {
    message,
    encoding = '0',
    version = '1.0',
    sourceAddress,
    deliveryStatusRequest,
  } = parsedInput.data;

  const resolvedSourceAddress = sourceAddress ?? config.sourceAddress ?? 'QSync';

  const body: Record<string, unknown> = {
    version,
    applicationId: config.applicationId,
    password: config.password,
    message,
    destinationAddresses: normalizedAddresses.map(formatApplinkAddress),
    encoding,
  };

  if (resolvedSourceAddress) {
    body.sourceAddress = resolvedSourceAddress;
  }

  if (deliveryStatusRequest !== undefined) {
    body.deliveryStatusRequest = deliveryStatusRequest;
  }

  const fetchToUse = fetchImpl ?? fetch;

  // Capture the outbound IP address as seen from this server, so we can
  // diagnose IP allowlist issues with AppLink. Collected immediately before
  // the SMS request so it reflects the same egress IP.
  let observedIp: string | null = null;
  try {
    const ipResponse = await fetch('https://api.ipify.org', {
      method: 'GET',
      headers: { Accept: 'text/plain' },
    });
    if (ipResponse.ok) {
      observedIp = (await ipResponse.text()).trim();
    }
  } catch {
    // IP lookup failure should not block the SMS attempt.
  }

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

    // Mark SMS as sent on gateway acceptance for duplicate prevention.
    if (acceptedByGateway) {
      for (const phone of normalizedAddresses) {
        markSmsSent(phone, message);
      }
    }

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
      outboundIp: observedIp,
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
      outboundIp: observedIp,
    };
  }
}
