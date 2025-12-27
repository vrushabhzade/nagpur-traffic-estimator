import { TrafficZone } from './TrafficZone';
import { Location, GeoPolygon } from './Location';

/**
 * Administrative data models for zone and boundary management
 */

/**
 * Ward mapping data structure
 */
export interface Ward {
  /** Ward identifier (1-145) */
  id: string;
  /** Ward name */
  name: string;
  /** Parent zone ID */
  zoneId: string;
  /** Ward boundaries */
  boundaries: GeoPolygon;
  /** Population density */
  populationDensity: number;
  /** Last updated timestamp */
  lastUpdated: Date;
}

/**
 * Construction project data
 */
export interface ConstructionProject {
  /** Project identifier */
  id: string;
  /** Project name */
  name: string;
  /** Project type */
  type: ConstructionType;
  /** Project location */
  location: Location;
  /** Current phase */
  currentPhase: ConstructionPhase;
  /** Expected completion date */
  expectedCompletion: Date;
  /** Traffic impact level (0-1) */
  trafficImpact: number;
  /** Affected routes */
  affectedRoutes: string[];
  /** Last status update */
  lastUpdated: Date;
}

/**
 * Construction project types
 */
export enum ConstructionType {
  FLYOVER = 'flyover',
  UNDERPASS = 'underpass',
  ROAD_WIDENING = 'road_widening',
  BRIDGE = 'bridge',
  SIGNAL_UPGRADE = 'signal_upgrade'
}

/**
 * Construction phases
 */
export enum ConstructionPhase {
  PLANNING = 'planning',
  FOUNDATION = 'foundation',
  STRUCTURE = 'structure',
  FINISHING = 'finishing',
  COMPLETED = 'completed',
  SUSPENDED = 'suspended'
}

/**
 * Enforcement pattern data
 */
export interface EnforcementPattern {
  /** Pattern identifier */
  id: string;
  /** Zone ID where enforcement occurs */
  zoneId: string;
  /** Enforcement location */
  location: Location;
  /** Enforcement type */
  type: EnforcementType;
  /** Active time slots */
  activeTimeSlots: TimeSlotRange[];
  /** Violation frequency data */
  violationFrequency: ViolationData[];
  /** Last updated timestamp */
  lastUpdated: Date;
}

/**
 * Enforcement types
 */
export enum EnforcementType {
  SPEED_CAMERA = 'speed_camera',
  RED_LIGHT_CAMERA = 'red_light_camera',
  MANUAL_CHECKING = 'manual_checking',
  E_CHALLAN = 'e_challan',
  VEHICLE_MODIFICATION = 'vehicle_modification'
}

/**
 * Time slot definition for administrative scheduling
 */
export interface TimeSlotRange {
  /** Start time (24-hour format) */
  startTime: string;
  /** End time (24-hour format) */
  endTime: string;
  /** Days of week (0=Sunday, 6=Saturday) */
  daysOfWeek: number[];
}

/**
 * Violation data structure
 */
export interface ViolationData {
  /** Violation type */
  violationType: string;
  /** Count of violations */
  count: number;
  /** Time period for the count */
  period: string;
  /** Fine amount */
  fineAmount: number;
}

/**
 * Zone update request
 */
export interface ZoneUpdateRequest {
  /** Zone to update */
  zoneId: string;
  /** Updated zone data */
  updates: Partial<TrafficZone>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}

/**
 * Ward mapping update request
 */
export interface WardMappingUpdateRequest {
  /** Ward to update */
  wardId: string;
  /** New zone assignment (if changing) */
  newZoneId?: string;
  /** Updated ward data */
  updates: Partial<Ward>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}

/**
 * Construction project update request
 */
export interface ConstructionUpdateRequest {
  /** Project to update */
  projectId: string;
  /** Updated project data */
  updates: Partial<ConstructionProject>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}

/**
 * Enforcement pattern update request
 */
export interface EnforcementUpdateRequest {
  /** Pattern to update */
  patternId: string;
  /** Updated pattern data */
  updates: Partial<EnforcementPattern>;
  /** Reason for update */
  reason: string;
  /** Updated by (admin user) */
  updatedBy: string;
}