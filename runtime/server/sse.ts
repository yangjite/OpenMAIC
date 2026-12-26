/**
 * Server-sent events over a Node response: the only place that knows how a
 * frame is written to the wire.
 */
import type { ServerResponse } from 'node:http';

import type { StreamItem } from './handler';

/** A comment often enough that no intermediary takes the stream for idle. */
export const SSE_HEARTBEAT_INTERVAL_MS = 25_000;

/**
 * When to send a comment after a backlog as well. WebKit gives a page the last
 * tens of kilobytes of a burst only once more bytes arrive, so without one the
 * end of a long backlog, `caught_up` with it, waits for the next heartbeat.
 */
const AFTER_BACKLOG_MS = 100;

function encodeSse({ frame, cursor }: StreamItem<{ type: string }>): string {
  const id = cursor === undefined ? '' : `id: ${cursor}\n`;
  return `${id}event: ${frame.type}\ndata: ${JSON.stringify(frame)}\n\n`;
}

/**
 * Writes one frame. When the response takes it without backpressure this
 * returns undefined; otherwise it resolves once the write callback has come
 * (the frame was flushed on), or `signal` aborts.
 *
 * The write callback is used instead of the response's `drain` event: on a
 * corked Node HTTP response whose socket buffers, `drain` has been seen never
 * to fire although the response's buffer was empty and the socket drained
 * (`writableNeedDrain` stayed true), which left the stream stuck after the
 * first few hundred kilobytes. A write callback belongs to its write and
 * always comes.
 */
function writeFrame(
  res: ServerResponse,
  data: string,
  signal: AbortSignal,
): Promise<void> | undefined {
  let settled = false;
  let resolve: (() => void) | undefined;
  let onAbort: (() => void) | undefined;
  const settle = () => {
    if (settled) return;
    settled = true;
    if (onAbort) signal.removeEventListener('abort', onAbort);
    resolve?.();
  };
  const accepted = res.write(data, () => settle());
  if (accepted || settled || signal.aborted) return undefined;
  return new Promise<void>((done) => {
    resolve = done;
    onAbort = settle;
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Send `frames` until they end or `signal` aborts (the client went away, or
 * the runtime is stopping). The next frame is taken only when the socket
 * accepted the one before, so a slow client never makes the runtime buffer
 * its stream.
 */
export async function sendSse(
  res: ServerResponse,
  frames: AsyncIterable<StreamItem<{ type: string }>>,
  signal: AbortSignal,
  heartbeatIntervalMs = SSE_HEARTBEAT_INTERVAL_MS,
): Promise<void> {
  res.writeHead(200, {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-cache, no-transform',
    'x-content-type-options': 'nosniff',
    // A stream is the last answer on its connection.
    connection: 'close',
  });
  // The client learns the stream is open before its first frame.
  res.flushHeaders();
  const ping = () => {
    if (!res.writableEnded && !res.destroyed) res.write(': ping\n\n');
  };
  const heartbeat = setInterval(ping, heartbeatIntervalMs);
  let afterBacklog: ReturnType<typeof setTimeout> | undefined;
  try {
    for await (const item of frames) {
      if (signal.aborted) break;
      const waiting = writeFrame(res, encodeSse(item), signal);
      if (waiting) await waiting;
      if (item.frame.type === 'caught_up') afterBacklog = setTimeout(ping, AFTER_BACKLOG_MS);
    }
    res.end();
  } finally {
    clearInterval(heartbeat);
    clearTimeout(afterBacklog);
  }
}
