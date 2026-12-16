const buckets = new Map<string, number[]>();
export function allowSocketAction(
  key: string,
  limit = 20,
  windowMs = 10_000,
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const list = (buckets.get(key) || []).filter((t) => t > cutoff);
  if (list.length >= limit) {
    buckets.set(key, list);
    return false;
  }
  list.push(now);
  buckets.set(key, list);
  return true;
}
