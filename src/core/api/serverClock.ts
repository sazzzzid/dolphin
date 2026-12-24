let offsetMs = 0;

/** Call with each response's Date header. */
export function syncServerClock(dateHeader: unknown): void {
  const serverMs = typeof dateHeader === 'string' ? Date.parse(dateHeader) : Number.NaN;
  if (!Number.isNaN(serverMs)) {
    offsetMs = serverMs - Date.now();
  }
}

/** The current time by the server's clock, so a phone set to the wrong time still works. */
export function serverNowMs(): number {
  return Date.now() + offsetMs;
}
