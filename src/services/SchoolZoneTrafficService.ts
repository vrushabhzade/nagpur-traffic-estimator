/**
 * School Zone Traffic Service for handling school-specific traffic patterns
 */

import { Location, TimeRange, RiskFactor, RiskFactorType } from '../models';
import { 
  isSchoolHours, 
  formatTimeHHMM, 
  isTimeInRange, 
  getDayOfWeek 
} from '../utils/dateUtils';
import { NAGPUR_CONSTANTS, TRAFFIC_CONSTANTS } from '../utils/constants';
import { calculateDistance, getLocationsWithinRadius } from '../utils/geoUtils';

/**
 * School zone definition
 */
export interface SchoolZone {
  /** School identifier */
  id: string;
  /** School name */
  name: string;
  /** School location */
  location: Location;
  /** Impact radius in kilometers */
  impactRadius: number;
  /** School operating hours */
  operatingHours: {
    morning: TimeRange;
    afternoon: TimeRange;
  };
  /** Days when school is active */
  activeDays: number[]; // 0=Sunday, 6=Saturday
  /** Traffic impact severity (0-1) */
  impactSeverity: number;
}

/**
 * School traffic impact assessment
 */
export interface SchoolTrafficImpact {
  /** Whether route passes through school zones */
  affectedBySchoolZones: boolean;
  /** List of affected school zones */
  affectedZones: SchoolZone[];
  /** Estimated delay in minutes */
  estimatedDelay: number;
  /** Risk factors related to school traffic */
  riskFactors: RiskFactor[];
  /** Recommended departure time adjustment */
  departureTimeAdjustment: number; // minutes earlier
}

/**
 * Service for handling school zone traffic patterns and delays
 */
export class SchoolZoneTrafficService {
  private schoolZones: SchoolZone[] = [];

  constructor() {
    this.initializeSchoolZones();
  }

