// A single D1 row coordinates all Worker instances. The next poll time also
// identifies the writer, so a late response cannot overwrite a newer refresh.
const interval = 30000;
const metadata = `next_poll AS nextPoll, checked_at AS checkedAt,
  last_success_at AS lastSuccessAt, feed_at AS feedAt, rejected, failure, format`;

async function unpack(row) {
  const {payload, ...result} = row;
  if (row.failure) return {...result, vehicles: null};
  const stream = new Response(new Uint8Array(payload)).body.pipeThrough(new DecompressionStream('gzip'));
  return {...result, vehicles: await new Response(stream).json()};
}

export async function reservePoll(db, start, cached) {
  const nextPoll = start + interval;
  // The local development server runs in one process without a D1 binding.
  if (!db) return {owner: true, previous: cached, nextPoll};
  const previous = await db.prepare(`
    INSERT INTO bengaluru_fleet (id, next_poll, refreshing) VALUES (1, ?, 1)
    ON CONFLICT(id) DO UPDATE SET next_poll = excluded.next_poll, refreshing = 1
    WHERE next_poll <= ?
    RETURNING ${metadata}
  `).bind(nextPoll, start).first();
  if (previous) return {owner: true, previous, nextPoll};

  const row = await db.prepare(`SELECT ${metadata}, refreshing, payload FROM bengaluru_fleet WHERE id = 1`).first();
  if (row.refreshing) {
    // A cancelled owner can leave the flag set until the lease expires.
    // Never present an old payload as the outcome of a new check.
    row.nextPoll = Math.min(row.nextPoll, start + 2000);
    if (!row.checkedAt || start - row.checkedAt * 1000 > interval + 10000) {
      row.failure = 'refreshing';
    }
  }
  return {owner: false, result: await unpack(row)};
}

export async function saveResult(db, result) {
  if (!db) return;
  let payload = null;
  if (result.vehicles) {
    const stream = Response.json(result.vehicles).body.pipeThrough(new CompressionStream('gzip'));
    payload = await new Response(stream).arrayBuffer();
  }
  const saved = await db.prepare(`
    UPDATE bengaluru_fleet SET refreshing = 0, checked_at = ?, last_success_at = ?,
      feed_at = ?, rejected = ?, failure = ?, format = ?, payload = ?
    WHERE id = 1 AND next_poll = ? RETURNING id
  `).bind(result.checkedAt, result.lastSuccessAt, result.feedAt, result.rejected,
    result.failure, result.format, payload, result.nextPoll).first();
  if (!saved) throw new Error('Feed refresh superseded');
}
