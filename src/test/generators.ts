/**
 * Property-based testing generators for Nagpur Traffic Estimator
 */

import * as fc from 'fast-check';
import { RiskLevel, TimeRange, RestrictionType } from '../models/Route';
import { CongestionLevel, TrafficPattern, TimeSlot, RiskFactor, RiskFactorType } from '../models/TrafficPattern';
import { NAGPUR_CONSTANTS } from '../utils/constants';

/**
 * Generate valid Nagpur coordinates
 */
export const nagpurCoordinatesArb = fc.record({
  latitude: fc.double({
    min: NAGPUR_CONSTANTS.CITY_BOUNDS.SOUTH,
    max: NAGPUR_CONSTANTS.CITY_BOUNDS.NORTH,
    noNaN: true,
  }),
  longitude: fc.double({
    min: NAGPUR_CONSTANTS.CITY_BOUNDS.WEST,
    max: NAGPUR_CONSTANTS.CITY_BOUNDS.EAST,
    noNaN: true,
  }),
});

/**
 * Generate valid Location objects
 */
export const locationArb = fc.record({
  latitude: fc.double({
    min: NAGPUR_CONSTANTS.CITY_BOUNDS.SOUTH,
    max: NAGPUR_CONSTANTS.CITY_BOUNDS.NORTH,
    noNaN: true,
  }),
  longitude: fc.double({
    min: NAGPUR_CONSTANTS.CITY_BOUNDS.WEST,
    max: NAGPUR_CONSTANTS.CITY_BOUNDS.EAST,
    noNaN: true,
  }),
  address: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
  ward: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
  zone: fc.integer({ min: 1, max: NAGPUR_CONSTANTS.TOTAL_ZONES }).map(String),
  landmarks: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 }),
});

/**
 * Generate valid time strings in HH:MM format
 */
