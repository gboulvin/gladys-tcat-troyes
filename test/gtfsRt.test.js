import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeFeed, isAlertActive } from '../src/gtfsRt.js';
import { fetchAlerts, fetchNextDeparture, fetchVehicleCount } from '../src/tcat.js';
import { alertEntity, feed, mockFeeds, tripUpdateEntity, vehicleEntity } from './feed-fixtures.js';

test('decodeFeed reads alerts, vehicles and trip updates', () => {
  const decoded = decodeFeed(
    feed(
      alertEntity({
        id: 'a1',
        header: 'Déviation ligne 3',
        description: 'Travaux',
        routes: ['L3'],
      }),
      vehicleEntity('v1'),
      vehicleEntity('v2'),
      tripUpdateEntity('t1', [{ stopId: 'S1', time: 1_800_000_000 }]),
    ),
  );
  assert.equal(decoded.vehicleCount, 2);
  assert.equal(decoded.alerts.length, 1);
  assert.deepEqual(
    { ...decoded.alerts[0], periods: undefined },
    {
      id: 'a1',
      periods: undefined,
      routes: ['L3'],
      stops: [],
      effect: 'DETOUR',
      header: 'Déviation ligne 3',
      description: 'Travaux',
    },
  );
  assert.deepEqual(decoded.tripUpdates[0].stopTimes, [{ stopId: 'S1', time: 1_800_000_000 }]);
});

test('decodeFeed refuses a truncated message', () => {
  const bytes = feed(alertEntity({ id: 'a', header: 'x' }));
  assert.throws(() => decodeFeed(bytes.subarray(0, bytes.length - 3)), /Truncated/);
});

test('an alert is active inside its period, or without any period', () => {
  const alert = (period) => ({ periods: period ? [period] : [] });
  assert.equal(isAlertActive(alert(), 100), true);
  assert.equal(isAlertActive(alert({ start: 50, end: 150 }), 100), true);
  assert.equal(isAlertActive(alert({ start: 200, end: undefined }), 100), false);
  assert.equal(isAlertActive(alert({ start: 10, end: 20 }), 100), false);
});

test('fetchAlerts keeps only the alerts in force', async (t) => {
  mockFeeds(t, {
    alerts: feed(
      alertEntity({ id: 'now', header: 'A', period: { start: 10, end: 1000 } }),
      alertEntity({ id: 'past', header: 'B', period: { start: 1, end: 5 } }),
    ),
  });
  const alerts = await fetchAlerts(100);
  assert.deepEqual(
    alerts.map((a) => a.id),
    ['now'],
  );
});

test('fetchVehicleCount counts the vehicles', async (t) => {
  mockFeeds(t, { vehicles: feed(vehicleEntity('1'), vehicleEntity('2'), vehicleEntity('3')) });
  assert.equal(await fetchVehicleCount(), 3);
});

test('fetchNextDeparture returns the minutes to the soonest vehicle at the stop', async (t) => {
  mockFeeds(t, {
    tripUpdates: feed(
      tripUpdateEntity('t1', [
        { stopId: 'S1', time: 1000 + 600 },
        { stopId: 'S2', time: 1000 + 60 },
      ]),
      tripUpdateEntity('t2', [
        { stopId: 'S1', time: 1000 + 300 },
        { stopId: 'S1', time: 1000 - 300 },
      ]),
    ),
  });
  assert.equal(await fetchNextDeparture('S1', 1000), 5);
  assert.equal(await fetchNextDeparture('unknown', 1000), null);
});

test('a feed error is propagated', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503 }));
  await assert.rejects(fetchAlerts(), /HTTP 503/);
});
