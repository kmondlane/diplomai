// What one visitor may do. In memory, so it covers one server process.
export const LIMITS = Object.freeze({
  lineLength: 500, // characters in one line
  linesPerMinute: 30,
  startsPerMinute: 10,
  openCalls: 1000, // across all visitors
  openCallsPerVisitor: 20, // one more drops that visitor's oldest
});

// Who a request comes from. One home or server usually has a whole block of IPv6
// addresses (a /64), so the block counts as one visitor.
export function visitorOf(ip = '') {
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1];
  if (!ip.includes(':')) return ip;
  const [start, end] = ip.split('%')[0].split('::');
  const groups = start ? start.split(':') : [];
  if (end !== undefined) {
    const last = end ? end.split(':') : [];
    while (groups.length + last.length < 8) groups.push('0');
    groups.push(...last);
  }
  return groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(':');
}

// Lets each visitor through `max` times in any minute.
export function perMinute(max, message) {
  const seen = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const visitor = visitorOf(req.ip);
    const recent = (seen.get(visitor) ?? []).filter((time) => now - time < 60_000);
    if (recent.length >= max) {
      const wait = Math.ceil((60_000 - (now - recent[0])) / 1000);
      seen.set(visitor, recent);
      return res.set('Retry-After', String(wait)).status(429).json({ error: message });
    }
    recent.push(now);
    seen.set(visitor, recent);
    // Forget visitors who have gone quiet, so the list cannot grow for ever.
    if (seen.size > 10_000) {
      for (const [quiet, times] of seen) if (now - times.at(-1) >= 60_000) seen.delete(quiet);
    }
    next();
  };
}
