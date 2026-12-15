// Tiny protobuf ENCODER used to build GTFS-RT feeds for the tests (the code
// under test only decodes). No network in the tests: `mockFeeds` answers the
// fetch calls with these bytes.

function varint(n) {
  const out = [];
  let value = n;
  while (value >= 128) {
    out.push((value % 128) | 0x80);
    value = Math.floor(value / 128);
  }
  out.push(value);
  return Buffer.from(out);
}
const key = (field, wire) => varint(field * 8 + wire);
const num = (field, n) => Buffer.concat([key(field, 0), varint(n)]);
const bytes = (field, payload) => {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
  return Buffer.concat([key(field, 2), varint(body.length), body]);
};
const cat = (...parts) => Buffer.concat(parts);

const translated = (value, language = 'fr') => bytes(1, cat(bytes(1, value), bytes(2, language)));

export function alertEntity({ id, header, description = '', effect = 4, routes = [], period }) {
  const alert = cat(
    ...(period
      ? [
          bytes(
            1,
            cat(
              ...[period.start && num(1, period.start), period.end && num(2, period.end)].filter(
                Boolean,
              ),
            ),
          ),
        ]
      : []),
    ...routes.map((r) => bytes(5, bytes(2, r))),
    num(7, effect),
    bytes(10, translated(header)),
    bytes(11, translated(description)),
  );
  return bytes(2, cat(bytes(1, id), bytes(5, alert)));
}

export function vehicleEntity(id) {
  return bytes(2, cat(bytes(1, id), bytes(4, bytes(1, bytes(1, 'trip')))));
}

export function tripUpdateEntity(id, stopTimes) {
  const updates = stopTimes.map(({ stopId, time }) =>
    bytes(2, cat(bytes(4, stopId), bytes(3, num(2, time)))),
  );
  return bytes(2, cat(bytes(1, id), bytes(3, cat(bytes(1, bytes(5, 'L1')), ...updates))));
}

export const feed = (...entities) => cat(bytes(1, num(1, 0)), ...entities);

/** Answer the three feeds of src/tcat.js with the given bytes. */
export function mockFeeds(t, { alerts, vehicles, tripUpdates }) {
  const bodies = {
    81542: alerts ?? feed(),
    81543: vehicles ?? feed(),
    81544: tripUpdates ?? feed(),
  };
  t.mock.method(globalThis, 'fetch', async (url) => {
    const body = bodies[String(url).match(/resources\/(\d+)\//)[1]];
    return {
      ok: true,
      arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.length),
    };
  });
}
