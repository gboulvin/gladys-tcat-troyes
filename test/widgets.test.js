import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { NETWORK_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { alertEntity, feed, mockFeeds, vehicleEntity } from './feed-fixtures.js';

const gladys = createFakeGladys();
const widget = WIDGETS[NETWORK_STATUS_WIDGET];
const getContent = (config = normalizeConfig()) =>
  widget.get(gladys, { settings: {}, language: 'fr', units: 'metric', config });

test('the network_status content is rendered exactly as sent', async (t) => {
  mockFeeds(t, {
    alerts: feed(alertEntity({ id: 'a', header: 'Ligne 3 déviée '.repeat(10) })),
    vehicles: feed(vehicleEntity('v')),
  });
  assert.deepEqual(validateWidgetContent(await getContent(normalizeConfig({ stop_id: 'S' }))), []);
});

test('the widget still renders when the feeds are down', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  const content = await getContent();
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the live tiles reference features the integration publishes', async (t) => {
  mockFeeds(t, {});
  const config = normalizeConfig({ stop_id: 'S' });
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(config)).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the next departure tile only shows with a configured stop', async (t) => {
  mockFeeds(t, {});
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 1);
});

test('every button action is handled and answers a short toast', async (t) => {
  mockFeeds(t, { alerts: feed(alertEntity({ id: 'a', header: 'x' })) });
  const buttons = (await getContent()).components.filter((c) => c.type === 'button' && c.action);
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params ?? {},
      settings: {},
      config: normalizeConfig(),
    });
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(message[lang] && message[lang].length <= 200, lang);
    }
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, {
      actionKey: 'unknown',
      params: {},
      settings: {},
      config: normalizeConfig(),
    }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
