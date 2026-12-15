// -----------------------------------------------------------------------------
// TCAT Troyes data source: the open GTFS-Realtime feeds of the network, published
// on transport.data.gouv.fr (ODbL licence, no account, no API key). The stable
// `/resources/<id>/download` addresses redirect to the operator's own server.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { decodeFeed, isAlertActive } from './gtfsRt.js';

const logger = createLogger({ name: 'tcat' });

export const FEEDS = {
  alerts: 'https://transport.data.gouv.fr/resources/81542/download',
  vehicles: 'https://transport.data.gouv.fr/resources/81543/download',
  tripUpdates: 'https://transport.data.gouv.fr/resources/81544/download',
};

async function fetchFeed(url) {
  logger.debug('GTFS-RT request ->', url);
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`TCAT feed HTTP ${response.status}`);
  }
  return decodeFeed(new Uint8Array(await response.arrayBuffer()));
}

/** Alerts in force right now. */
export async function fetchAlerts(now = Math.floor(Date.now() / 1000)) {
  const { alerts } = await fetchFeed(FEEDS.alerts);
  return alerts.filter((alert) => isAlertActive(alert, now));
}

/** Number of vehicles currently reporting a position. */
export async function fetchVehicleCount() {
  return (await fetchFeed(FEEDS.vehicles)).vehicleCount;
}

/**
 * Minutes before the next vehicle at a stop (GTFS `stop_id`), or `null` when
 * none is announced.
 */
export async function fetchNextDeparture(stopId, now = Math.floor(Date.now() / 1000)) {
  const { tripUpdates } = await fetchFeed(FEEDS.tripUpdates);
  const times = tripUpdates
    .flatMap((update) => update.stopTimes)
    .filter((st) => st.stopId === stopId && st.time !== undefined && st.time >= now)
    .map((st) => st.time);
  if (times.length === 0) {
    return null;
  }
  return Math.max(0, Math.round((Math.min(...times) - now) / 60));
}
