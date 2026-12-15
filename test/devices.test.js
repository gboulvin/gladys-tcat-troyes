import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { NEW_ALERT_TRIGGER, network, resetSeenAlerts } from '../src/devices/network.js';
import { normalizeConfig } from '../src/config.js';
import { alertEntity, feed, mockFeeds, tripUpdateEntity, vehicleEntity } from './feed-fixtures.js';

const gladys = createFakeGladys();
const config = normalizeConfig();

test('Gladys accepts the discovery payload', async () => {
  // The SDK fake checks the payload like the host API does (prefix, known
  // category/type/unit, poll_frequency, NOT NULL columns).
  const fresh = createFakeGladys();
  await fresh.publishDiscoveredDevices(buildDiscoveredDevices(fresh, config));
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  // Stored NOT NULL by Gladys: a missing one fails on "Add" with an HTTP 422.
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      const where = `${device.name} / ${feature.name}`;
      assert.ok(typeof feature.name === 'string' && feature.name.length > 0, `${where}: name`);
      assert.ok(Number.isFinite(feature.min), `${where}: min`);
      assert.ok(Number.isFinite(feature.max), `${where}: max`);
      assert.ok(feature.min <= feature.max, `${where}: min must not exceed max`);
      assert.equal(typeof feature.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof feature.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('the network device is polled once a minute', () => {
  const device = network.buildDevice(gladys, config);
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('findBlueprintByDevice routes an external_id back to its owner', () => {
  const external_id = network.deviceExternalId(gladys);
  assert.equal(findBlueprintByDevice(gladys, { external_id }), network);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  mockFeeds(t, {});
  resetSeenAlerts();
  const fresh = createFakeGladys();
  const pollDevice = createPoller();
  const device = { external_id: network.deviceExternalId(fresh) };
  const everyFiveMinutes = normalizeConfig({ poll_frequency: 300 });

  assert.equal(await pollDevice(fresh, device, everyFiveMinutes), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(fresh, device, everyFiveMinutes), false);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(fresh, device, everyFiveMinutes), true);
  assert.equal(await pollDevice(fresh, { external_id: 'nope' }, everyFiveMinutes), false);
});

test('a poll publishes the alert count and the next departure', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  t.mock.timers.setTime(1_000_000);
  mockFeeds(t, {
    alerts: feed(alertEntity({ id: 'a', header: 'x' }), alertEntity({ id: 'b', header: 'y' })),
    tripUpdates: feed(tripUpdateEntity('t', [{ stopId: 'S1', time: 1000 + 420 }])),
    vehicles: feed(vehicleEntity('v')),
  });
  resetSeenAlerts();
  const fresh = createFakeGladys();
  await network.onPoll(fresh, normalizeConfig({ stop_id: 'S1' }));
  const { feature } = fresh.externalIds('network', 'troyes');
  assert.equal(fresh.fake.lastState(feature('alerts')), 2);
  assert.equal(fresh.fake.lastState(feature('next_departure')), 7);
});

test('without a stop, no departure is published', async (t) => {
  mockFeeds(t, {});
  resetSeenAlerts();
  const fresh = createFakeGladys();
  await network.onPoll(fresh, config);
  assert.equal(fresh.fake.states.length, 1);
});

test('new_alert fires once per new alert, never for those in force at startup', async (t) => {
  resetSeenAlerts();
  const fresh = createFakeGladys();
  mockFeeds(t, { alerts: feed(alertEntity({ id: 'old', header: 'Ancienne' })) });
  await network.onPoll(fresh, config);
  assert.equal(fresh.fake.sceneEvents.length, 0, 'startup alerts are not new');

  globalThis.fetch.mock.restore();
  mockFeeds(t, {
    alerts: feed(
      alertEntity({ id: 'old', header: 'Ancienne' }),
      alertEntity({ id: 'new', header: 'Déviation', effect: 4, routes: ['L1', 'L2'] }),
    ),
  });
  await network.onPoll(fresh, config);
  await network.onPoll(fresh, config);
  assert.equal(fresh.fake.sceneEvents.length, 1, 'one event, not repeated');
  assert.equal(fresh.fake.sceneEvents[0].key, NEW_ALERT_TRIGGER);
  assert.deepEqual(fresh.fake.sceneEvents[0].data, {
    effect: 'DETOUR',
    line: 'L1, L2',
    header: 'Déviation',
    description: '',
  });
});

test('the test_feeds action reports the figures in four languages', async (t) => {
  mockFeeds(t, {
    alerts: feed(alertEntity({ id: 'a', header: 'x' })),
    vehicles: feed(vehicleEntity('v')),
  });
  const message = await network.actions.test_feeds(gladys, { fields: {}, config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /1/, lang);
  }
});
