/**
 * Geographic utility functions for Nagpur Traffic Estimator
 */

import { Location, GeoPolygon } from '../models';
import { NAGPUR_CONSTANTS } from './constants';

/**
 * Calculate distance between two locations using Haversine formula
 * @param loc1 First location
 * @param loc2 Second location
 * @returns Distance in kilometers
 */
export function calculateDistance(loc1: Location, loc2: Location): number;
/**
 * Calculate distance between two coordinate pairs
 * @param lat1 First latitude
 * @param lon1 First longitude
 * @param lat2 Second latitude
 * @param lon2 Second longitude
 * @returns Distance in kilometers
 */
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number;
export function calculateDistance(
  lat1OrLoc1: number | Location,
  lon1OrLoc2?: number | Location,
  lat2?: number,
  lon2?: number
): number {
  let lat1: number, lon1: number, lat2Val: number, lon2Val: number;
  
  if (typeof lat1OrLoc1 === 'object' && typeof lon1OrLoc2 === 'object') {
    // Location objects
    lat1 = lat1OrLoc1.latitude;
    lon1 = lat1OrLoc1.longitude;
    lat2Val = lon1OrLoc2.latitude;
    lon2Val = lon1OrLoc2.longitude;
  } else if (typeof lat1OrLoc1 === 'number' && typeof lon1OrLoc2 === 'number' && 
             typeof lat2 === 'number' && typeof lon2 === 'number') {
    // Coordinate values
    lat1 = lat1OrLoc1;
    lon1 = lon1OrLoc2;
    lat2Val = lat2;
    lon2Val = lon2;
  } else {
    throw new Error('Invalid arguments for calculateDistance');
  }

  // Validate inputs
  if (!isFinite(lat1) || !isFinite(lon1) || !isFinite(lat2Val) || !isFinite(lon2Val)) {
    return NaN;
  }
  
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2Val - lat1);
  const dLon = toRadians(lon2Val - lon1);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2Val)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Check if a location is within Nagpur city bounds
 */
export function isWithinNagpurBounds(location: Location): boolean {
  const { latitude, longitude } = location;
  
  // Check for invalid coordinates
  if (!isFinite(latitude) || !isFinite(longitude)) {
    return false;
  }
  
  const bounds = NAGPUR_CONSTANTS.CITY_BOUNDS;
  
  return latitude >= bounds.SOUTH &&
         latitude <= bounds.NORTH &&
         longitude >= bounds.WEST &&
         longitude <= bounds.EAST;
}

/**
 * Calculate bearing between two locations
 * @param from Starting location
 * @param to Ending location
 * @returns Bearing in degrees (0-360)
 */
export function calculateBearing(from: Location, to: Location): number {
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);
  
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  
  let bearing = Math.atan2(y, x);
  bearing = (bearing * 180 / Math.PI + 360) % 360;
  
  return bearing;
}

/**
 * Check if a point is inside a polygon using ray casting algorithm
 */
export function isPointInPolygon(point: Location, polygon: GeoPolygon): boolean {
  const { latitude: x, longitude: y } = point;
  const vertices = polygon.coordinates;
  let inside = false;
  
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const [xi, yi] = vertices[i];
    const [xj, yj] = vertices[j];
    
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  
  return inside;
}

/**
 * Get distance from Zero Mile Monument (central reference point)
 */
export function getDistanceFromZeroMile(location: Location): number {
  const zeroMile: Location = {
    latitude: NAGPUR_CONSTANTS.ZERO_MILE.latitude,
    longitude: NAGPUR_CONSTANTS.ZERO_MILE.longitude,
    address: 'Zero Mile Monument',
    ward: 'Central',
    zone: '1',
    landmarks: ['Zero Mile Monument']
  };
  
  return calculateDistance(location, zeroMile);
}

/**
 * Create a circular area around a point
 */
