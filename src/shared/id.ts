import { randomUUID } from 'expo-crypto';

import type { IdGenerator } from '@/shared/types';

/** A new random UUID from the platform's secure generator. */
export const newId: IdGenerator = () => randomUUID();
