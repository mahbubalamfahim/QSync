/**
 * AppLink SMS Relay Client
 * 
 * This module provides a server-side helper for calling the external SMS relay.
 * The relay holds AppLink credentials server-only; this client forwards requests
 * with the required authentication token.
 * 
 * NEVER call this directly from the client side. Use via API routes or server actions.
 */

import { buildRelayUrl } from './relayUrl.ts';

const DEFAULT_RELAY_BASE_URL = 'http://localhost:3001';
const RELAY_URL = process.env.RELAY_URL || DEFAULT_RELAY_BASE_URL;
const RELAY_SHARED_SECRET = process.env.RELAY_SHARED_SECRET;

export interface SendSmsInput {
  message: string;
  destinationAddresses: string[];
  encoding?: '0' | '8' | '245';
  version?: string;
  sourceAddress?: string;
  deliveryStatusRequest?: '0' | '1';
}

export interface SendSmsResult {
  ok: boolean;
  acceptedByGateway: boolean;
  delivered: boolean;
  httpStatus: number | null;
  statusCode: string | null;
  statusDetail: string | null;
  requestId: string | null;
  error: string | null;
}

export async function sendSms(input: SendSmsInput): Promise<SendSmsResult> {
  if (!RELAY_SHARED_SECRET) {
    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error: 'RELAY_SHARED_SECRET environment variable is not set.',
    };
  }

  if (!input.message || input.message.trim().length === 0) {
    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error: 'SMS message cannot be empty.',
    };
  }

  if (!input.destinationAddresses || input.destinationAddresses.length === 0) {
    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error: 'At least one destination address is required.',
    };
  }

  try {
    const relayUrl = buildRelayUrl(RELAY_URL, '/v1/sms/send');
    const response = await fetch(relayUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RELAY_SHARED_SECRET}`,
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      let errorDetail = `Relay responded with status ${response.status}`;
      try {
        const data = await response.json();
        if (data?.error) {
          errorDetail = data.error;
        }
      } catch {
        // Ignore JSON parse errors
      }
      return {
        ok: false,
        acceptedByGateway: false,
        delivered: false,
        httpStatus: response.status,
        statusCode: null,
        statusDetail: null,
        requestId: null,
        error: errorDetail,
      };
    }

    return await response.json();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      acceptedByGateway: false,
      delivered: false,
      httpStatus: null,
      statusCode: null,
      statusDetail: null,
      requestId: null,
      error: `Failed to send SMS relay: ${errorMessage}`,
    };
  }
}
