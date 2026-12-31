import type { Clock } from '@/shared/types';

export const systemClock: Clock = {
  now: () => new Date(),
};