  /**
   * Initialize known school zones in Nagpur
   */
  private initializeSchoolZones(): void {
    // Major schools in different zones with their impact characteristics
    this.schoolZones = [
      {
        id: 'school_1',
        name: 'Somalwar High School',
        location: {
          latitude: 21.1458,
          longitude: 79.0882,
          address: 'Kingsway, Nagpur',
          ward: '45',
          zone: '4',
          landmarks: ['Kingsway', 'Civil Lines']
        },
        impactRadius: 0.5,
        operatingHours: {
          morning: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          },
          afternoon: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          }
        },
        activeDays: [1, 2, 3, 4, 5], // Monday to Friday
        impactSeverity: 0.8
      },
      {
        id: 'school_2',
        name: 'St. Francis De Sales High School',
        location: {
          latitude: 21.1520,
          longitude: 79.0850,
          address: 'Seminary Hills, Nagpur',
          ward: '52',
          zone: '5',
          landmarks: ['Seminary Hills', 'Medical College']
        },
        impactRadius: 0.4,
        operatingHours: {
          morning: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          },
          afternoon: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          }
        },
        activeDays: [1, 2, 3, 4, 5],
        impactSeverity: 0.7
      },
      {
        id: 'school_3',
        name: 'Bhavan\'s B.P. Vidya Mandir',
        location: {
          latitude: 21.1350,
          longitude: 79.0750,
          address: 'Dharampeth, Nagpur',
          ward: '38',
          zone: '3',
          landmarks: ['Dharampeth', 'Peth Area']
        },
        impactRadius: 0.6,
        operatingHours: {
          morning: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          },
          afternoon: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          }
        },
        activeDays: [1, 2, 3, 4, 5],
        impactSeverity: 0.9 // Higher impact due to peth structure
      },
      {
        id: 'school_4',
        name: 'Hislop College',
        location: {
          latitude: 21.1400,
          longitude: 79.0900,
          address: 'Civil Lines, Nagpur',
          ward: '42',
          zone: '4',
          landmarks: ['Civil Lines', 'Residency Road']
        },
        impactRadius: 0.7,
        operatingHours: {
          morning: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          },
          afternoon: {
            startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.START,
            endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END,
            daysOfWeek: [1, 2, 3, 4, 5]
          }
        },
        activeDays: [1, 2, 3, 4, 5],
        impactSeverity: 0.6
      }
    ];
  }

  /**
   * Detect if current time is during school hours
   */
  isSchoolHoursActive(dateTime: Date = new Date()): boolean {
    return isSchoolHours(dateTime);
  }

  /**
   * Check if a specific time falls within school operating hours
   */
  isTimeInSchoolHours(time: string, dayOfWeek: number): boolean {
    // Check if it's a school day
    if (dayOfWeek < 1 || dayOfWeek > 5) {
      return false; // Weekend
    }

    // Check morning hours
    const isMorningSchool = isTimeInRange(
      time,
      NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
      NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.END
    );

    // Check afternoon hours
    const isAfternoonSchool = isTimeInRange(
      time,
      NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.START,
      NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END
    );

    return isMorningSchool || isAfternoonSchool;
  }

  /**
   * Assess school traffic impact for a route
   */
  assessSchoolTrafficImpact(
    origin: Location,
    destination: Location,
    departureTime: Date
  ): SchoolTrafficImpact {
    const dayOfWeek = getDayOfWeek(departureTime);
    const timeStr = formatTimeHHMM(departureTime);

    // Check if it's during school hours and school days
    if (!this.isTimeInSchoolHours(timeStr, dayOfWeek)) {
      return {
        affectedBySchoolZones: false,
        affectedZones: [],
        estimatedDelay: 0,
        riskFactors: [],
        departureTimeAdjustment: 0
      };
    }

    // Find school zones that might affect the route
    const affectedZones = this.findAffectedSchoolZones(origin, destination);

    if (affectedZones.length === 0) {
      return {
        affectedBySchoolZones: false,
        affectedZones: [],
        estimatedDelay: 0,
        riskFactors: [],
        departureTimeAdjustment: 0
      };
    }

    // Calculate estimated delay
    const estimatedDelay = this.calculateSchoolZoneDelay(affectedZones, departureTime);

    // Generate risk factors
    const riskFactors = this.generateSchoolRiskFactors(affectedZones, departureTime);

    // Calculate recommended departure time adjustment
    const departureTimeAdjustment = Math.ceil(estimatedDelay * 1.2); // 20% buffer

    return {
      affectedBySchoolZones: true,
      affectedZones,
      estimatedDelay,
      riskFactors,
      departureTimeAdjustment
    };
  }

  /**
   * Find school zones that affect the route
   */
  private findAffectedSchoolZones(origin: Location, destination: Location): SchoolZone[] {
    const affectedZones: SchoolZone[] = [];

    for (const school of this.schoolZones) {
      // Check if origin is within school impact radius
      const originDistance = calculateDistance(origin, school.location);
      const destinationDistance = calculateDistance(destination, school.location);

      if (originDistance <= school.impactRadius || destinationDistance <= school.impactRadius) {
        affectedZones.push(school);
      }
    }

    return affectedZones;
  }

  /**
   * Calculate delay caused by school zones
   */
  private calculateSchoolZoneDelay(affectedZones: SchoolZone[], departureTime: Date): number {
    let totalDelay = 0;

    for (const zone of affectedZones) {
      // Base delay calculation based on school impact severity
      const baseDelay = 3; // 3 minutes base delay per school zone
      const severityMultiplier = zone.impactSeverity;
      const zoneDelay = baseDelay * severityMultiplier;

      // Apply time-specific multipliers
      const timeMultiplier = this.getSchoolTimeMultiplier(departureTime);
      
      totalDelay += zoneDelay * timeMultiplier;
    }

    // Cap maximum delay at 15 minutes
    return Math.min(totalDelay, 15);
  }

  /**
   * Get time-specific multiplier for school zone delays
   */
  private getSchoolTimeMultiplier(departureTime: Date): number {
    const timeStr = formatTimeHHMM(departureTime);

    // Peak school traffic times have higher multipliers
    if (isTimeInRange(timeStr, '07:00', '07:30') || 
        isTimeInRange(timeStr, '13:45', '14:15')) {
      return 1.5; // Peak drop-off/pick-up times
    }

    if (isTimeInRange(timeStr, '06:45', '08:00') || 
        isTimeInRange(timeStr, '13:30', '14:45')) {
      return 1.2; // General school hours
    }

    return 1.0;
  }

  /**
   * Generate risk factors for school zones
   */
  private generateSchoolRiskFactors(affectedZones: SchoolZone[], departureTime: Date): RiskFactor[] {
    const riskFactors: RiskFactor[] = [];

    for (const zone of affectedZones) {
      riskFactors.push({
        type: RiskFactorType.SCHOOL_TRAFFIC,
        severity: zone.impactSeverity,
        description: `School traffic near ${zone.name} may cause delays`,
        timeWindow: {
          startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
          endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END,
          daysOfWeek: zone.activeDays
        }
      });
    }

    return riskFactors;
  }

  /**
   * Check if a location is within any school zone boundary
   */
  isLocationInSchoolZone(location: Location): SchoolZone | null {
    for (const school of this.schoolZones) {
      const distance = calculateDistance(location, school.location);
      if (distance <= school.impactRadius) {
        return school;
      }
    }
    return null;
  }

  /**
   * Get all school zones within a radius of a location
   */
  getSchoolZonesNearLocation(location: Location, radiusKm: number): SchoolZone[] {
    return this.schoolZones.filter(school => {
      const distance = calculateDistance(location, school.location);
      return distance <= radiusKm;
    });
  }

  /**
   * Get school zones by administrative zone
   */
  getSchoolZonesByAdminZone(adminZone: string): SchoolZone[] {
    return this.schoolZones.filter(school => school.location.zone === adminZone);
  }

  /**
   * Add a new school zone
   */
  addSchoolZone(schoolZone: SchoolZone): void {
    this.schoolZones.push(schoolZone);
  }

  /**
   * Get all school zones
   */
  getAllSchoolZones(): SchoolZone[] {
    return [...this.schoolZones];
  }

  /**
   * Calculate school zone multiplier for traffic estimation
   */
  calculateSchoolZoneMultiplier(location: Location, departureTime: Date): number {
    const schoolZone = this.isLocationInSchoolZone(location);
    
    if (!schoolZone) {
      return 1.0; // No school zone impact
    }

    const dayOfWeek = getDayOfWeek(departureTime);
    const timeStr = formatTimeHHMM(departureTime);

    if (!this.isTimeInSchoolHours(timeStr, dayOfWeek)) {
      return 1.0; // Not during school hours
    }

    // Apply school zone multiplier
    return TRAFFIC_CONSTANTS.SCHOOL_ZONE_MULTIPLIER * schoolZone.impactSeverity;
  }
}