import { Location } from './Location';

/**
 * Event model for traffic-affecting incidents
 */
export interface Event {
  /** Unique event identifier */
  id: string;
  /** Type of event */
  type: EventType;
  /** Event location */
  location: Location;
  /** Event start time */
  startTime: Date;
  /** Event end time */
  endTime: Date;
  /** Impact radius in kilometers */
  impactRadius: number;
  /** Traffic impact assessment */
  trafficImpact: TrafficImpact;
}

/**
 * Event types
 */
export enum EventType {
  SCHOOL = 'school',
  FESTIVAL = 'festival',
  CONSTRUCTION = 'construction',
  ENFORCEMENT = 'enforcement',
  SHOBHAYATRA = 'shobhayatra',
  MARKET = 'market',
  WEATHER = 'weather'
}

/**
 * Traffic impact assessment
 */
export interface TrafficImpact {
  /** Severity level (0-1) */
  severity: number;
  /** Expected delay in minutes */
  expectedDelay: number;
  /** Affected routes */
  affectedRoutes: string[];
  /** Recommended alternatives */
  alternatives: string[];
}