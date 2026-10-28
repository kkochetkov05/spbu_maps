import { destinationTitle, type Destination } from './map.ts';

function normalized(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g, '').replace(/a/g, 'а');
}
export function searchRooms<T extends Destination>(rooms: readonly T[], query: string): T[] {
  const text = normalized(query);
  if (!text) return [];
  return rooms.filter((room) => normalized(destinationTitle(room)).startsWith(text)
    || (room.name && normalized(room.name).includes(text)) || room.aliases?.some((alias) => normalized(alias).includes(text)))
    .sort((a, b) => Number(normalized(destinationTitle(b)) === text) - Number(normalized(destinationTitle(a)) === text)
      || destinationTitle(a).localeCompare(destinationTitle(b), 'ru', { numeric: true }));
}
export function exactRoomNumber<T extends Destination>(rooms: readonly T[], query: string): T | undefined {
  const text = normalized(query);
  if (!text) return undefined;
  const matches = rooms.filter((room) => normalized(destinationTitle(room)) === text);
  return matches.length === 1 ? matches[0] : undefined;
}
