type Entry<T> = { value: T; at: number };

export function createCache<T>(ttl: number, capacity = 128) {
  const entries = new Map<string, Entry<T>>();
  const pending = new Map<string, Promise<T>>();
  return async function load(key: string, fetchValue: () => Promise<T>) {
    const old = entries.get(key);
    if (old && Date.now() - old.at < ttl) return { value: old.value, stale: false };
    let refresh = pending.get(key);
    if (!refresh) {
      refresh = Promise.resolve()
        .then(fetchValue)
        .then((value) => {
          entries.delete(key);
          if (entries.size >= capacity) {
            const first = entries.keys().next();
            if (!first.done) entries.delete(first.value);
          }
          entries.set(key, { value, at: Date.now() });
          return value;
        })
        .finally(() => pending.delete(key));
      pending.set(key, refresh);
    }
    try {
      return { value: await refresh, stale: false };
    } catch (error) {
      if (old) return { value: old.value, stale: true };
      throw error;
    }
  };
}
