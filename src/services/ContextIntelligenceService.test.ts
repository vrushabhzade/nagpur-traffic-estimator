/**
 * Property-based tests for Context Intelligence Service
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { 
  ContextIntelligenceServiceImpl, 
  ViolationType, 
  EnforcementType,
  VehicleType,
  VehicleProfile,
  RiskLevel
} from './ContextIntelligenceService';
import { Location, GeographicArea } from '../models';
import { locationArb, timeRangeArb } from '../test/generators';

describe('ContextIntelligenceService Property Tests', () => {
  
  /**
   * **Feature: nagpur-traffic-estimator, Property 10: Enforcement data integration**
   * **Validates: Requirements 3.5**
   * 
   * For any available E-challan system data, violation patterns should be integrated 
   * into traffic behavior analysis
   */
  it('Property 10: Enforcement data integration', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          id: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          boundary: fc.record({
            coordinates: fc.array(fc.tuple(fc.double(), fc.double()), { minLength: 3, maxLength: 10 })
          }),
          center: locationArb
        }),
        timeRangeArb,
        async (area: GeographicArea, timeRange) => {
          const service = new ContextIntelligenceServiceImpl();
          
          // Get E-challan data for the area
          const echallanData = await service.getEChallanData(area, timeRange);
          
          // Property: All E-challan data should have valid violation types
          for (const data of echallanData) {
            expect(Object.values(ViolationType)).toContain(data.violationType);
            expect(data.violationCount).toBeGreaterThanOrEqual(0);
            expect(data.totalFineAmount).toBeGreaterThanOrEqual(0);
            expect(data.zoneId).toBeTruthy();
            expect(data.zoneName).toBeTruthy();
          }
          
          // Property: E-challan data should be correlated with enforcement zones
          const enforcementZones = await service.getEnforcementZones(area);
          const echallanZones = enforcementZones.filter(zone => 
            zone.enforcementType === EnforcementType.E_CHALLAN
          );
          
          // If there are E-challan zones, there should be corresponding data
          if (echallanZones.length > 0) {
            const echallanZoneIds = new Set(echallanData.map(data => data.zoneId));
            const hasCorrelatedData = echallanZones.some(zone => 
              echallanZoneIds.has(zone.id)
            );
            
            // At least some E-challan zones should have violation data
            expect(hasCorrelatedData || echallanData.length === 0).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: nagpur-traffic-estimator, Property 8: Bottleneck identification and ranking**
   * **Validates: Requirements 3.3**
   * 
   * For any intersection analysis, bottlenecks should be ranked by severity with known 
   * problem areas (Ajni Square, Medical Square) receiving appropriate priority
   */
  it('Property 8: Bottleneck identification and ranking', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          id: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          boundary: fc.record({
            coordinates: fc.array(fc.tuple(fc.double(), fc.double()), { minLength: 3, maxLength: 10 })
          }),
          center: locationArb
        }),
        async (area: GeographicArea) => {
          const service = new ContextIntelligenceServiceImpl();
          
          // Get bottleneck rankings for the area
          const bottlenecks = await service.identifyBottlenecks(area);
          
          // Property: All bottlenecks should have valid severity scores
          for (const bottleneck of bottlenecks) {
            expect(bottleneck.severityScore).toBeGreaterThanOrEqual(0);
            expect(bottleneck.severityScore).toBeLessThanOrEqual(1);
            expect(bottleneck.intersectionId).toBeTruthy();
            expect(bottleneck.name).toBeTruthy();
            expect(bottleneck.location).toBeDefined();
          }
          
          // Property: Bottlenecks should be sorted by severity (highest first)
          for (let i = 0; i < bottlenecks.length - 1; i++) {
            expect(bottlenecks[i].severityScore).toBeGreaterThanOrEqual(bottlenecks[i + 1].severityScore);
          }
          
          // Property: Known problem areas should have higher priority
          const knownProblemAreas = await service.getKnownProblemAreas();
          const knownProblemIds = new Set(knownProblemAreas.map(area => area.id));
          
          const knownBottlenecks = bottlenecks.filter(b => 
            knownProblemIds.has(b.intersectionId) || b.isKnownProblem
          );
          const unknownBottlenecks = bottlenecks.filter(b => 
            !knownProblemIds.has(b.intersectionId) && !b.isKnownProblem
          );
          
          // If both known and unknown bottlenecks exist, known ones should generally have higher scores
          if (knownBottlenecks.length > 0 && unknownBottlenecks.length > 0) {
            const avgKnownSeverity = knownBottlenecks.reduce((sum, b) => sum + b.severityScore, 0) / knownBottlenecks.length;
            const avgUnknownSeverity = unknownBottlenecks.reduce((sum, b) => sum + b.severityScore, 0) / unknownBottlenecks.length;
            
            // Known problem areas should generally have higher average severity
            expect(avgKnownSeverity).toBeGreaterThanOrEqual(avgUnknownSeverity * 0.8); // Allow some tolerance
          }
          
          // Property: Peak hours should be defined for all bottlenecks
          for (const bottleneck of bottlenecks) {
            expect(bottleneck.peakHours).toBeDefined();
            expect(Array.isArray(bottleneck.peakHours)).toBe(true);
            
            // Validate peak hours format
            for (const peakHour of bottleneck.peakHours) {
              expect(peakHour.startTime).toMatch(/^\d{2}:\d{2}$/);
              expect(peakHour.endTime).toMatch(/^\d{2}:\d{2}$/);
              expect(peakHour.daysOfWeek.length).toBeGreaterThan(0);
              expect(peakHour.daysOfWeek.every(day => day >= 0 && day <= 6)).toBe(true);
            }
          }
          
          // Property: Contributing factors should be valid
          for (const bottleneck of bottlenecks) {
            expect(bottleneck.factors).toBeDefined();
            expect(Array.isArray(bottleneck.factors)).toBe(true);
            
            for (const factor of bottleneck.factors) {
              expect(factor.weight).toBeGreaterThanOrEqual(0);
              expect(factor.weight).toBeLessThanOrEqual(1);
              expect(factor.description).toBeTruthy();
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});