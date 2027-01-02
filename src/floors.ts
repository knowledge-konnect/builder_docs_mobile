// The floor as the website writes it on a booking: 1 is 1st Floor. The API compares this with the flat.
export function floorName(floor: number | null) {
  if (floor === null) return '';
  if (floor === 0) return 'Ground Floor';
  if (floor === -1 || floor === -2) return `Basement ${floor}`;
  const end = floor % 100 >= 11 && floor % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][Math.min(floor % 10, 3)] ?? 'th');
  return `${floor}${end} Floor`;
}
