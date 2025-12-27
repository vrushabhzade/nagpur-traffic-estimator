/**
 * Core geographic location model for Nagpur city
 */
export interface Location {
  /** Latitude coordinate */
  latitude: number;
  /** Longitude coordinate */
  longitude: number;
  /** Human-readable address */
  address: string;
  /** Ward identifier (1-145) */
  ward: string;
  /** Administrative zone identifier (1-11) */
  zone: string;
  /** Local landmarks for navigation reference */
  landmarks: string[];
}

/**
 * Geographic polygon for zone boundaries
 */
export interface GeoPolygon {
  /** Array of coordinate pairs forming the polygon boundary */
  coordinates: [number, number][];
}

/**
 * Geographic area definition
 */
export interface GeographicArea {
  /** Area identifier */
  id: string;
  /** Area name */
  name: string;
  /** Boundary polygon */
  boundary: GeoPolygon;
  /** Center point of the area */
  center: Location;
}