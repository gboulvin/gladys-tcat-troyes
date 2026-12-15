// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by the same `key`, registered by
// index.js with `gladys.onSceneAction`. The `new_alert` TRIGGER is fired by the
// network device (src/devices/network.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshNetwork } from './devices/network.js';
import { fetchVehicleCount } from './tcat.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the feeds now, publish the states, and hand the figures to the scene.
  // `next_departure` is -1 when no stop is configured or nothing is announced.
  async refresh_network(gladys, { config }) {
    logger.info('Scene action refresh_network');
    // No trigger from an action: a scene bound to it would loop.
    const { alerts, nextDeparture } = await refreshNetwork(gladys, config, {
      fireTriggers: false,
    });
    return {
      alerts: alerts.length,
      vehicles: await fetchVehicleCount(),
      next_departure: nextDeparture ?? -1,
    };
  },
};
