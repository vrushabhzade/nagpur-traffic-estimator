/**
 * Traffic pattern model for zone-specific analysis
 */
export interface TrafficPattern {
  /** Zone identifier */
  zoneId: string;
  /** Time slot for this pattern */
  timeSlot: TimeSlot;
  /** Average speed in km/h */
  averageSpeed: number;
  /** Congestion level (0-1) */
  congestionLevel: CongestionLevel;
  /** Reliability score (0-1) */
  reliability: number;
  /** Seasonal variation factor */
  seasonalVariation: number;
}

/**
 * Time slot definition
 */
export interface TimeSlot {
  /** Hour of day (0-23) */
  hour: number;
  /** Day of week (0=Sunday, 6=Saturday) */
  dayOfWeek: number;
  /** Week of year for seasonal patterns */
  weekOfYear?: number;
}

/**
 * Congestion level enumeration
 */
export enum CongestionLevel {
  FREE_FLOW = 'free_flow',
  LIGHT = 'light',
  MODERATE = 'moderate',
  HEAVY = 'heavy',
  SEVERE = 'severe'
}

/**
 * Travel estimate model
 */
export interface TravelEstimate {
  /** Estimated duration in minutes */
  estimatedDuration: number;
  /** Confidence level (0-1) */
  confidenceLevel: number;
  /** Alternative routes */
  alternateRoutes: Route[];
  /** Risk factors affecting this estimate */
  riskFactors: RiskFactor[];
}

/**
 * Risk factor model
 */
export interface RiskFactor {
  /** Type of risk */
  type: RiskFactorType;
  /** Impact severity (0-1) */
  severity: number;
  /** Description of the risk */
  description: string;
  /** Affected time window */
  timeWindow?: TimeRange;
}

/**
 * Risk factor types
 */
export enum RiskFactorType {
  WEATHER = 'weather',
  CONSTRUCTION = 'construction',
  EVENT = 'event',
  ENFORCEMENT = 'enforcement',
  SCHOOL_TRAFFIC = 'school_traffic',
  MARKET_CONGESTION = 'market_congestion'
}

// Import TimeRange from Route model
import { TimeRange, Route } from './Route';