import express from 'express';
import { z } from 'zod';

function createApp({ fetchImpl } = {}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const RELAY_SHARED_SECRET = process.env.RELAY_SHARED_SECRET;
  if (!RELAY_SHARED_SECRET) {
    throw new Error('RELAY_SHARED_SECRET environment variable is required');
  }

  function constantTimeEqual(a, b) {
    if (a.length !== b.length) return false;
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return result === 0;
  }

  const fetchToUse = fetchImpl || globalThis.fetch || fetch;

  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      console.log(`[RELAY] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms) from ${req.socket.remoteAddress}`);
    });
    next();
  });

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/v1/sms/send', async (req, res) => {
    console.log(`[RELAY] ${req.method} ${req.url} from ${req.socket.remoteAddress}`);

    const headerSecret = req.header('authorization');
    const expected = `Bearer ${RELAY_SHARED_SECRET}`;
    if (!headerSecret || !constantTimeEqual(headerSecret, expected)) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 401 Unauthorized`);
      return res.status(401).json({ error: 'Unauthorized' });
    }
    console.log(`[RELAY] ${req.method} ${req.url} -> auth ok`);

    const inputSchema = z.object({
      message: z.string().trim().min(1, 'SMS message cannot be empty.'),
      destinationAddresses: z.array(z.string().trim().min(1)).min(1, 'At least one destination address is required.'),
      encoding: z.enum(['0', '8', '245']).optional(),
      version: z.string().trim().min(1).optional(),
      sourceAddress: z.string().trim().min(1).optional(),
      deliveryStatusRequest: z.enum(['0', '1']).optional(),
    });

    const parseResult = inputSchema.safeParse(req.body);
    if (!parseResult.success) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 400 validation failure`);
      return res.status(400).json({ error: parseResult.error.issues[0]?.message || 'Invalid SMS request.' });
    }
    const {
      message,
      destinationAddresses,
      encoding = '0',
      version = '1.0',
      sourceAddress: providedSourceAddress,
      deliveryStatusRequest,
    } = parseResult.data;

    // AppLink credentials live on the relay (server-only). Never accept them
    // from the caller; that would leak secrets across the network.
    const applicationId = process.env.APPLINK_APPLICATION_ID;
    const password = process.env.APPLINK_PASSWORD;
    if (!applicationId || !password) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 500 AppLink SMS not configured`);
      return res.status(500).json({ error: 'AppLink SMS not configured' });
    }

    const body = {
      version,
      applicationId,
      password,
      message,
      destinationAddresses,
      encoding,
    };

    if (providedSourceAddress) {
      body.sourceAddress = providedSourceAddress;
    }

    if (deliveryStatusRequest !== undefined) {
      body.deliveryStatusRequest = deliveryStatusRequest;
    }

    try {
      const response = await fetchToUse('https://api.applink.com.bd/sms/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=utf-8',
        },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });

      let responseData = null;
      try {
        const json = await response.json();
        if (json && typeof json === 'object' && !Array.isArray(json)) {
          responseData = json;
        }
      } catch {
        responseData = null;
      }

      const statusCode = typeof responseData?.statusCode === 'string' ? responseData.statusCode : null;
      const statusDetail = typeof responseData?.statusDetail === 'string' ? responseData.statusDetail : null;
      const requestId = typeof responseData?.requestId === 'string' ? responseData.requestId : null;

      const acceptedByGateway = response.ok && statusCode === 'S1000';

      console.log(`[RELAY] ${req.method} ${req.url} -> AppLink HTTP ${response.status}, statusCode=${statusCode}, statusDetail=${statusDetail ?? 'null'}, acceptedByGateway=${acceptedByGateway}`);

      return res.status(acceptedByGateway ? 200 : 500).json({
        ok: acceptedByGateway,
        acceptedByGateway,
        delivered: false,
        httpStatus: response.status,
        statusCode,
        statusDetail,
        requestId,
        error: acceptedByGateway ? null : (statusDetail || `AppLink SMS gateway rejected request (HTTP ${response.status})`),
      });
    } catch (error) {
      console.log(`[RELAY] ${req.method} ${req.url} -> AppLink exception: ${error.name} ${error.message}`);
      const messageText = error.name === 'TimeoutError' ? 'AppLink SMS request timed out.' : 'Failed to reach AppLink SMS gateway.';
      return res.status(500).json({
        ok: false,
        acceptedByGateway: false,
        delivered: false,
        httpStatus: null,
        statusCode: null,
        statusDetail: null,
        requestId: null,
        error: messageText,
      });
    }
  });

  app.post('/v1/subscription/query-base', async (req, res) => {
    console.log(`[RELAY] ${req.method} ${req.url} from ${req.socket.remoteAddress}`);

    const headerSecret = req.header('authorization');
    const expected = `Bearer ${RELAY_SHARED_SECRET}`;
    if (!headerSecret || !constantTimeEqual(headerSecret, expected)) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 401 Unauthorized`);
      return res.status(401).json({ error: 'Unauthorized' });
    }
    console.log(`[RELAY] ${req.method} ${req.url} -> auth ok`);

    // AppLink credentials live on the relay (server-only).
    const applicationId = process.env.APPLINK_APPLICATION_ID;
    const password = process.env.APPLINK_PASSWORD;
    if (!applicationId || !password) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 500 AppLink subscription query not configured`);
      return res.status(500).json({ error: 'AppLink subscription query not configured' });
    }

    try {
      const response = await fetchToUse('https://api.applink.com.bd/subscription/query-base', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=utf-8',
        },
        body: JSON.stringify({
          applicationId,
          password,
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });

      let responseData = null;
      try {
        const json = await response.json();
        if (json && typeof json === 'object' && !Array.isArray(json)) {
          responseData = json;
        }
      } catch {
        responseData = null;
      }

      const statusCode = typeof responseData?.statusCode === 'string' ? responseData.statusCode : null;
      const statusDetail = typeof responseData?.statusDetail === 'string' ? responseData.statusDetail : null;
      const requestId = typeof responseData?.requestId === 'string' ? responseData.requestId : null;

      const acceptedByGateway = response.ok && statusCode === 'S1000';

      return res.status(acceptedByGateway ? 200 : 500).json({
        ok: acceptedByGateway,
        acceptedByGateway,
        delivered: false,
        httpStatus: response.status,
        statusCode,
        statusDetail,
        requestId,
        error: acceptedByGateway ? null : (statusDetail || `AppLink subscription query failed (HTTP ${response.status})`),
      });
    } catch (error) {
      const messageText = error.name === 'TimeoutError' ? 'AppLink subscription query request timed out.' : 'Failed to reach AppLink subscription query gateway.';
      return res.status(500).json({
        ok: false,
        acceptedByGateway: false,
        delivered: false,
        httpStatus: null,
        statusCode: null,
        statusDetail: null,
        requestId: null,
        error: messageText,
      });
    }
  });

  app.post('/v1/subscription/get-subscriber-charging-info', async (req, res) => {
    console.log(`[RELAY] ${req.method} ${req.url} from ${req.socket.remoteAddress}`);

    const headerSecret = req.header('authorization');
    const expected = `Bearer ${RELAY_SHARED_SECRET}`;
    if (!headerSecret || !constantTimeEqual(headerSecret, expected)) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 401 Unauthorized`);
      return res.status(401).json({ error: 'Unauthorized' });
    }
    console.log(`[RELAY] ${req.method} ${req.url} -> auth ok`);

    const inputSchema = z.object({
      subscriberIds: z.array(z.string().min(1)).min(1, 'subscriberIds is required'),
    });

    const parseResult = inputSchema.safeParse(req.body);
    if (!parseResult.success) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 400 validation failure`);
      return res.status(400).json({ error: parseResult.error.issues[0]?.message || 'Invalid request.' });
    }
    const { subscriberIds } = parseResult.data;

    // AppLink credentials live on the relay (server-only).
    const applicationId = process.env.APPLINK_APPLICATION_ID;
    const password = process.env.APPLINK_PASSWORD;
    if (!applicationId || !password) {
      console.log(`[RELAY] ${req.method} ${req.url} -> 500 AppLink subscription charging info not configured`);
      return res.status(500).json({ error: 'AppLink subscription charging info not configured' });
    }

    try {
      const response = await fetchToUse('https://api.applink.com.bd/subscription/getSubscriberChargingInfo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json;charset=utf-8',
        },
        body: JSON.stringify({
          applicationId,
          password,
          subscriberIds,
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });

      let responseData = null;
      try {
        const json = await response.json();
        if (json && typeof json === 'object' && !Array.isArray(json)) {
          responseData = json;
        }
      } catch {
        responseData = null;
      }

      const destinationResponses = Array.isArray(responseData?.destinationResponses) ? responseData.destinationResponses : [];

      const results = destinationResponses.map((entry) => ({
        subscriberId: typeof entry?.subscriberId === 'string' ? entry.subscriberId : null,
        subscriptionStatus: typeof entry?.subscriptionStatus === 'string' ? entry.subscriptionStatus : null,
        statusCode: typeof entry?.statusCode === 'string' ? entry.statusCode : null,
        statusDetail: typeof entry?.statusDetail === 'string' ? entry.statusDetail : null,
      }));

      const statusCode = typeof responseData?.statusCode === 'string' ? responseData.statusCode : null;
      const statusDetail = typeof responseData?.statusDetail === 'string' ? responseData.statusDetail : null;
      const requestId = typeof responseData?.requestId === 'string' ? responseData.requestId : null;

      const acceptedByGateway = response.ok && statusCode === 'S1000';

      console.log(`[RELAY] ${req.method} ${req.url} -> AppLink HTTP ${response.status}, statusCode=${statusCode}, statusDetail=${statusDetail ?? 'null'}, acceptedByGateway=${acceptedByGateway}`);

      return res.status(acceptedByGateway ? 200 : 500).json({
        ok: acceptedByGateway,
        acceptedByGateway,
        destinationResponses: results,
        statusCode,
        statusDetail,
        requestId,
        error: acceptedByGateway ? null : (statusDetail || `AppLink subscription charging info failed (HTTP ${response.status})`),
      });
    } catch (error) {
      console.log(`[RELAY] ${req.method} ${req.url} -> AppLink exception: ${error.name} ${error.message}`);
      const messageText = error.name === 'TimeoutError' ? 'AppLink subscription charging info request timed out.' : 'Failed to reach AppLink subscription charging info gateway.';
      return res.status(500).json({
        ok: false,
        acceptedByGateway: false,
        destinationResponses: [],
        httpStatus: null,
        statusCode: null,
        statusDetail: null,
        requestId: null,
        error: messageText,
      });
    }
  });

  // Catch-all 404 handler for unmatched routes
  app.use((req, res) => {
    res.status(404).json({
      error: `Not found: ${req.method} ${req.originalUrl}`,
      available: 'POST /v1/sms/send, POST /v1/subscription/query-base, POST /v1/subscription/get-subscriber-charging-info',
    });
  });

  return app;
}

if (typeof import.meta.main === 'undefined' || import.meta.main) {
  const app = createApp();
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`QSync SMS Relay listening on http://127.0.0.1:${PORT}`);
  });
}

export { createApp };