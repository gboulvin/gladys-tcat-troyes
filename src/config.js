// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// `gladys-assistant-integration.json` (fetched with `gladys.getConfig()`,
// hot-reloaded through `gladys.onConfigUpdated()`).
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// manifest `config_schema`.
export const DEFAULT_CONFIG = {
  // GTFS `stop_id` whose next departure is published; empty = none.
  stop_id: '',
  // Seconds between two reads of the feeds. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    stop_id: String(raw.stop_id ?? DEFAULT_CONFIG.stop_id).trim(),
    // Config may arrive as strings from a form.
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