export const timeStringArb = fc.record({
  hour: fc.integer({ min: 0, max: 23 }),
  minute: fc.integer({ min: 0, max: 59 }),
}).map(({ hour, minute }) => 
  `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
);

/**
 * Generate valid TimeRange objects
 */
export const timeRangeArb = fc.record({
  startTime: timeStringArb,
  endTime: timeStringArb,
  daysOfWeek: fc.array(fc.integer({ min: 0, max: 6 }), { minLength: 1, maxLength: 7 }),
});

/**
 * Generate valid Route objects
 */
export const routeArb = fc.record({
  id: fc.uuid(),
  waypoints: fc.array(locationArb, { minLength: 2, maxLength: 10 }),
  distance: fc.double({ min: 0.1, max: 50, noNaN: true }), // 0.1 to 50 km
  estimatedDuration: fc.integer({ min: 1, max: 180 }), // 1 to 180 minutes
  riskLevel: fc.constantFrom(RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH, RiskLevel.CRITICAL),
  restrictions: fc.array(fc.record({
    type: fc.constantFrom(
      RestrictionType.RIGHT_TURN_PROHIBITED,
      RestrictionType.SCHOOL_ZONE,
      RestrictionType.CONSTRUCTION,
      RestrictionType.ENFORCEMENT_ZONE,
      RestrictionType.FLOOD_PRONE,
      RestrictionType.MARKET_HOURS
    ),
    timeWindow: timeRangeArb,
    location: locationArb,
    description: fc.string({ minLength: 1, maxLength: 200 }),
  }), { maxLength: 5 }),
});

/**
 * Generate valid dates within a reasonable range
 */
export const dateArb = fc.date({
  min: new Date('2024-01-01'),
  max: new Date('2025-12-31'),
});

/**
 * Generate school hours dates (6:45-8:00 AM or 1:30-2:45 PM)
 */
export const schoolHoursDateArb = fc.oneof(
  // Morning school hours (6:45-8:00 AM)
  fc.record({
    date: dateArb,
    hour: fc.integer({ min: 6, max: 7 }),
    minute: fc.integer({ min: 0, max: 59 }),
  }).filter(({ hour, minute }) => 
    (hour === 6 && minute >= 45) || (hour === 7) || (hour === 8 && minute === 0)
  ),
  // Afternoon school hours (1:30-2:45 PM)
  fc.record({
    date: dateArb,
    hour: fc.integer({ min: 13, max: 14 }),
    minute: fc.integer({ min: 0, max: 59 }),
  }).filter(({ hour, minute }) => 
    (hour === 13 && minute >= 30) || (hour === 14 && minute <= 45)
  )
).map(({ date, hour, minute }) => {
  const result = new Date(date);
  result.setHours(hour, minute, 0, 0);
  return result;
});

/**
 * Generate blinker mode dates (1:00-4:00 PM)
 */
export const blinkerModeDateArb = fc.record({
  date: dateArb,
  hour: fc.integer({ min: 13, max: 15 }), // 1 PM to 3 PM (4 PM exclusive)
  minute: fc.integer({ min: 0, max: 59 }),
}).map(({ date, hour, minute }) => {
  const result = new Date(date);
  result.setHours(hour, minute, 0, 0);
  return result;
});

/**
 * Generate peak hours dates (8-10 AM or 6-8 PM)
 */
export const peakHoursDateArb = fc.oneof(
  // Morning peak (8-10 AM)
  fc.record({
    date: dateArb,
    hour: fc.integer({ min: 8, max: 9 }),
    minute: fc.integer({ min: 0, max: 59 }),
  }),
  // Evening peak (6-8 PM)
  fc.record({
    date: dateArb,
    hour: fc.integer({ min: 18, max: 19 }),
    minute: fc.integer({ min: 0, max: 59 }),
  })
).map(({ date, hour, minute }) => {
  const result = new Date(date);
  result.setHours(hour, minute, 0, 0);
  return result;
});

/**
 * Generate non-empty strings
 */
export const nonEmptyStringArb = fc.string({ minLength: 1 });

/**
 * Generate whitespace-only strings
 */
export const whitespaceStringArb = fc.string().filter(s => s.trim().length === 0 && s.length > 0);

/**
 * Generate valid TimeSlot objects
 */
export const timeSlotArb = fc.record({
  hour: fc.integer({ min: 0, max: 23 }),
  dayOfWeek: fc.integer({ min: 0, max: 6 }),
  weekOfYear: fc.option(fc.integer({ min: 1, max: 53 }), { nil: undefined }),
});

/**
 * Generate valid CongestionLevel values
 */
export const congestionLevelArb = fc.constantFrom(
  CongestionLevel.FREE_FLOW,
  CongestionLevel.LIGHT,
  CongestionLevel.MODERATE,
  CongestionLevel.HEAVY,
  CongestionLevel.SEVERE
);

/**
 * Generate valid RiskFactor objects
 */
export const riskFactorArb = fc.record({
  type: fc.constantFrom(
    RiskFactorType.WEATHER,
    RiskFactorType.CONSTRUCTION,
    RiskFactorType.EVENT,
    RiskFactorType.ENFORCEMENT,
    RiskFactorType.SCHOOL_TRAFFIC,
    RiskFactorType.MARKET_CONGESTION
  ),
  severity: fc.double({ min: 0, max: 1, noNaN: true }),
  description: fc.string({ minLength: 1, maxLength: 200 }),
  timeWindow: fc.option(timeRangeArb, { nil: undefined }),
});

/**
 * Generate valid TrafficPattern objects
 */
export const trafficPatternArb = fc.record({
  zoneId: fc.integer({ min: 1, max: NAGPUR_CONSTANTS.TOTAL_ZONES }).map(String),
  timeSlot: timeSlotArb,
  averageSpeed: fc.double({ min: 5, max: 80, noNaN: true }), // 5-80 km/h realistic range
  congestionLevel: congestionLevelArb,
  reliability: fc.double({ min: 0, max: 1, noNaN: true }),
  seasonalVariation: fc.double({ min: -0.5, max: 0.5, noNaN: true }), // -50% to +50% variation
});

/**
 * Generate school-related traffic patterns (during school hours)
 */
export const schoolTrafficPatternArb = fc.record({
  zoneId: fc.integer({ min: 1, max: NAGPUR_CONSTANTS.TOTAL_ZONES }).map(String),
  timeSlot: fc.oneof(
    // Morning school hours (6:45-8:00 AM)
    fc.record({
      hour: fc.integer({ min: 6, max: 7 }),
      dayOfWeek: fc.integer({ min: 1, max: 5 }), // Weekdays only
      weekOfYear: fc.option(fc.integer({ min: 1, max: 53 }), { nil: undefined }),
    }).filter(slot => 
      (slot.hour === 6) || (slot.hour === 7) || (slot.hour === 8)
    ),
    // Afternoon school hours (1:30-2:45 PM)
    fc.record({
      hour: fc.integer({ min: 13, max: 14 }),
      dayOfWeek: fc.integer({ min: 1, max: 5 }), // Weekdays only
      weekOfYear: fc.option(fc.integer({ min: 1, max: 53 }), { nil: undefined }),
    })
  ),
  averageSpeed: fc.double({ min: 5, max: 30, noNaN: true }), // Slower speeds during school hours
  congestionLevel: fc.constantFrom(CongestionLevel.MODERATE, CongestionLevel.HEAVY, CongestionLevel.SEVERE),
  reliability: fc.double({ min: 0.6, max: 1, noNaN: true }), // Higher reliability for school patterns
  seasonalVariation: fc.double({ min: -0.2, max: 0.2, noNaN: true }), // Less seasonal variation
});

/**
 * Generate general (non-school) traffic patterns
 */
export const generalTrafficPatternArb = fc.record({
  zoneId: fc.integer({ min: 1, max: NAGPUR_CONSTANTS.TOTAL_ZONES }).map(String),
  timeSlot: fc.record({
    hour: fc.integer({ min: 0, max: 23 }),
    dayOfWeek: fc.integer({ min: 0, max: 6 }),
    weekOfYear: fc.option(fc.integer({ min: 1, max: 53 }), { nil: undefined }),
  }).filter(slot => {
    // Exclude school hours
    const isWeekday = slot.dayOfWeek >= 1 && slot.dayOfWeek <= 5;
    const isMorningSchool = isWeekday && slot.hour >= 6 && slot.hour <= 8;
    const isAfternoonSchool = isWeekday && slot.hour >= 13 && slot.hour <= 14;
    return !(isMorningSchool || isAfternoonSchool);
  }),
  averageSpeed: fc.double({ min: 10, max: 80, noNaN: true }),
  congestionLevel: congestionLevelArb,
  reliability: fc.double({ min: 0, max: 1, noNaN: true }),
  seasonalVariation: fc.double({ min: -0.5, max: 0.5, noNaN: true }),
});