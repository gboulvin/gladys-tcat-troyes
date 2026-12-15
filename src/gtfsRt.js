// -----------------------------------------------------------------------------
// Minimal GTFS-Realtime decoder.
//
// The TCAT feeds are protobuf messages. The SDK is the only runtime dependency
// of this integration, so instead of pulling a protobuf library for three
// messages, this file reads the wire format directly and keeps only the fields
// the integration uses (field numbers from gtfs-realtime.proto).
// -----------------------------------------------------------------------------

const WIRE_VARINT = 0;
const WIRE_64BIT = 1;
const WIRE_LENGTH_DELIMITED = 2;
const WIRE_32BIT = 5;

// Alert.Effect, as named in the GTFS-RT specification.
export const ALERT_EFFECTS = {
  1: 'NO_SERVICE',
  2: 'REDUCED_SERVICE',
  3: 'SIGNIFICANT_DELAYS',
  4: 'DETOUR',
  5: 'ADDITIONAL_SERVICE',
  6: 'MODIFIED_SERVICE',
  7: 'OTHER_EFFECT',
  8: 'UNKNOWN_EFFECT',
  9: 'STOP_MOVED',
  10: 'NO_EFFECT',
  11: 'ACCESSIBILITY_ISSUE',
};

function readVarint(buffer, start) {
  let value = 0;
  let multiplier = 1;
  let position = start;
  for (;;) {
    if (position >= buffer.length) {
      throw new Error('Truncated protobuf varint');
    }
    const byte = buffer[position];
    position += 1;
    // Multiplication, not shifts: timestamps exceed 32 bits.
    value += (byte & 0x7f) * multiplier;
    if ((byte & 0x80) === 0) {
      return { value, position };
    }
    multiplier *= 128;
  }
}

/**
 * Read every field of one protobuf message.
 * @param {Uint8Array} buffer
 * @returns {{ field: number, value: number | Uint8Array }[]} varints as numbers,
 *   everything else as the raw bytes
 */
export function readFields(buffer) {
  const fields = [];
  let position = 0;
  while (position < buffer.length) {
    const key = readVarint(buffer, position);
    position = key.position;
    const field = Math.floor(key.value / 8);
    const wire = key.value % 8;
    if (wire === WIRE_VARINT) {
      const varint = readVarint(buffer, position);
      position = varint.position;
      fields.push({ field, value: varint.value });
    } else if (wire === WIRE_LENGTH_DELIMITED) {
      const length = readVarint(buffer, position);
      const end = length.position + length.value;
      if (end > buffer.length) {
        throw new Error('Truncated protobuf message');
      }
      fields.push({ field, value: buffer.subarray(length.position, end) });
      position = end;
    } else if (wire === WIRE_64BIT || wire === WIRE_32BIT) {
      const size = wire === WIRE_64BIT ? 8 : 4;
      if (position + size > buffer.length) {
        throw new Error('Truncated protobuf message');
      }
      fields.push({ field, value: buffer.subarray(position, position + size) });
      position += size;
    } else {
      throw new Error(`Unsupported protobuf wire type ${wire}`);
    }
  }
  return fields;
}

const all = (fields, number) => fields.filter((f) => f.field === number).map((f) => f.value);
const first = (fields, number) => all(fields, number)[0];
const text = (bytes) => Buffer.from(bytes).toString('utf8');

// TranslatedString: pick the French text when there is one, else the first.
function translated(bytes) {
  if (!bytes) {
    return '';
  }
  const translations = all(readFields(bytes), 1).map((t) => {
    const fields = readFields(t);
    const content = first(fields, 1);
    const language = first(fields, 2);
    return {
      text: content ? text(content) : '',
      language: language ? text(language) : '',
    };
  });
  const preferred = translations.find((t) => t.language.toLowerCase().startsWith('fr'));
  return (preferred ?? translations[0])?.text ?? '';
}

function decodeAlert(bytes) {
  const fields = readFields(bytes);
  const periods = all(fields, 1).map((period) => {
    const p = readFields(period);
    return { start: first(p, 1), end: first(p, 2) };
  });
  const routes = [];
  const stops = [];
  for (const entity of all(fields, 5)) {
    const selector = readFields(entity);
    const route = first(selector, 2);
    const stop = first(selector, 5);
    if (route) routes.push(text(route));
    if (stop) stops.push(text(stop));
  }
  return {
    periods,
    routes: [...new Set(routes)],
    stops: [...new Set(stops)],
    effect: ALERT_EFFECTS[first(fields, 7)] ?? 'UNKNOWN_EFFECT',
    header: translated(first(fields, 10)),
    description: translated(first(fields, 11)),
  };
}

function decodeTripUpdate(bytes) {
  const fields = readFields(bytes);
  const trip = first(fields, 1);
  const tripFields = trip ? readFields(trip) : [];
  const route = first(tripFields, 5);
  const stopTimes = all(fields, 2).map((raw) => {
    const f = readFields(raw);
    const event = first(f, 3) ?? first(f, 2); // departure, else arrival
    const eventFields = event ? readFields(event) : [];
    const stop = first(f, 4);
    return { stopId: stop ? text(stop) : '', time: first(eventFields, 2) };
  });
  return { routeId: route ? text(route) : '', stopTimes };
}

/**
 * Decode a GTFS-RT FeedMessage.
 * @param {Uint8Array} buffer
 * @returns {{ alerts: object[], tripUpdates: object[], vehicleCount: number }}
 */
export function decodeFeed(buffer) {
  const alerts = [];
  const tripUpdates = [];
  let vehicleCount = 0;
  for (const entityBytes of all(readFields(buffer), 2)) {
    const entity = readFields(entityBytes);
    const idBytes = first(entity, 1);
    if (first(entity, 2) === 1) {
      continue; // is_deleted
    }
    const alert = first(entity, 5);
    const tripUpdate = first(entity, 3);
    if (alert) {
      alerts.push({ id: idBytes ? text(idBytes) : '', ...decodeAlert(alert) });
    }
    if (tripUpdate) {
      tripUpdates.push(decodeTripUpdate(tripUpdate));
    }
    if (first(entity, 4)) {
      vehicleCount += 1;
    }
  }
  return { alerts, tripUpdates, vehicleCount };
}

/**
 * Is an alert in force at `now` (seconds since the epoch)? No period at all
 * means "always".
 */
export function isAlertActive(alert, now) {
  if (alert.periods.length === 0) {
    return true;
  }
  return alert.periods.some(
    (p) => (p.start === undefined || p.start <= now) && (p.end === undefined || now <= p.end),
  );
}
