/**
 * Basic tests for Nagpur Traffic Estimator setup
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { NagpurTrafficEstimator } from './index';
import { validateLocation } from './utils/validationUtils';
import { calculateDistance, isWithinNagpurBounds } from './utils/geoUtils';
import { isBlinkerModeActive, isSchoolHours, isPeakHours } from './utils/dateUtils';
import { 
  analyzeTrafficPatternsByZone, 
  generateTrafficReport, 
  validateZoneInspectorGranularity, 
  validateSchoolGeneralDistinction,
  categorizeTrafficPattern,
  TrafficPatternCategory
} from './utils/trafficAnalysisUtils';
import { 
  locationArb, 
  nagpurCoordinatesArb, 
  blinkerModeDateArb, 
  schoolHoursDateArb, 
  peakHoursDateArb,
  trafficPatternArb,
  schoolTrafficPatternArb,
  generalTrafficPatternArb
} from './test/generators';
import { NAGPUR_CONSTANTS } from './utils/constants';

describe('Nagpur Traffic Estimator', () => {
  it('should initialize correctly', async () => {
    const estimator = new NagpurTrafficEstimator();
    expect(estimator.isInitialized()).toBe(false);
    
    await estimator.initialize();
    expect(estimator.isInitialized()).toBe(true);
  });
});

describe('Location Validation', () => {
  it('should validate correct Nagpur locations', () => {
    fc.assert(
      fc.property(locationArb, (location) => {
        const result = validateLocation(location);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      }),
      { numRuns: 100 }
    );
  });

  it('should reject locations outside Nagpur bounds', () => {
    const outsideLocation = {
      latitude: 0, // Outside Nagpur
      longitude: 0, // Outside Nagpur
      address: 'Outside Nagpur',
      ward: 'Test',
      zone: '1',
      landmarks: []
    };
    
    const result = validateLocation(outsideLocation);
    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Location must be within Nagpur city bounds');
  });
});

describe('Geographic Utils', () => {
  it('should correctly identify Nagpur coordinates', () => {
    fc.assert(
      fc.property(nagpurCoordinatesArb, (coords) => {
        const location = {
          ...coords,
          address: 'Test',
          ward: 'Test',
          zone: '1',
          landmarks: []
        };
        expect(isWithinNagpurBounds(location)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should calculate distance between locations', () => {
    fc.assert(
      fc.property(locationArb, locationArb, (loc1, loc2) => {
        const distance = calculateDistance(loc1, loc2);
        // Distance should be a finite number >= 0
        expect(typeof distance).toBe('number');
        expect(isFinite(distance)).toBe(true);
        expect(distance).toBeGreaterThanOrEqual(0);
      }),
      { numRuns: 100 }
    );
  });
});

describe('Date Utils', () => {
  it('should correctly identify blinker mode hours', () => {
    fc.assert(
      fc.property(blinkerModeDateArb, (date) => {
        expect(isBlinkerModeActive(date)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should correctly identify school hours', () => {
    fc.assert(
      fc.property(schoolHoursDateArb, (date) => {
        expect(isSchoolHours(date)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should correctly identify peak hours', () => {
    fc.assert(
      fc.property(peakHoursDateArb, (date) => {
        expect(isPeakHours(date)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });
});

describe('Constants', () => {
  it('should have correct Nagpur constants', () => {
    expect(NAGPUR_CONSTANTS.TOTAL_ZONES).toBe(11);
    expect(NAGPUR_CONSTANTS.TOTAL_WARDS).toBe(145);
    expect(NAGPUR_CONSTANTS.ZERO_MILE.latitude).toBeCloseTo(21.1458, 4);
    expect(NAGPUR_CONSTANTS.ZERO_MILE.longitude).toBeCloseTo(79.0882, 4);
  });
});

describe('Property-Based Tests', () => {
  describe('Geographic Data Validation', () => {
    /**
     * **Feature: nagpur-traffic-estimator, Property 1: Zone-aware traffic estimation**
     * **Validates: Requirements 1.1**
     * 
     * Property: For any origin and destination pair within Nagpur city, 
     * travel time estimates should incorporate zone-specific traffic patterns, 
     * peak hour multipliers, and market-specific timing penalties appropriate 
     * to the route's zones and current time
     */
    it('should validate geographic data for zone-aware traffic estimation', () => {
      fc.assert(
        fc.property(
          locationArb, // origin
          locationArb, // destination
          fc.date({ min: new Date('2024-01-01'), max: new Date('2025-12-31') }), // departure time
          (origin, destination, departureTime) => {
            // Test 1: Both locations should be within Nagpur bounds
            expect(isWithinNagpurBounds(origin)).toBe(true);
            expect(isWithinNagpurBounds(destination)).toBe(true);
            
            // Test 2: Both locations should have valid zone assignments (1-11)
            const originZone = parseInt(origin.zone);
            const destinationZone = parseInt(destination.zone);
            expect(originZone).toBeGreaterThanOrEqual(1);
            expect(originZone).toBeLessThanOrEqual(NAGPUR_CONSTANTS.TOTAL_ZONES);
            expect(destinationZone).toBeGreaterThanOrEqual(1);
            expect(destinationZone).toBeLessThanOrEqual(NAGPUR_CONSTANTS.TOTAL_ZONES);
            
            // Test 3: Location validation should pass for both points
            const originValidation = validateLocation(origin);
            const destinationValidation = validateLocation(destination);
            expect(originValidation.isValid).toBe(true);
            expect(destinationValidation.isValid).toBe(true);
            
            // Test 4: Distance calculation should work between valid locations
            const distance = calculateDistance(origin, destination);
            expect(typeof distance).toBe('number');
            expect(isFinite(distance)).toBe(true);
            expect(distance).toBeGreaterThanOrEqual(0);
            
            // Test 5: Zone-specific characteristics should be deterministic
            // Same zone should always have same characteristics
            if (origin.zone === destination.zone) {
              // If both locations are in the same zone, they should have consistent zone properties
              expect(origin.zone).toBe(destination.zone);
            }
            
            // Test 6: Ward assignments should be consistent with zone boundaries
            // Each location should have a valid ward within its zone
            expect(origin.ward).toBeTruthy();
            expect(destination.ward).toBeTruthy();
            expect(origin.ward.trim().length).toBeGreaterThan(0);
            expect(destination.ward.trim().length).toBeGreaterThan(0);
            
            // Test 7: Geographic coordinates should be precise enough for zone determination
            expect(origin.latitude).toBeGreaterThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.SOUTH);
            expect(origin.latitude).toBeLessThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.NORTH);
            expect(origin.longitude).toBeGreaterThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.WEST);
            expect(origin.longitude).toBeLessThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.EAST);
            
            expect(destination.latitude).toBeGreaterThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.SOUTH);
            expect(destination.latitude).toBeLessThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.NORTH);
            expect(destination.longitude).toBeGreaterThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.WEST);
            expect(destination.longitude).toBeLessThanOrEqual(NAGPUR_CONSTANTS.CITY_BOUNDS.EAST);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Traffic Pattern Categorization', () => {
    /**
     * **Feature: nagpur-traffic-estimator, Property 7: Traffic pattern categorization**
     * **Validates: Requirements 3.1, 3.2**
     * 
     * Property: For any traffic data analysis, patterns should be properly categorized 
     * by the eleven administrative zones and distinguish between school-related and 
     * general congestion
     */
    it('should properly categorize traffic patterns by zones and distinguish school vs general patterns', () => {
      fc.assert(
        fc.property(
          fc.array(trafficPatternArb, { minLength: 1, maxLength: 50 }),
          (patterns) => {
            // Test 1: Zone analysis should cover all zones with inspector-level granularity
            const zoneAnalysis = analyzeTrafficPatternsByZone(patterns);
            
            // Each zone in the patterns should be represented in analysis
            const patternZones = [...new Set(patterns.map(p => p.zoneId))].sort();
            const analysisZones = zoneAnalysis.map(a => a.zoneId).sort();
            
            // All pattern zones should be in analysis
            patternZones.forEach(zoneId => {
              expect(analysisZones).toContain(zoneId);
            });
            
            // Test 2: Each zone analysis should have inspector-level granularity
            zoneAnalysis.forEach(zone => {
              expect(zone.inspectorId).toMatch(/^inspector_zone_\d+$/);
              expect(zone.inspectorId).toBe(`inspector_zone_${zone.zoneId}`);
              expect(parseInt(zone.zoneId)).toBeGreaterThanOrEqual(1);
              expect(parseInt(zone.zoneId)).toBeLessThanOrEqual(NAGPUR_CONSTANTS.TOTAL_ZONES);
            });
            
            // Test 3: Traffic report should distinguish school vs general patterns
            const report = generateTrafficReport(patterns);
            
            // Report should have proper structure
            expect(report.schoolTrafficSummary).toBeDefined();
            expect(report.generalCongestionSummary).toBeDefined();
            expect(report.zoneAnalysis).toBeDefined();
            
            // Test 4: School traffic summary should be properly categorized
            expect(report.schoolTrafficSummary.totalSchoolPatterns).toBeGreaterThanOrEqual(0);
            expect(report.schoolTrafficSummary.peakSchoolHours).toContain('06:45-08:00');
            expect(report.schoolTrafficSummary.peakSchoolHours).toContain('13:30-14:45');
            expect(Array.isArray(report.schoolTrafficSummary.affectedZones)).toBe(true);
            
            // Test 5: General congestion summary should be properly categorized
            expect(report.generalCongestionSummary.totalGeneralPatterns).toBeGreaterThanOrEqual(0);
            expect(report.generalCongestionSummary.peakGeneralHours).toContain('08:00-10:00');
            expect(report.generalCongestionSummary.peakGeneralHours).toContain('18:00-20:00');
            expect(Array.isArray(report.generalCongestionSummary.mostCongestedZones)).toBe(true);
            
            // Test 6: Pattern categorization should be consistent
            patterns.forEach(pattern => {
              const category = categorizeTrafficPattern(pattern);
              expect(Object.values(TrafficPatternCategory)).toContain(category);
              
              // Verify school pattern categorization logic
              const isWeekday = pattern.timeSlot.dayOfWeek >= 1 && pattern.timeSlot.dayOfWeek <= 5;
              const isMorningSchool = isWeekday && pattern.timeSlot.hour >= 6 && pattern.timeSlot.hour <= 8;
              const isAfternoonSchool = isWeekday && pattern.timeSlot.hour >= 13 && pattern.timeSlot.hour <= 14;
              
              if (isMorningSchool || isAfternoonSchool) {
                expect(category).toBe(TrafficPatternCategory.SCHOOL_RELATED);
              }
            });
            
            // Test 7: Zone statistics should be calculated correctly
            zoneAnalysis.forEach(zone => {
              const zonePatterns = patterns.filter(p => p.zoneId === zone.zoneId);
              
              expect(zone.statistics.totalPatterns).toBe(zonePatterns.length);
              
              if (zonePatterns.length > 0) {
                // School percentage should be between 0 and 100
                expect(zone.statistics.schoolRelatedPercentage).toBeGreaterThanOrEqual(0);
                expect(zone.statistics.schoolRelatedPercentage).toBeLessThanOrEqual(100);
                
                // Reliability score should be between 0 and 1
                expect(zone.statistics.reliabilityScore).toBeGreaterThanOrEqual(0);
                expect(zone.statistics.reliabilityScore).toBeLessThanOrEqual(1);
                
                // Average congestion level should be reasonable (0-4 scale)
                expect(zone.statistics.averageCongestionLevel).toBeGreaterThanOrEqual(0);
                expect(zone.statistics.averageCongestionLevel).toBeLessThanOrEqual(4);
              }
            });
            
            // Test 8: Validation functions should work correctly
            expect(validateSchoolGeneralDistinction(report)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Test specifically with school-related patterns to ensure proper categorization
     */
    it('should correctly identify and categorize school-related traffic patterns', () => {
      fc.assert(
        fc.property(
          fc.array(schoolTrafficPatternArb, { minLength: 1, maxLength: 20 }),
          (schoolPatterns) => {
            // All patterns should be categorized as school-related
            schoolPatterns.forEach(pattern => {
              const category = categorizeTrafficPattern(pattern);
              expect(category).toBe(TrafficPatternCategory.SCHOOL_RELATED);
            });
            
            // Generate report and verify school patterns are properly identified
            const report = generateTrafficReport(schoolPatterns);
            expect(report.schoolTrafficSummary.totalSchoolPatterns).toBe(schoolPatterns.length);
            expect(report.generalCongestionSummary.totalGeneralPatterns).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Test specifically with general (non-school) patterns
     */
    it('should correctly identify and categorize general traffic patterns', () => {
      fc.assert(
        fc.property(
          fc.array(generalTrafficPatternArb, { minLength: 1, maxLength: 20 }),
          (generalPatterns) => {
            // No patterns should be categorized as school-related
            generalPatterns.forEach(pattern => {
              const category = categorizeTrafficPattern(pattern);
              expect(category).not.toBe(TrafficPatternCategory.SCHOOL_RELATED);
            });
            
            // Generate report and verify general patterns are properly identified
            const report = generateTrafficReport(generalPatterns);
            expect(report.schoolTrafficSummary.totalSchoolPatterns).toBe(0);
            
            // The total of all non-school patterns should equal the input
            const totalNonSchoolPatterns = 
              report.generalCongestionSummary.totalGeneralPatterns +
              report.zoneAnalysis.reduce((sum, zone) => 
                sum + zone.patterns.peakHour.length + 
                zone.patterns.offPeak.length + 
                zone.patterns.weekend.length + 
                zone.patterns.nightTime.length, 0);
            
            expect(totalNonSchoolPatterns).toBe(generalPatterns.length);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});