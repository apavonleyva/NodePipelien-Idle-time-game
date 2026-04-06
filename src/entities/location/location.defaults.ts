import type { Location } from '@shared/location';

export function createLocationDefaults(id: string): Location {
  return {
    id,
    name: 'Unnamed Location',
    description: 'A place waiting to be discovered.',
  };
}
