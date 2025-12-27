/**
 * Property-based tests for Administrative Management Service
 * **Feature: nagpur-traffic-estimator, Property 16: Administrative update system**
 * **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { AdministrativeManagementService } from './AdministrativeManagementService';
import { 
  ConstructionPhase
} from '../models/AdministrativeData';
import { TEST_CONFIG } from '../test/setup';

describe('AdministrativeManagementService - Property Tests', () => {
  let service: AdministrativeManagementService;

  beforeEach(() => {
    service = new AdministrativeManagementService();
  });

  /**
   * Property-based test generators
   */

  // Generate valid zone IDs (1-11)
  const validZoneIdArb = fc.integer({ min: 1, max: 11 }).map(String);

  // Generate valid ward IDs (1-145)
  const validWardIdArb = fc.integer({ min: 1, max: 145 }).map(String);

  // Generate valid admin user names
  const adminUserArb = fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0);

  // Generate valid reasons
  const reasonArb = fc.string({ minLength: 1, maxLength: 200 }).filter(s => s.trim().length > 0);

  // Generate valid inspector names
  const inspectorNameArb = fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0);

  // Generate valid zone update requests
  const zoneUpdateRequestArb = fc.record({
    zoneId: validZoneIdArb,
    updates: fc.record({
      inspector: fc.option(inspectorNameArb, { nil: undefined }),
      characteristics: fc.option(fc.record({
        baseCongestionLevel: fc.double({ min: 0, max: 1 }),
        peakHourMultiplier: fc.double({ min: 1, max: 3 }),
        schoolZoneDensity: fc.double({ min: 0, max: 1 }),
        hasMarketAreas: fc.boolean(),
        constructionActivity: fc.double({ min: 0, max: 1 }),
        enforcementLevel: fc.double({ min: 0, max: 1 })
      }), { nil: undefined })
    }).filter(updates => 
      // Ensure at least one field is defined for a valid update
      updates.inspector !== undefined || updates.characteristics !== undefined
    ),
    reason: reasonArb,
    updatedBy: adminUserArb
  });

  // Generate valid ward mapping update requests
  const wardMappingUpdateRequestArb = fc.record({
    wardId: validWardIdArb,
    newZoneId: fc.option(validZoneIdArb, { nil: undefined }),
    updates: fc.record({
      name: fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }),
      populationDensity: fc.option(fc.integer({ min: 100, max: 10000 }), { nil: undefined })
    }).filter(updates => 
      // Ensure at least one field is defined for a valid update
      updates.name !== undefined || updates.populationDensity !== undefined
    ),
    reason: reasonArb,
    updatedBy: adminUserArb
  });

  // Generate valid construction update requests
  const constructionUpdateRequestArb = fc.record({
    projectId: fc.constantFrom('CONST_1', 'CONST_2', 'CONST_3', 'CONST_4', 'CONST_5', 'CONST_6', 'CONST_7', 'CONST_8'),
    updates: fc.record({
      currentPhase: fc.option(fc.constantFrom(
        ConstructionPhase.PLANNING,
        ConstructionPhase.FOUNDATION,
        ConstructionPhase.STRUCTURE,
        ConstructionPhase.FINISHING,
        ConstructionPhase.COMPLETED,
        ConstructionPhase.SUSPENDED
      ), { nil: undefined }),
      trafficImpact: fc.option(fc.double({ min: 0, max: 1 }), { nil: undefined })
    }).filter(updates => 
      // Ensure at least one field is defined for a valid update
      updates.currentPhase !== undefined || updates.trafficImpact !== undefined
    ),
    reason: reasonArb,
    updatedBy: adminUserArb
  });

  // Generate valid flood zone update requests
  const floodZoneUpdateRequestArb = fc.record({
    zoneId: fc.constantFrom('FLOOD_1', 'FLOOD_2', 'FLOOD_3', 'FLOOD_4', 'FLOOD_5'),
    updates: fc.record({
      riskLevel: fc.option(fc.double({ min: 0, max: 1 }), { nil: undefined }),
      drainageCapacity: fc.option(fc.integer({ min: 500, max: 5000 }), { nil: undefined })
    }).filter(updates => 
      // Ensure at least one field is defined for a valid update
      updates.riskLevel !== undefined || updates.drainageCapacity !== undefined
    ),
    reason: reasonArb,
    updatedBy: adminUserArb
  });

  // Generate valid market schedule update requests
  const marketScheduleUpdateRequestArb = fc.record({
    marketId: fc.constantFrom('MARKET_1', 'MARKET_2', 'MARKET_3', 'MARKET_4'),
    updates: fc.record({
      peakTrafficMultiplier: fc.double({ min: 1, max: 5 })
    }),
    reason: reasonArb,
    updatedBy: adminUserArb
  });

  // Generate valid traffic policy update requests
  const trafficPolicyUpdateRequestArb = fc.record({
    policyId: fc.constantFrom('POLICY_1', 'POLICY_2', 'POLICY_3'),
    updates: fc.record({
      affectedZones: fc.array(validZoneIdArb, { minLength: 1, maxLength: 11 })
    }),
    reason: reasonArb,
    updatedBy: adminUserArb
  });

  /**
   * **Property 16: Administrative update system**
   * *For any* administrative update (zone boundaries, construction phases, enforcement patterns, 
   * seasonal patterns, or traffic policies), the system should allow proper modification and 
   * integration of the updated data
   * **Validates: Requirements 7.1, 7.2, 7.3, 7.4, 7.5**
   */

  it('Property 16.1: Zone updates should always succeed for valid requests and preserve data integrity', () => {
    fc.assert(
      fc.asyncProperty(zoneUpdateRequestArb, async (request) => {
        // Create fresh service instance for each iteration
        const testService = new AdministrativeManagementService();
        
        // Get initial state
        const initialZones = testService.getAllZones();
        const initialZone = initialZones.find(z => z.id === request.zoneId);
        expect(initialZone).toBeDefined();

        // Perform update
        const result = await testService.updateZone(request);
        expect(result).toBe(true);

        // Verify update was applied
        const updatedZones = testService.getAllZones();
        const updatedZone = updatedZones.find(z => z.id === request.zoneId);
        expect(updatedZone).toBeDefined();

        // Verify specific updates were applied
        if (request.updates.inspector) {
          expect(updatedZone!.inspector).toBe(request.updates.inspector);
        }
        if (request.updates.characteristics) {
          if (request.updates.characteristics.baseCongestionLevel !== undefined) {
            expect(updatedZone!.characteristics.baseCongestionLevel).toBe(request.updates.characteristics.baseCongestionLevel);
          }
        }

        // Verify data integrity - zone count should remain the same
        expect(updatedZones.length).toBe(initialZones.length);
        
        // Verify zone ID is preserved
        expect(updatedZone!.id).toBe(request.zoneId);
      }),
      { numRuns: TEST_CONFIG.PROPERTY_TEST_RUNS }
    );
  });

  it('Property 16.2: Ward mapping updates should maintain zone-ward relationships correctly', () => {
    fc.assert(
      fc.asyncProperty(wardMappingUpdateRequestArb, async (request) => {
        // Create fresh service instance for each iteration
        const testService = new AdministrativeManagementService();
        
        // Get initial state
        const initialWards = testService.getAllWards();
        const initialWard = initialWards.find(w => w.id === request.wardId);
        expect(initialWard).toBeDefined();

        const initialZoneId = initialWard!.zoneId;

        // Perform update
        const result = await testService.updateWardMapping(request);
        expect(result).toBe(true);

          // Verify update was applied
          const updatedWards = testService.getAllWards();
          const updatedWard = updatedWards.find(w => w.id === request.wardId);
          expect(updatedWard).toBeDefined();

          // Verify zone assignment
          if (request.newZoneId) {
            expect(updatedWard!.zoneId).toBe(request.newZoneId);
            
            // Verify ward appears in new zone's ward list
            const newZoneWards = testService.getWardsByZone(request.newZoneId);
            expect(newZoneWards.some(w => w.id === request.wardId)).toBe(true);
            
            // Verify ward doesn't appear in old zone's ward list (if different)
            if (request.newZoneId !== initialZoneId) {
              const oldZoneWards = testService.getWardsByZone(initialZoneId);
              expect(oldZoneWards.some(w => w.id === request.wardId)).toBe(false);
            }
          } else {
            // If no zone change, should remain in same zone
            expect(updatedWard!.zoneId).toBe(initialZoneId);
          }

        // Verify data integrity - total ward count should remain the same
        expect(updatedWards.length).toBe(initialWards.length);
      }),
      { numRuns: TEST_CONFIG.PROPERTY_TEST_RUNS }
    );
  });

  it('Property 16.3: Construction project updates should preserve project identity and update status correctly', () => {
    fc.assert(
      fc.asyncProperty(constructionUpdateRequestArb, async (request) => {
        // Get initial state
        const initialProjects = service.getAllConstructionProjects();
        const initialProject = initialProjects.find(p => p.id === request.projectId);
        expect(initialProject).toBeDefined();

        // Add small delay to ensure timestamp difference
        await new Promise(resolve => setTimeout(resolve, 1));
        
        // Perform update
        const result = await service.updateConstructionProject(request);
        expect(result).toBe(true);

          // Verify update was applied
          const updatedProjects = service.getAllConstructionProjects();
          const updatedProject = updatedProjects.find(p => p.id === request.projectId);
          expect(updatedProject).toBeDefined();

          // Verify specific updates were applied
          if (request.updates.currentPhase !== undefined) {
            expect(updatedProject!.currentPhase).toBe(request.updates.currentPhase);
          }
          if (request.updates.trafficImpact !== undefined) {
            expect(updatedProject!.trafficImpact).toBe(request.updates.trafficImpact);
          }

        // Verify data integrity
        expect(updatedProjects.length).toBe(initialProjects.length);
        expect(updatedProject!.id).toBe(request.projectId);
        expect(updatedProject!.lastUpdated.getTime()).toBeGreaterThan(initialProject!.lastUpdated.getTime());
      }),
      { numRuns: TEST_CONFIG.PROPERTY_TEST_RUNS }
    );
  });

  it('Property 16.4: Flood zone updates should maintain risk assessment integrity', () => {
    fc.assert(
      fc.asyncProperty(floodZoneUpdateRequestArb, async (request) => {
        // Get initial state
        const initialZones = service.getAllFloodZones();
        const initialZone = initialZones.find(z => z.id === request.zoneId);
        expect(initialZone).toBeDefined();

        // Add small delay to ensure timestamp difference
        await new Promise(resolve => setTimeout(resolve, 1));
        
        // Perform update
        const result = await service.updateFloodZone(request);
        expect(result).toBe(true);

          // Verify update was applied
          const updatedZones = service.getAllFloodZones();
          const updatedZone = updatedZones.find(z => z.id === request.zoneId);
          expect(updatedZone).toBeDefined();

          // Verify specific updates were applied
          if (request.updates.riskLevel !== undefined) {
            expect(updatedZone!.riskLevel).toBe(request.updates.riskLevel);
            // Risk level should be within valid range
            expect(updatedZone!.riskLevel).toBeGreaterThanOrEqual(0);
            expect(updatedZone!.riskLevel).toBeLessThanOrEqual(1);
          }
          if (request.updates.drainageCapacity !== undefined) {
            expect(updatedZone!.drainageCapacity).toBe(request.updates.drainageCapacity);
            // Drainage capacity should be positive
            expect(updatedZone!.drainageCapacity).toBeGreaterThan(0);
          }

        // Verify data integrity
        expect(updatedZones.length).toBe(initialZones.length);
        expect(updatedZone!.id).toBe(request.zoneId);
        expect(updatedZone!.lastUpdated.getTime()).toBeGreaterThan(initialZone!.lastUpdated.getTime());
      }),
      { numRuns: TEST_CONFIG.PROPERTY_TEST_RUNS }
    );
  });

  it('Property 16.5: Market schedule updates should preserve market operational constraints', () => {
    fc.assert(
      fc.asyncProperty(marketScheduleUpdateRequestArb, async (request) => {
        // Get initial state
        const initialSchedules = service.getAllMarketSchedules();
        const initialSchedule = initialSchedules.find(s => s.id === request.marketId);
        expect(initialSchedule).toBeDefined();

        // Add small delay to ensure timestamp difference
        await new Promise(resolve => setTimeout(resolve, 1));
        
        // Perform update
        const result = await service.updateMarketSchedule(request);
        expect(result).toBe(true);

          // Verify update was applied
          const updatedSchedules = service.getAllMarketSchedules();
          const updatedSchedule = updatedSchedules.find(s => s.id === request.marketId);
          expect(updatedSchedule).toBeDefined();

          // Verify specific updates were applied
          if (request.updates.peakTrafficMultiplier !== undefined) {
            expect(updatedSchedule!.peakTrafficMultiplier).toBe(request.updates.peakTrafficMultiplier);
            // Peak traffic multiplier should be reasonable (>= 1 and <= 5)
            expect(updatedSchedule!.peakTrafficMultiplier).toBeGreaterThanOrEqual(1);
            expect(updatedSchedule!.peakTrafficMultiplier).toBeLessThanOrEqual(5);
          }

        // Verify data integrity
        expect(updatedSchedules.length).toBe(initialSchedules.length);
        expect(updatedSchedule!.id).toBe(request.marketId);
        expect(updatedSchedule!.lastUpdated.getTime()).toBeGreaterThan(initialSchedule!.lastUpdated.getTime());
      }),
      { numRuns: TEST_CONFIG.PROPERTY_TEST_RUNS }
    );
  });

  it('Property 16.6: Traffic policy updates should maintain policy coverage and zone relationships', () => {
    fc.assert(
      fc.asyncProperty(trafficPolicyUpdateRequestArb, async (request) => {
        // Get initial state
        const initialPolicies = service.getAllTrafficPolicies();
        const initialPolicy = initialPolicies.find(p => p.id === request.policyId);
        expect(initialPolicy).toBeDefined();

        // Add small delay to ensure timestamp difference
        await new Promise(resolve => setTimeout(resolve, 1));
        
        // Perform update
        const result = await service.updateTrafficPolicy(request);
        expect(result).toBe(true);

          // Verify update was applied
          const updatedPolicies = service.getAllTrafficPolicies();
          const updatedPolicy = updatedPolicies.find(p => p.id === request.policyId);
          expect(updatedPolicy).toBeDefined();

          // Verify specific updates were applied
          if (request.updates.affectedZones !== undefined) {
            expect(updatedPolicy!.affectedZones).toEqual(request.updates.affectedZones);
            
            // All affected zones should be valid zone IDs (1-11)
            updatedPolicy!.affectedZones.forEach(zoneId => {
              const zoneNum = parseInt(zoneId);
              expect(zoneNum).toBeGreaterThanOrEqual(1);
              expect(zoneNum).toBeLessThanOrEqual(11);
            });

            // Verify policy can be retrieved by each affected zone
            updatedPolicy!.affectedZones.forEach(zoneId => {
              const zonePolicies = service.getTrafficPoliciesByZone(zoneId);
              expect(zonePolicies.some(p => p.id === request.policyId)).toBe(true);
            });
          }

        // Verify data integrity
        expect(updatedPolicies.length).toBe(initialPolicies.length);
        expect(updatedPolicy!.id).toBe(request.policyId);
        expect(updatedPolicy!.lastUpdated.getTime()).toBeGreaterThan(initialPolicy!.lastUpdated.getTime());
      }),
      { numRuns: TEST_CONFIG.PROPERTY_TEST_RUNS }
    );
  });

  it('Property 16.7: Administrative updates should be idempotent when applied multiple times', () => {
    fc.assert(
      fc.asyncProperty(zoneUpdateRequestArb, async (request) => {
        // Create fresh service instance for each iteration
        const testService = new AdministrativeManagementService();
        
        // Apply update first time
        const result1 = await testService.updateZone(request);
        expect(result1).toBe(true);
        
        const stateAfterFirst = testService.getAllZones();
        const zoneAfterFirst = stateAfterFirst.find(z => z.id === request.zoneId);

        // Add small delay to ensure timestamp difference
        await new Promise(resolve => setTimeout(resolve, 1));
        
        // Apply same update second time
        const result2 = await testService.updateZone(request);
        expect(result2).toBe(true);
        
        const stateAfterSecond = testService.getAllZones();
        const zoneAfterSecond = stateAfterSecond.find(z => z.id === request.zoneId);

        // State should be the same (idempotent) - only check defined fields
        if (request.updates.inspector !== undefined) {
          expect(zoneAfterSecond!.inspector).toBe(zoneAfterFirst!.inspector);
        }
        if (request.updates.characteristics) {
          expect(zoneAfterSecond!.characteristics.baseCongestionLevel)
            .toBe(zoneAfterFirst!.characteristics.baseCongestionLevel);
        }
      }),
      { numRuns: Math.min(50, TEST_CONFIG.PROPERTY_TEST_RUNS) } // Fewer runs for performance
    );
  });

  it('Property 16.8: Invalid administrative updates should be rejected consistently', () => {
    fc.assert(
      fc.asyncProperty(
        fc.record({
          zoneId: fc.oneof(
            fc.integer({ min: 12, max: 100 }).map(String), // Invalid zone IDs
            fc.string().filter(s => isNaN(parseInt(s))), // Non-numeric zone IDs
            fc.constant('0') // Zero zone ID
          ),
          updates: fc.record({
            inspector: fc.option(inspectorNameArb, { nil: undefined })
          }),
          reason: reasonArb,
          updatedBy: adminUserArb
        }),
        async (invalidRequest) => {
          // Create fresh service instance for each iteration
          const testService = new AdministrativeManagementService();
          
          // Invalid requests should be rejected
          const result = await testService.updateZone(invalidRequest);
          expect(result).toBe(false);

          // System state should remain unchanged
          const zones = testService.getAllZones();
          expect(zones.length).toBe(11); // Should still have 11 zones
        }
      ),
      { numRuns: Math.min(30, TEST_CONFIG.PROPERTY_TEST_RUNS) }
    );
  });
});