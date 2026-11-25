type ThrottleOptions = { max: number; windowMs: number };

export type LoginThrottle = {
  /** Seconds until the next attempt is allowed; 0 if not blocked. */
  retryAfterSeconds: () => number;
  recordFailure: () => void;
};

export type KeyedThrottle = {
  /** Seconds until the next attempt for `key` is allowed; 0 if not blocked. */
  retryAfterSeconds: (key: string) => number;
  recordFailure: (key: string) => void;
};

const DEFAULTS: ThrottleOptions = { max: 10, windowMs: 60_000 };

function retryAfter(failures: number[], { max, windowMs }: ThrottleOptions): number {
  const oldest = failures[0];
  if (failures.length < max || oldest === undefined) return 0;
  return Math.max(1, Math.ceil((oldest + windowMs - Date.now()) / 1000));
}

/**
 * Global brake counted in memory: from `max` failures within the window every attempt is
 * blocked. Expired failures drop out on the next failure, no timer.
 */
export function createLoginThrottle(options: ThrottleOptions = DEFAULTS): LoginThrottle {
  let failures: number[] = [];
  const recent = (): number[] => failures.filter((t) => t > Date.now() - options.windowMs);

  return {
    retryAfterSeconds: () => retryAfter(recent(), options),
    recordFailure: () => {
      failures = [...recent(), Date.now()];
    },
  };
}

/** Like {@link createLoginThrottle}, counted per key; keys without recent failures are dropped. */
export function createKeyedThrottle(options: ThrottleOptions): KeyedThrottle {
  const failures = new Map<string, number[]>();
  const recent = (key: string): number[] =>
    (failures.get(key) ?? []).filter((t) => t > Date.now() - options.windowMs);

  return {
    retryAfterSeconds: (key) => retryAfter(recent(key), options),
    recordFailure: (key) => {
      for (const k of failures.keys()) {
        const active = recent(k);
        if (active.length === 0) failures.delete(k);
        else failures.set(k, active);
      }
      failures.set(key, [...recent(key), Date.now()]);
    },
  };
}