export function createCircularArea(center: Location, radiusKm: number, points: number = 32): GeoPolygon {
  const coordinates: [number, number][] = [];
  const R = 6371; // Earth's radius in km
  
  for (let i = 0; i < points; i++) {
    const angle = (i * 2 * Math.PI) / points;
    
    // Calculate offset in degrees
    const dLat = (radiusKm / R) * (180 / Math.PI);
    const dLon = (radiusKm / R) * (180 / Math.PI) / Math.cos(center.latitude * Math.PI / 180);
    
    const lat = center.latitude + dLat * Math.cos(angle);
    const lon = center.longitude + dLon * Math.sin(angle);
    
    coordinates.push([lon, lat]);
  }
  
  // Close the polygon
  coordinates.push(coordinates[0]);
  
  return { coordinates };
}

/**
 * Find the closest location from a list of locations
 */
export function findClosestLocation(target: Location, locations: Location[]): Location | null {
  if (locations.length === 0) return null;
  
  let closest = locations[0];
  let minDistance = calculateDistance(target, closest);
  
  for (let i = 1; i < locations.length; i++) {
    const distance = calculateDistance(target, locations[i]);
    if (distance < minDistance) {
      minDistance = distance;
      closest = locations[i];
    }
  }
  
  return closest;
}

/**
 * Get locations within a certain radius
 */
export function getLocationsWithinRadius(
  center: Location,
  locations: Location[],
  radiusKm: number
): Location[] {
  return locations.filter(location => 
    calculateDistance(center, location) <= radiusKm
  );
}

/**
 * Calculate the center point of multiple locations
 */
export function calculateCenterPoint(locations: Location[]): Location | null {
  if (locations.length === 0) return null;
  
  let totalLat = 0;
  let totalLon = 0;
  
  locations.forEach(location => {
    totalLat += location.latitude;
    totalLon += location.longitude;
  });
  
  return {
    latitude: totalLat / locations.length,
    longitude: totalLon / locations.length,
    address: 'Center Point',
    ward: 'Calculated',
    zone: 'Calculated',
    landmarks: []
  };
}

/**
 * Determine which zone a location belongs to based on zone boundaries
 */
export function determineLocationZone(location: Location, zones: Array<{ id: string; boundaries: GeoPolygon }>): string | null {
  for (const zone of zones) {
    if (isPointInPolygon(location, zone.boundaries)) {
      return zone.id;
    }
  }
  return null;
}

/**
 * Validate that a location is within the specified zone boundaries
 */
export function validateLocationInZone(location: Location, zone: { id: string; boundaries: GeoPolygon }): boolean {
  return isPointInPolygon(location, zone.boundaries);
}

/**
 * Calculate polygon area (approximate, for validation purposes)
 */
export function calculatePolygonArea(polygon: GeoPolygon): number {
  const coords = polygon.coordinates;
  if (coords.length < 3) return 0;
  
  let area = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const [x1, y1] = coords[i];
    const [x2, y2] = coords[i + 1];
    area += (x1 * y2 - x2 * y1);
  }
  
  return Math.abs(area) / 2;
}

/**
 * Check if two polygons overlap
 */
export function doPolygonsOverlap(poly1: GeoPolygon, poly2: GeoPolygon): boolean {
  // Simple check: see if any vertex of poly1 is inside poly2 or vice versa
  for (const coord of poly1.coordinates) {
    const testPoint: Location = {
      latitude: coord[1],
      longitude: coord[0],
      address: 'test',
      ward: 'test',
      zone: 'test',
      landmarks: []
    };
    if (isPointInPolygon(testPoint, poly2)) {
      return true;
    }
  }
  
  for (const coord of poly2.coordinates) {
    const testPoint: Location = {
      latitude: coord[1],
      longitude: coord[0],
      address: 'test',
      ward: 'test',
      zone: 'test',
      landmarks: []
    };
    if (isPointInPolygon(testPoint, poly1)) {
      return true;
    }
  }
  
  return false;
}
/**
 * Check if a location is within a geographic area
 */
export function isLocationInArea(location: Location, area: { boundary: GeoPolygon }): boolean {
  return isPointInPolygon(location, area.boundary);
}