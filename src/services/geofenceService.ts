import { BarterItem } from './mockData';

/**
 * Calculates the geodetic distance between two coordinates using the Haversine formula.
 * Returns distance in kilometers.
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
      
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // in km
  
  return parseFloat(distance.toFixed(2));
}

/**
 * Checks if a target location is within a certain radius of a center location.
 */
export function isWithinRadius(
  centerLat: number,
  centerLng: number,
  targetLat: number,
  targetLng: number,
  radiusKm: number
): boolean {
  return calculateDistance(centerLat, centerLng, targetLat, targetLng) <= radiusKm;
}

/**
 * Filters items list to only return those within the geofence radius.
 */
export function filterItemsByGeofence(
  items: BarterItem[],
  userLat: number,
  userLng: number,
  radiusKm: number
): (BarterItem & { distance: number })[] {
  return items
    .map(item => {
      const distance = calculateDistance(userLat, userLng, item.lat, item.lng);
      return { ...item, distance };
    })
    .filter(item => item.distance <= radiusKm)
    .sort((a, b) => a.distance - b.distance);
}
