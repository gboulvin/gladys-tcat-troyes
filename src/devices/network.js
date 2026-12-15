// -----------------------------------------------------------------------------
// Device type: TCAT NETWORK
// One cloud device for the whole network, fed by the open GTFS-RT feeds:
//   - the number of service alerts in force;
//   - the minutes before the next vehicle at the stop chosen in the config.
// A new alert also fires the `new_alert` scene trigger.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { fetchAlerts, fetchNextDeparture, fetchVehicleCount } from '../tcat.js';

const DEVICE_TYPE = 'network';
const logger = createLogger({ name: 'tcat-network' });

// The network is the one "device" of the platform: a fixed, stable id.
const PLATFORM_DEVICE_ID = 'troyes';

export const NEW_ALERT_TRIGGER = 'new_alert';

const FEATURE = {
  ALERTS: 'alerts',
  NEXT_DEPARTURE: 'next_departure',
};

// Alerts already seen, so a trigger fires once per alert. `null` until the
// first successful read: the alerts in force at startup are not "new".
let seenAlertIds = null;

/** Forget the alerts seen (tests, and the integration restart). */
export function resetSeenAlerts() {
  seenAlertIds = null;
}

const ids = (gladys) => gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);

async function publishNewAlerts(gladys, alerts) {
  const known = seenAlertIds;
  seenAlertIds = new Set(alerts.map((alert) => alert.id));
  if (known === null) {
    return;
  }
  for (const alert of alerts.filter((a) => !known.has(a.id))) {
    // Only keys declared in the manifest `fields` / `variables` survive.
    await gladys.publishSceneEvent(NEW_ALERT_TRIGGER, {
      effect: alert.effect,
      line: alert.routes.join(', '),
      header: alert.header,
      description: alert.description,
    });
  }
}

/**
 * Read the feeds and publish the states of the device.
 * `fireTriggers: false` is for a read caused by a scene action: an event fired
 * from it could loop through a scene bound to that event. The alerts are then
 * left "unseen", and the next poll announces them.
 * @returns {Promise<{ alerts: object[], nextDeparture: number | null }>}
 */
export async function refreshNetwork(gladys, config, { fireTriggers = true } = {}) {
  const feature = ids(gladys).feature;
  const alerts = await fetchAlerts();
  const nextDeparture = config.stop_id ? await fetchNextDeparture(config.stop_id) : null;
  logger.info(`Read: ${alerts.length} alert(s), next departure ${nextDeparture ?? 'none'}`);

  const states = [{ device_feature_external_id: feature(FEATURE.ALERTS), state: alerts.length }];
  if (nextDeparture !== null) {
    states.push({
      device_feature_external_id: feature(FEATURE.NEXT_DEPARTURE),
      state: nextDeparture,
    });
  }
  await gladys.publishStates(states);
  if (fireTriggers) {
    await publishNewAlerts(gladys, alerts);
  }
  return { alerts, nextDeparture };
}

export const network = {
  key: DEVICE_TYPE,
  sceneTriggers: [NEW_ALERT_TRIGGER],

  deviceExternalId(gladys) {
    return ids(gladys).device;
  },

  buildDevice(gladys) {
    const { device, feature } = ids(gladys);
    return {
      name: 'TCAT Troyes',
      external_id: device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Active alerts',
          external_id: feature(FEATURE.ALERTS),
          category: DEVICE_FEATURE_CATEGORIES.RISK,
          type: DEVICE_FEATURE_TYPES.RISK.INTEGER,
          min: 0,
          max: 1000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Next departure',
          external_id: feature(FEATURE.NEXT_DEPARTURE),
          category: DEVICE_FEATURE_CATEGORIES.DURATION,
          type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
          unit: DEVICE_FEATURE_UNITS.MINUTES,
          min: 0,
          max: 1440,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  // Manifest actions (buttons of the Configuration screen).
  actions: {
    async test_feeds() {
      logger.info('Action test_feeds -> live request to the feeds');
      const [alerts, vehicles] = [await fetchAlerts(), await fetchVehicleCount()];
      return {
        en: `TCAT feeds OK: ${alerts.length} alert(s), ${vehicles} vehicle(s) on the network.`,
        fr: `Flux TCAT OK : ${alerts.length} alerte(s), ${vehicles} véhicule(s) sur le réseau.`,
        de: `TCAT-Feeds OK: ${alerts.length} Meldung(en), ${vehicles} Fahrzeug(e) im Netz.`,
        es: `Feeds TCAT OK: ${alerts.length} alerta(s), ${vehicles} vehículo(s) en la red.`,
      };
    },
  },

  async onPoll(gladys, config) {
    await refreshNetwork(gladys, config);
  },
};
