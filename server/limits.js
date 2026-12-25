// What one visitor may do. In memory, so it covers one server process.
export const LIMITS = Object.freeze({
  lineLength: 500, // characters in one line
  linesPerMinute: 30,
  startsPerMinute: 10,
  openCalls: 1000, // across all visitors
});

// Lets each visitor through `max` times in any minute.
export function perMinute(max, message) {
  const seen = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const recent = (seen.get(req.ip) ?? []).filter((time) => now - time < 60_000);
    if (recent.length >= max) {
      const wait = Math.ceil((60_000 - (now - recent[0])) / 1000);
      seen.set(req.ip, recent);
      return res.set('Retry-After', String(wait)).status(429).json({ error: message });
    }
    recent.push(now);
    seen.set(req.ip, recent);
    // Forget visitors who have gone quiet, so the list cannot grow for ever.
    if (seen.size > 10_000) {
      for (const [ip, times] of seen) if (now - times.at(-1) >= 60_000) seen.delete(ip);
    }
    next();
  };
}
