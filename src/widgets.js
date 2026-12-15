// -----------------------------------------------------------------------------
// Dashboard widget: the state of the TCAT network. Declared in the manifest
// `widgets`, registered by index.js with `gladys.onWidgetGet` /
// `gladys.onWidgetAction`. The two top tiles are device-bound (live); the rest
// is computed from the feeds when the dashboard pulls it.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { network, refreshNetwork } from './devices/network.js';
import { fetchAlerts, fetchVehicleCount } from './tcat.js';

const logger = createLogger({ name: 'widgets' });

export const NETWORK_STATUS_WIDGET = 'network_status';
const ACTIONS = { REFRESH: 'refresh' };

const truncate = (value, max) => (value.length > max ? `${value.slice(0, max - 1)}…` : value);

function featureId(gladys, config, name) {
  return network.buildDevice(gladys, config).features.find((f) => f.name === name).external_id;
}

export const WIDGETS = {
  [NETWORK_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${NETWORK_STATUS_WIDGET}`);
      const components = [
        {
          type: 'value',
          label: { en: 'Alerts', fr: 'Alertes', de: 'Meldungen', es: 'Alertas' },
          icon: 'alert-triangle',
          device_feature: featureId(gladys, config, 'Active alerts'),
        },
      ];
      if (config.stop_id) {
        components.push({
          type: 'value',
          label: { en: 'Next bus', fr: 'Prochain bus', de: 'Nächster Bus', es: 'Próximo bus' },
          icon: 'clock',
          device_feature: featureId(gladys, config, 'Next departure'),
        });
      }
      // The feeds are public and may be down: the widget still renders.
      const [alerts, vehicles] = await Promise.allSettled([fetchAlerts(), fetchVehicleCount()]);
      const unavailable = {
        en: 'Unavailable',
        fr: 'Indisponible',
        de: 'Nicht verfügbar',
        es: 'No disponible',
      };
      components.push({
        type: 'status',
        items: [
          {
            label: { en: 'Vehicles', fr: 'Véhicules', de: 'Fahrzeuge', es: 'Vehículos' },
            icon: 'truck',
            value: vehicles.status === 'fulfilled' ? String(vehicles.value) : unavailable,
            color: vehicles.status === 'fulfilled' ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
          },
        ],
      });
      if (alerts.status === 'fulfilled' && alerts.value.length > 0) {
        components.push({
          type: 'text',
          text: truncate(alerts.value[0].header || alerts.value[0].effect, 80),
          variant: 'caption',
        });
      }
      components.push({
        type: 'button',
        label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${NETWORK_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        // No trigger from a widget action either (see src/scenes.js).
        const { alerts } = await refreshNetwork(gladys, config, { fireTriggers: false });
        return {
          en: `Updated: ${alerts.length} alert(s).`,
          fr: `Mis à jour : ${alerts.length} alerte(s).`,
          de: `Aktualisiert: ${alerts.length} Meldung(en).`,
          es: `Actualizado: ${alerts.length} alerta(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
