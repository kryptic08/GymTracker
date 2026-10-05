let counter = 0;

/**
 * Collision-resistant local id. No server, no crypto dependency needed —
 * a monotonic-ish counter plus time plus a random suffix is plenty for a
 * single-device, single-user database.
 */
export function createId(prefix: string): string {
  counter = (counter + 1) % 0xffff;
  const time = Date.now().toString(36);
  const seq = counter.toString(36).padStart(3, '0');
  const rand = Math.floor(Math.random() * 0xffffff)
    .toString(36)
    .padStart(4, '0');
  return `${prefix}_${time}${seq}${rand}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
