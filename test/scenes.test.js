import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { NEW_ALERT_TRIGGER, network, resetSeenAlerts } from '../src/devices/network.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { alertEntity, feed, mockFeeds, tripUpdateEntity, vehicleEntity } from './feed-fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declarationOf = (list, key) => manifest[list].find((entry) => entry.key === key);
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('new_alert data only carries keys the trigger declares, with filterable values', async (t) => {
  resetSeenAlerts();
  const gladys = createFakeGladys();
  mockFeeds(t, {});
  await network.onPoll(gladys, normalizeConfig());
  globalThis.fetch.mock.restore();
  mockFeeds(t, { alerts: feed(alertEntity({ id: 'n', header: 'H', effect: 2, routes: ['L5'] })) });
  await network.onPoll(gladys, normalizeConfig());

  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, NEW_ALERT_TRIGGER);
  const trigger = declarationOf('scene_triggers', NEW_ALERT_TRIGGER);
  // The core keeps the `fields` keys and the `variables` keys only.
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const [name, value] of Object.entries(data)) {
    assert.ok(declared.includes(name), `data.${name} is not declared, the core would drop it`);
    assert.ok(value === null || typeof value !== 'object');
  }
  const options = trigger.fields.find((f) => f.key === 'effect').options.map((o) => o.value);
  assert.ok(options.includes(data.effect));
});

test('refresh_network returns the declared outputs and fires no trigger', async (t) => {
  resetSeenAlerts();
  const gladys = createFakeGladys();
  mockFeeds(t, {});
  await network.onPoll(gladys, normalizeConfig());
  globalThis.fetch.mock.restore();
  mockFeeds(t, {
    alerts: feed(alertEntity({ id: 'brand-new', header: 'x' })),
    vehicles: feed(vehicleEntity('1'), vehicleEntity('2')),
    tripUpdates: feed(
      tripUpdateEntity('t', [{ stopId: 'S', time: Math.floor(Date.now() / 1000) + 600 }]),
    ),
  });
  const outputs = await SCENE_ACTIONS.refresh_network(gladys, {
    fields: {},
    config: normalizeConfig({ stop_id: 'S' }),
  });
  assert.deepEqual(outputs, { alerts: 1, vehicles: 2, next_departure: 10 });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a trigger (loop)');
  const declared = keysOf(declarationOf('scene_actions', 'refresh_network').outputs);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());

  // The alert stays unseen: the next poll announces it.
  await network.onPoll(gladys, normalizeConfig());
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('refresh_network answers -1 when no departure is announced', async (t) => {
  resetSeenAlerts();
  mockFeeds(t, {});
  const outputs = await SCENE_ACTIONS.refresh_network(createFakeGladys(), {
    fields: {},
    config: normalizeConfig(),
  });
  assert.equal(outputs.next_departure, -1);
});
