import { Location } from './Location';

/**
 * Route model for navigation and traffic estimation
 */
export interface Route {
  /** Unique route identifier */
  id: string;
  /** Ordered list of waypoints along the route */
  waypoints: Location[];
  /** Total distance in kilometers */
  distance: number;
  /** Estimated duration in minutes */
  estimatedDuration: number;
  /** Risk level assessment */
  riskLevel: RiskLevel;
  /** Active restrictions on this route */
  restrictions: Restriction[];
}

/**
 * Risk level enumeration
 */
export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Route restriction model
 */
export interface Restriction {
  /** Restriction type */
  type: RestrictionType;
  /** Time window when restriction applies */
  timeWindow: TimeRange;
  /** Affected location or area */
  location: Location;
  /** Description of the restriction */
  description: string;
}

/**
 * Restriction types
 */
export enum RestrictionType {
  RIGHT_TURN_PROHIBITED = 'right_turn_prohibited',
  SCHOOL_ZONE = 'school_zone',
  CONSTRUCTION = 'construction',
  ENFORCEMENT_ZONE = 'enforcement_zone',
  FLOOD_PRONE = 'flood_prone',
  MARKET_HOURS = 'market_hours'
}

/**
 * Time range model
 */
export interface TimeRange {
  /** Start time in HH:MM format */
  startTime: string;
  /** End time in HH:MM format */
  endTime: string;
  /** Days of week (0=Sunday, 6=Saturday) */
  daysOfWeek: number[];
}