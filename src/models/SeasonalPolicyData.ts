import { Location, GeoPolygon } from './Location';
import { TimeSlotRange } from './AdministrativeData';

/**
 * Seasonal and policy management data models
 */

/**
 * Monsoon flood zone mapping
 */
export interface FloodZone {
  /** Zone identifier */
  id: string;
  /** Zone name */
  name: string;
  /** Geographic boundaries */
  boundaries: GeoPolygon;
  /** Flood risk level (0-1) */
  riskLevel: number;
  /** Historical flood data */
  historicalFloods: FloodEvent[];
  /** Drainage capacity */
  drainageCapacity: number;
  /** Last updated timestamp */
  lastUpdated: Date;
}

/**
 * Historical flood event data
 */
export interface FloodEvent {
  /** Event date */
  date: Date;
  /** Water level in cm */
  waterLevel: number;
  /** Duration in hours */
  duration: number;
  /** Traffic impact severity (0-1) */
  trafficImpact: number;
}

/**
 * Market timing schedule
 */
export interface MarketSchedule {
  /** Market identifier */
  id: string;
  /** Market name */
  name: string;
  /** Market location */
  location: Location;
  /** Market type */
  type: MarketType;
  /** Operating hours */
  operatingHours: TimeSlotRange[];
  /** Peak hours with higher traffic */
  peakHours: TimeSlotRange[];
  /** Seasonal variations */
  seasonalVariations: SeasonalVariation[];
  /** Traffic impact multiplier during peak hours */
  peakTrafficMultiplier: number;
  /** Last updated timestamp */
  lastUpdated: Date;
}

/**
 * Market types
 */
export enum MarketType {
  COTTON = 'cotton',
  VEGETABLE = 'vegetable',
  WHOLESALE = 'wholesale',
  RETAIL = 'retail',
  GRAIN = 'grain',
  CLOTH = 'cloth'
}

/**
 * Seasonal variation data
 */
export interface SeasonalVariation {
  /** Season identifier */
  season: Season;
  /** Traffic multiplier for this season */
  trafficMultiplier: number;
  /** Modified operating hours */
  modifiedHours?: TimeSlotRange[];
  /** Special considerations */
  notes: string;
}

/**
 * Seasons in Nagpur
 */
export enum Season {
  SUMMER = 'summer',      // March-June
  MONSOON = 'monsoon',    // July-September  
  POST_MONSOON = 'post_monsoon', // October-November
  WINTER = 'winter'       // December-February
}

/**
 * Traffic policy configuration
 */
export interface TrafficPolicy {
  /** Policy identifier */
  id: string;
  /** Policy name */
  name: string;
  /** Policy type */
  type: PolicyType;
  /** Affected zones */
  affectedZones: string[];
  /** Policy rules */
  rules: PolicyRule[];
  /** Effective date range */
  effectiveFrom: Date;
  effectiveTo?: Date;
  /** Last updated timestamp */
  lastUpdated: Date;
}

/**
 * Policy types
 */
export enum PolicyType {
  PEAK_HOUR_RESTRICTION = 'peak_hour_restriction',
  SIGNAL_TIMING = 'signal_timing',
  VEHICLE_RESTRICTION = 'vehicle_restriction',
  SPEED_LIMIT = 'speed_limit',
  PARKING_RESTRICTION = 'parking_restriction',
  ROUTE_DIVERSION = 'route_diversion'
}

/**
 * Policy rule definition
 */
export interface PolicyRule {
  /** Rule identifier */
  id: string;
  /** Rule description */
  description: string;
  /** Time slots when rule applies */
  applicableTimeSlots: TimeSlotRange[];
  /** Days of week when rule applies */
  applicableDays: number[];
  /** Rule parameters */
  parameters: PolicyParameters;
  /** Penalty for violation */
  penalty?: string;
}

/**
 * Policy parameters (flexible structure for different policy types)
 */
export interface PolicyParameters {
  /** Speed limit (for speed limit policies) */
  speedLimit?: number;
  /** Restricted vehicle types (for vehicle restriction policies) */
  restrictedVehicles?: string[];
  /** Signal timing (for signal timing policies) */
  signalTiming?: SignalTiming;
  /** Fine amount (for various policies) */
  fineAmount?: number;
  /** Additional parameters */
  [key: string]: any;
}

/**
 * Signal timing configuration
 */
export interface SignalTiming {
  /** Red light duration in seconds */
  redDuration: number;
  /** Green light duration in seconds */
  greenDuration: number;
  /** Yellow light duration in seconds */
  yellowDuration: number;
  /** Cycle time in seconds */
  cycleTime: number;
  /** Blinker mode active */
  blinkerMode?: boolean;
  /** Blinker mode time slots */
  blinkerTimeSlots?: TimeSlotRange[];
}

/**
 * Flood zone update request
 */
export interface FloodZoneUpdateRequest {
  /** Zone to update */
  zoneId: string;
  /** Updated zone data */
  updates: Partial<FloodZone>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}

/**
 * Market schedule update request
 */
export interface MarketScheduleUpdateRequest {
  /** Market to update */
  marketId: string;
  /** Updated schedule data */
  updates: Partial<MarketSchedule>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}

/**
 * Traffic policy update request
 */
export interface TrafficPolicyUpdateRequest {
  /** Policy to update */
  policyId: string;
  /** Updated policy data */
  updates: Partial<TrafficPolicy>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}