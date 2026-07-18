const ipRequestMap = new Map();
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LIMIT = 100;

export function rateLimiter(req, res, next) {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const now = Date.now();

  if (!ipRequestMap.has(ip)) {
    ipRequestMap.set(ip, []);
  }

  let timestamps = ipRequestMap.get(ip);

  // Filter timestamps to only keep those within the 15-minute window
  timestamps = timestamps.filter((time) => now - time < WINDOW_MS);

  if (timestamps.length >= MAX_LIMIT) {
    const oldestTimestamp = timestamps[0];
    const msUntilExpiry = WINDOW_MS - (now - oldestTimestamp);
    const retryAfterSeconds = Math.ceil(msUntilExpiry / 1000);

    res.set('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again later.',
      retryAfter: retryAfterSeconds,
    });
  }

  timestamps.push(now);
  ipRequestMap.set(ip, timestamps);
  next();
}
