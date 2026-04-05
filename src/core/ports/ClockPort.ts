/**
 * Port interface for time. Virtual time for tests, real time in production.
 */

export interface ClockPort {
  now(): number;
  isoNow(): string;
}

/** Real clock implementation. */
export const realClock: ClockPort = {
  now: () => Date.now(),
  isoNow: () => new Date().toISOString(),
};
