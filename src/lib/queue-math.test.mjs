import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeArrivalTimeLabel,
  computeSmartQueueAlertMessage,
  formatDhakaTime,
} from './queue-math.ts';

test('computeArrivalTimeLabel returns null when no wait', () => {
  assert.strictEqual(
    computeArrivalTimeLabel('2026-12-16T04:40:00Z', '2026-12-16T04:40:00Z', null),
    null
  );
});

test('computeArrivalTimeLabel uses lastUpdatedAt when fresher than renderedAtIso', () => {
  const result = computeArrivalTimeLabel(
    '2026-12-16T03:48:00Z',
    '2026-12-16T04:40:00Z',
    0
  );
  assert.strictEqual(result, '10:40 AM');
});

test('computeArrivalTimeLabel never shows arrival earlier than last updated', () => {
  const result = computeArrivalTimeLabel(
    '2026-12-16T03:48:00Z',
    '2026-12-16T04:40:00Z',
    8
  );
  assert.strictEqual(result, '10:48 AM');
});

test('computeArrivalTimeLabel falls back to renderedAtIso when no lastUpdatedAt', () => {
  const result = computeArrivalTimeLabel('2026-12-16T03:48:00Z', null, 0);
  assert.strictEqual(result, '9:48 AM');
});

test('computeArrivalTimeLabel returns null for invalid base times', () => {
  assert.strictEqual(computeArrivalTimeLabel(null, null, 8), null);
  assert.strictEqual(computeArrivalTimeLabel('not-a-date', null, 8), null);
});

test('formatDhakaTime returns null for null input', () => {
  assert.strictEqual(formatDhakaTime(null), null);
});

test('formatDhakaTime returns null for invalid input', () => {
  assert.strictEqual(formatDhakaTime('not-a-date'), null);
});

test('computeSmartQueueAlertMessage zero people ahead returns turn message', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'waiting', peopleAhead: 0, twoAheadNotified: true }),
    "It's your turn — you should be called shortly."
  );
});

test('computeSmartQueueAlertMessage stale twoAheadNotified with zero people ahead does not show stale alert', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'waiting', peopleAhead: 0, twoAheadNotified: true }),
    "It's your turn — you should be called shortly."
  );
});

test('computeSmartQueueAlertMessage twoAheadNotified with people ahead shows alert', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'waiting', peopleAhead: 2, twoAheadNotified: true }),
    '2-people-ahead alert triggered for your token.'
  );
});

test('computeSmartQueueAlertMessage two or fewer people ahead waiting shows current state', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'waiting', peopleAhead: 2, twoAheadNotified: false }),
    '2 or fewer people remain ahead of your token.'
  );
});

test('computeSmartQueueAlertMessage one person ahead waiting shows current state', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'waiting', peopleAhead: 1, twoAheadNotified: false }),
    '2 or fewer people remain ahead of your token.'
  );
});

test('computeSmartQueueAlertMessage more than two ahead shows default message', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'waiting', peopleAhead: 5, twoAheadNotified: false }),
    'You will be notified automatically when 2 people remain ahead.'
  );
});

test('computeSmartQueueAlertMessage not waiting shows default message', () => {
  assert.strictEqual(
    computeSmartQueueAlertMessage({ status: 'serving', peopleAhead: 2, twoAheadNotified: false }),
    'You will be notified automatically when 2 people remain ahead.'
  );
});
