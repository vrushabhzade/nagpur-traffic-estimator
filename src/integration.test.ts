/**
 * Core Services Integration Tests
 * 
 * This test suite verifies that all core services (prediction, routing, context intelligence) 
 * work together correctly and that data flows properly between services.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';

// Import core services
import { NagpurTrafficPredictionEngine } from './services/TrafficPredictionEngine';
import { NagpurRouteOptimizationService } from './services/RouteOptimizationService';
import { ContextIntelligenceServiceImpl } from './services/ContextIntelligenceService';

// Import models and types
import { 
  Location, 
  Route, 
  TravelEstimate, 
  UserPreferences, 
  RouteRequest,
  CongestionLevel,
  EventType,
  Event,
  TrafficImpact,
  RiskLevel
} from './models';

// Import WeatherCondition from the service
import { WeatherCondition } from './services/WeatherSeasonalImpactService';

// Import utilities
import { calculateDistance } from './utils/geoUtils';
import { locationArb, routeArb } from './test/generators';
import { NAGPUR_CONSTANTS } from './utils/constants';

describe('Core Services Integration Tests', () => {
  let predictionEngine: NagpurTrafficPredictionEngine;
  let routeService: NagpurRouteOptimizationService;
  let contextService: ContextIntelligenceServiceImpl;

  beforeEach(() => {
    predictionEngine = new NagpurTrafficPredictionEngine();
    routeService = new NagpurRouteOptimizationService();
    contextService = new ContextIntelligenceServiceImpl();
  });

  describe('Service Initialization and Basic Functionality', () => {
    it('should initialize all services without errors', () => {
      expect(predictionEngine).toBeDefined();
      expect(routeService).toBeDefined();
      expect(contextService).toBeDefined();
    });

    it('should have consistent service interfaces', () => {
      // Verify prediction engine interface
      expect(typeof predictionEngine.estimateTravel).toBe('function');
      expect(typeof predictionEngine.getZoneConditions).toBe('function');
      expect(typeof predictionEngine.predictCongestion).toBe('function');

      // Verify route optimization service interface
      expect(typeof routeService.calculateOptimalRoute).toBe('function');
      expect(typeof routeService.applyLocalConstraints).toBe('function');
      expect(typeof routeService.findAlternateRoutes).toBe('function');

      // Verify context intelligence service interface
      expect(typeof contextService.getActiveEvents).toBe('function');
      expect(typeof contextService.checkConstructionImpact).toBe('function');
      expect(typeof contextService.getWeatherImpact).toBe('function');
      expect(typeof contextService.getEnforcementZones).toBe('function');
    });
  });

  describe('End-to-End Route Calculation Integration', () => {
    it('should perform complete route calculation with all factors', async () => {
      fc.assert(
        fc.property(
          locationArb, // origin
          locationArb, // destination
          fc.date({ min: new Date('2024-01-01'), max: new Date('2025-12-31') }), // departure time
          async (origin, destination, departureTime) => {
            try {
              // Skip if locations are identical or too close
              const distance = calculateDistance(origin, destination);
              if (distance < 0.5) { // Less than 500 meters
                return true; // Skip this test case
              }
              
              // Step 1: Get travel estimate from prediction engine
              const travelEstimate = await predictionEngine.estimateTravel(origin, destination, departureTime);
              
              // Verify travel estimate structure
              expect(travelEstimate).toBeDefined();
              expect(typeof travelEstimate.estimatedDuration).toBe('number');
              expect(travelEstimate.estimatedDuration).toBeGreaterThan(0);
              expect(typeof travelEstimate.confidenceLevel).toBe('number');
              expect(travelEstimate.confidenceLevel).toBeGreaterThan(0);
              expect(travelEstimate.confidenceLevel).toBeLessThanOrEqual(1);
              expect(Array.isArray(travelEstimate.riskFactors)).toBe(true);

              // Step 2: Calculate optimal route using route service
              const routeRequest: RouteRequest = {
                origin,
                destination,
                departureTime,
                preferences: {
                  avoidSchoolZones: false,
                  preferMainRoads: true,
                  acceptLongerSaferRoutes: false,
                  notificationSettings: {
                    enablePushNotifications: true,
                    enableWhatsAppUpdates: false,
                    trafficAlertThreshold: 0.7,
                    constructionAlerts: true,
                    weatherAlerts: true,
                    enforcementAlerts: true
                  }
                },
                avoidanceRules: []
              };

              const routeResponse = await routeService.calculateOptimalRoute(routeRequest);
              
              // Verify route response structure
              expect(routeResponse).toBeDefined();
              expect(routeResponse.primaryRoute).toBeDefined();
              expect(Array.isArray(routeResponse.alternativeRoutes)).toBe(true);
              expect(routeResponse.metadata).toBeDefined();

              const primaryRoute = routeResponse.primaryRoute;
              expect(Array.isArray(primaryRoute.waypoints)).toBe(true);
              expect(primaryRoute.waypoints.length).toBeGreaterThanOrEqual(2);
              expect(primaryRoute.waypoints[0]).toEqual(origin);
              expect(primaryRoute.waypoints[primaryRoute.waypoints.length - 1]).toEqual(destination);
              expect(typeof primaryRoute.distance).toBe('number');
              expect(primaryRoute.distance).toBeGreaterThanOrEqual(0);
              expect(typeof primaryRoute.estimatedDuration).toBe('number');
              expect(primaryRoute.estimatedDuration).toBeGreaterThan(0);

              // Step 3: Check context intelligence factors
              const activeEvents = await contextService.getActiveEvents(origin, {
                startTime: departureTime.toISOString().substring(11, 16),
                endTime: new Date(departureTime.getTime() + 2 * 60 * 60 * 1000).toISOString().substring(11, 16),
                daysOfWeek: [departureTime.getDay()]
              });

              const constructionImpacts = await contextService.checkConstructionImpact(primaryRoute);
              
              // Verify context data structure
              expect(Array.isArray(activeEvents)).toBe(true);
              expect(Array.isArray(constructionImpacts)).toBe(true);

              // Step 4: Verify data consistency between services
              // Travel estimate duration should be reasonably close to route duration
              const durationDifference = Math.abs(travelEstimate.estimatedDuration - primaryRoute.estimatedDuration);
              const maxAllowedDifference = Math.max(travelEstimate.estimatedDuration * 0.5, 5); // 50% or 5 minutes
              expect(durationDifference).toBeLessThanOrEqual(maxAllowedDifference);

              // Route distance should be consistent with geographic distance
              const directDistance = calculateDistance(origin, destination);
              
              // Handle same location case
              if (directDistance === 0 || !isFinite(directDistance)) {
                expect(primaryRoute.distance).toBeGreaterThanOrEqual(0);
                expect(primaryRoute.distance).toBeLessThanOrEqual(1); // Very short route for same location
              } else {
                expect(primaryRoute.distance).toBeGreaterThanOrEqual(directDistance);
                expect(primaryRoute.distance).toBeLessThanOrEqual(directDistance * 3); // Route shouldn't be more than 3x direct distance
              }

              // Step 5: Verify risk factors are properly integrated
              if (constructionImpacts.length > 0) {
                // If there are construction impacts, they should be reflected in risk factors or route restrictions
                const hasConstructionRisk = travelEstimate.riskFactors.some(rf => 
                  rf.description.toLowerCase().includes('construction')
                ) || primaryRoute.restrictions.some(r => 
                  r.description.toLowerCase().includes('construction')
                );
                expect(hasConstructionRisk).toBe(true);
              }

              // Step 6: Verify metadata consistency
              expect(routeResponse.metadata.calculationTime).toBeGreaterThan(0);
              expect(Array.isArray(routeResponse.metadata.dataSources)).toBe(true);
              expect(routeResponse.metadata.dataSources.length).toBeGreaterThan(0);
              expect(typeof routeResponse.metadata.confidenceLevel).toBe('number');
              expect(routeResponse.metadata.confidenceLevel).toBeGreaterThan(0);
              expect(routeResponse.metadata.confidenceLevel).toBeLessThanOrEqual(1);
              
              return true;
            } catch (error) {
              console.error('Integration test error:', error);
              return false;
            }
            
            // Verify route response structure
            expect(routeResponse).toBeDefined();
            expect(routeResponse.primaryRoute).toBeDefined();
            expect(Array.isArray(routeResponse.alternativeRoutes)).toBe(true);
            expect(routeResponse.metadata).toBeDefined();

            const primaryRoute = routeResponse.primaryRoute;
            expect(Array.isArray(primaryRoute.waypoints)).toBe(true);
            expect(primaryRoute.waypoints.length).toBeGreaterThanOrEqual(2);
            expect(primaryRoute.waypoints[0]).toEqual(origin);
            expect(primaryRoute.waypoints[primaryRoute.waypoints.length - 1]).toEqual(destination);
            expect(typeof primaryRoute.distance).toBe('number');
            expect(primaryRoute.distance).toBeGreaterThanOrEqual(0); // Allow 0 distance for same location
            expect(typeof primaryRoute.estimatedDuration).toBe('number');
            expect(primaryRoute.estimatedDuration).toBeGreaterThan(0);

            // Step 3: Check context intelligence factors
            const activeEvents = await contextService.getActiveEvents(origin, {
              startTime: departureTime.toISOString().substring(11, 16),
              endTime: new Date(departureTime.getTime() + 2 * 60 * 60 * 1000).toISOString().substring(11, 16),
              daysOfWeek: [departureTime.getDay()]
            });

            const constructionImpacts = await contextService.checkConstructionImpact(primaryRoute);
            
            // Verify context data structure
            expect(Array.isArray(activeEvents)).toBe(true);
            expect(Array.isArray(constructionImpacts)).toBe(true);

            // Step 4: Verify data consistency between services
            // Travel estimate duration should be reasonably close to route duration
            const durationDifference = Math.abs(travelEstimate.estimatedDuration - primaryRoute.estimatedDuration);
            const maxAllowedDifference = Math.max(travelEstimate.estimatedDuration * 0.5, 5); // 50% or 5 minutes
            expect(durationDifference).toBeLessThanOrEqual(maxAllowedDifference);

            // Route distance should be consistent with geographic distance
            const directDistance = calculateDistance(origin, destination);
            
            // Handle same location case
            if (directDistance === 0 || !isFinite(directDistance)) {
              expect(primaryRoute.distance).toBeGreaterThanOrEqual(0);
              expect(primaryRoute.distance).toBeLessThanOrEqual(1); // Very short route for same location
            } else {
              expect(primaryRoute.distance).toBeGreaterThanOrEqual(directDistance);
              expect(primaryRoute.distance).toBeLessThanOrEqual(directDistance * 3); // Route shouldn't be more than 3x direct distance
            }

            // Step 5: Verify risk factors are properly integrated
            if (constructionImpacts.length > 0) {
              // If there are construction impacts, they should be reflected in risk factors or route restrictions
              const hasConstructionRisk = travelEstimate.riskFactors.some(rf => 
                rf.description.toLowerCase().includes('construction')
              ) || primaryRoute.restrictions.some(r => 
                r.description.toLowerCase().includes('construction')
              );
              expect(hasConstructionRisk).toBe(true);
            }

            // Step 6: Verify metadata consistency
            expect(routeResponse.metadata.calculationTime).toBeGreaterThan(0);
            expect(Array.isArray(routeResponse.metadata.dataSources)).toBe(true);
            expect(routeResponse.metadata.dataSources.length).toBeGreaterThan(0);
            expect(typeof routeResponse.metadata.confidenceLevel).toBe('number');
            expect(routeResponse.metadata.confidenceLevel).toBeGreaterThan(0);
            expect(routeResponse.metadata.confidenceLevel).toBeLessThanOrEqual(1);
          }
        ),
        { numRuns: 50 } // Reduced runs for integration tests
      );
    });

    it('should handle school zone integration correctly', async () => {
      // Create a location in a school zone (Zone 4 - Hanuman Nagar)
      const schoolZoneOrigin: Location = {
        latitude: 21.1350,
        longitude: 79.0750,
        address: 'School Area, Hanuman Nagar',
        ward: 'Hanuman Nagar',
        zone: '4',
        landmarks: ['Local School', 'Residential Area']
      };

      const destination: Location = {
        latitude: 21.1500,
        longitude: 79.0800,
        address: 'Medical Square',
        ward: 'Medical',
        zone: '2',
        landmarks: ['Medical Square']
      };

      // Test during school hours
      const schoolHourTime = new Date();
      schoolHourTime.setHours(7, 30, 0, 0); // 7:30 AM - school hour
      schoolHourTime.setDate(schoolHourTime.getDate() + (1 - schoolHourTime.getDay() + 7) % 7); // Make it a Monday

      // Get travel estimate
      const travelEstimate = await predictionEngine.estimateTravel(schoolZoneOrigin, destination, schoolHourTime);
      
      // Check if school zone impact is detected
      const schoolImpact = await predictionEngine.checkSchoolZoneImpact(schoolZoneOrigin, destination, schoolHourTime);
      expect(schoolImpact).toBe(true);

      // Calculate route
      const routeRequest: RouteRequest = {
        origin: schoolZoneOrigin,
        destination,
        departureTime: schoolHourTime,
        preferences: {
          avoidSchoolZones: true,
          preferMainRoads: true,
          acceptLongerSaferRoutes: false,
          notificationSettings: {
            enablePushNotifications: true,
            enableWhatsAppUpdates: false,
            trafficAlertThreshold: 0.7,
            constructionAlerts: true,
            weatherAlerts: true,
            enforcementAlerts: true
          }
        },
        avoidanceRules: []
      };

      const routeResponse = await routeService.calculateOptimalRoute(routeRequest);

      // Verify school zone considerations are applied
      expect(travelEstimate.riskFactors.some(rf => 
        rf.description.toLowerCase().includes('school')
      )).toBe(true);

      // Travel time should be higher during school hours
      const nonSchoolTime = new Date(schoolHourTime);
      nonSchoolTime.setHours(14, 0, 0, 0); // 2:00 PM - non-school hour

      const nonSchoolEstimate = await predictionEngine.estimateTravel(schoolZoneOrigin, destination, nonSchoolTime);
      
      // School hour estimate should generally be higher (allowing for some variance)
      expect(travelEstimate.estimatedDuration).toBeGreaterThanOrEqual(nonSchoolEstimate.estimatedDuration * 0.9);
    });

    it('should integrate weather impact correctly', async () => {
      const origin: Location = {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      };

      const destination: Location = {
        latitude: 21.1600,
        longitude: 79.0900,
        address: 'Outer Ring Road',
        ward: 'Outer',
        zone: '11',
        landmarks: ['Ring Road']
      };

      const departureTime = new Date();

      // Test with clear weather
      const clearWeatherEstimate = await predictionEngine.estimateTravelWithWeather(
        origin, destination, departureTime, WeatherCondition.CLEAR
      );

      // Test with monsoon weather
      const monsoonEstimate = await predictionEngine.estimateTravelWithWeather(
        origin, destination, departureTime, WeatherCondition.MONSOON
      );

      // Monsoon should generally increase travel time
      expect(monsoonEstimate.estimatedDuration).toBeGreaterThanOrEqual(clearWeatherEstimate.estimatedDuration);

      // Check flood risk during monsoon
      const floodRisk = await predictionEngine.checkFloodRisk(origin, destination, WeatherCondition.MONSOON);
      
      // Monsoon should have higher risk factors
      expect(monsoonEstimate.riskFactors.length).toBeGreaterThanOrEqual(clearWeatherEstimate.riskFactors.length);
      
      // Confidence should be lower in adverse weather
      expect(monsoonEstimate.confidenceLevel).toBeLessThanOrEqual(clearWeatherEstimate.confidenceLevel);
    });
  });

  describe('Data Flow Between Services', () => {
    it('should maintain data consistency across service calls', async () => {
      fc.assert(
        fc.property(
          locationArb,
          locationArb,
          async (origin, destination) => {
            try {
              // Skip if locations are identical or too close
              const distance = calculateDistance(origin, destination);
              if (distance < 0.5) { // Less than 500 meters
                return true; // Skip this test case
              }
              
              const departureTime = new Date();
              
              // Get zone conditions from prediction engine
              const originZoneConditions = await predictionEngine.getZoneConditions(origin.zone, {
                startTime: '08:00',
                endTime: '10:00',
                daysOfWeek: [1, 2, 3, 4, 5]
              });

              const destinationZoneConditions = await predictionEngine.getZoneConditions(destination.zone, {
                startTime: '08:00',
                endTime: '10:00',
                daysOfWeek: [1, 2, 3, 4, 5]
              });

              // Verify zone conditions structure
              expect(originZoneConditions.zoneId).toBe(origin.zone);
              expect(destinationZoneConditions.zoneId).toBe(destination.zone);
              expect(Object.values(CongestionLevel)).toContain(originZoneConditions.congestionLevel);
              expect(Object.values(CongestionLevel)).toContain(destinationZoneConditions.congestionLevel);

              // Get travel estimate
              const travelEstimate = await predictionEngine.estimateTravel(origin, destination, departureTime);

              // Calculate route
              const routeRequest: RouteRequest = {
                origin,
                destination,
                departureTime,
                preferences: {
                  avoidSchoolZones: false,
                  preferMainRoads: true,
                  acceptLongerSaferRoutes: false,
                  notificationSettings: {
                    enablePushNotifications: true,
                    enableWhatsAppUpdates: false,
                    trafficAlertThreshold: 0.7,
                    constructionAlerts: true,
                    weatherAlerts: true,
                    enforcementAlerts: true
                  }
                },
                avoidanceRules: []
              };

              const routeResponse = await routeService.calculateOptimalRoute(routeRequest);

              // Verify data consistency
              // 1. Zone information should be consistent
              expect(routeResponse.primaryRoute.waypoints[0].zone).toBe(origin.zone);
              expect(routeResponse.primaryRoute.waypoints[routeResponse.primaryRoute.waypoints.length - 1].zone).toBe(destination.zone);

              // 2. Risk levels should be consistent
              if (originZoneConditions.congestionLevel === CongestionLevel.HEAVY || 
                  destinationZoneConditions.congestionLevel === CongestionLevel.HEAVY) {
                expect(routeResponse.primaryRoute.riskLevel).not.toBe(RiskLevel.LOW);
              }

              // 3. Travel estimates should be reasonable
              expect(travelEstimate.estimatedDuration).toBeGreaterThan(0);
              expect(routeResponse.primaryRoute.estimatedDuration).toBeGreaterThan(0);

              // 4. Confidence levels should be reasonable
              expect(travelEstimate.confidenceLevel).toBeGreaterThan(0);
              expect(travelEstimate.confidenceLevel).toBeLessThanOrEqual(1);
              expect(routeResponse.metadata.confidenceLevel).toBeGreaterThan(0);
              expect(routeResponse.metadata.confidenceLevel).toBeLessThanOrEqual(1);
              
              return true;
            } catch (error) {
              console.error('Data consistency test error:', error);
              return false;
            }
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should properly integrate context intelligence with routing decisions', async () => {
      const origin: Location = {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      };

      const destination: Location = {
        latitude: 21.1400,
        longitude: 79.0900,
        address: 'Ajni Square',
        ward: 'Ajni',
        zone: '3',
        landmarks: ['Ajni Square'] // Known problem area
      };

      const departureTime = new Date();

      // Get bottleneck information from context service
      const bottlenecks = await contextService.identifyBottlenecks({
        id: 'test-area',
        name: 'Test Area',
        boundary: { coordinates: [] },
        center: destination
      });

      // Calculate route
      const routeRequest: RouteRequest = {
        origin,
        destination,
        departureTime,
        preferences: {
          avoidSchoolZones: false,
          preferMainRoads: true,
          acceptLongerSaferRoutes: true, // Should consider bottlenecks
          notificationSettings: {
            enablePushNotifications: true,
            enableWhatsAppUpdates: false,
            trafficAlertThreshold: 0.7,
            constructionAlerts: true,
            weatherAlerts: true,
            enforcementAlerts: true
          }
        },
        avoidanceRules: []
      };

      const routeResponse = await routeService.calculateOptimalRoute(routeRequest);

      // Verify bottleneck integration
      expect(Array.isArray(bottlenecks)).toBe(true);
      
      // If Ajni Square is identified as a bottleneck, it should affect routing
      const ajniBottleneck = bottlenecks.find(b => b.name.includes('Ajni'));
      if (ajniBottleneck && ajniBottleneck.severityScore > 0.7) {
        // High severity bottleneck should result in higher risk level or alternative routes
        expect(
          routeResponse.primaryRoute.riskLevel === RiskLevel.HIGH ||
          routeResponse.alternativeRoutes.length > 0
        ).toBe(true);
      }

      // Check construction impacts
      const constructionImpacts = await contextService.checkConstructionImpact(routeResponse.primaryRoute);
      
      // If there are construction impacts, they should be reflected in the route
      if (constructionImpacts.length > 0) {
        const hasConstructionConsideration = 
          routeResponse.primaryRoute.restrictions.some(r => 
            r.description.toLowerCase().includes('construction')
          ) ||
          routeResponse.metadata.factorsConsidered.includes('construction');
        
        expect(hasConstructionConsideration).toBe(true);
      }
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle same origin and destination gracefully', async () => {
      const sameLocation: Location = {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      };

      const departureTime = new Date();

      // Test travel estimation
      const travelEstimate = await predictionEngine.estimateTravel(sameLocation, sameLocation, departureTime);
      
      expect(travelEstimate.estimatedDuration).toBeGreaterThan(0); // Should have minimum duration
      expect(travelEstimate.estimatedDuration).toBeLessThanOrEqual(5); // Should be very short
      expect(travelEstimate.confidenceLevel).toBe(1.0); // Should be highly confident

      // Test route calculation
      const routeRequest: RouteRequest = {
        origin: sameLocation,
        destination: sameLocation,
        departureTime,
        preferences: {
          avoidSchoolZones: false,
          preferMainRoads: true,
          acceptLongerSaferRoutes: false,
          notificationSettings: {
            enablePushNotifications: true,
            enableWhatsAppUpdates: false,
            trafficAlertThreshold: 0.7,
            constructionAlerts: true,
            weatherAlerts: true,
            enforcementAlerts: true
          }
        },
        avoidanceRules: []
      };

      const routeResponse = await routeService.calculateOptimalRoute(routeRequest);
      
      expect(routeResponse.primaryRoute.waypoints.length).toBeGreaterThanOrEqual(2);
      expect(routeResponse.primaryRoute.distance).toBeGreaterThanOrEqual(0);
      expect(routeResponse.primaryRoute.estimatedDuration).toBeGreaterThan(0);
    });

    it('should handle extreme weather conditions', async () => {
      const origin: Location = {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      };

      const destination: Location = {
        latitude: 21.1600,
        longitude: 79.0900,
        address: 'Outer Area',
        ward: 'Outer',
        zone: '11',
        landmarks: ['Ring Road']
      };

      const departureTime = new Date();

      // Test with heavy rain
      const heavyRainEstimate = await predictionEngine.estimateTravelWithWeather(
        origin, destination, departureTime, WeatherCondition.HEAVY_RAIN
      );

      expect(heavyRainEstimate.estimatedDuration).toBeGreaterThan(0);
      expect(heavyRainEstimate.confidenceLevel).toBeGreaterThan(0);
      expect(heavyRainEstimate.confidenceLevel).toBeLessThanOrEqual(1);
      
      // Should have weather-related risk factors
      expect(heavyRainEstimate.riskFactors.some(rf => 
        rf.description.toLowerCase().includes('rain') || 
        rf.description.toLowerCase().includes('weather') ||
        rf.description.toLowerCase().includes('flood')
      )).toBe(true);

      // Test flood risk
      const floodRisk = await predictionEngine.checkFloodRisk(origin, destination, WeatherCondition.HEAVY_RAIN);
      // Should not throw error, regardless of result
      expect(typeof floodRisk).toBe('boolean');
    });

    it('should maintain performance under load', async () => {
      const testLocations: Location[] = [
        {
          latitude: 21.1458,
          longitude: 79.0882,
          address: 'Zero Mile Monument',
          ward: 'Central',
          zone: '1',
          landmarks: ['Zero Mile Monument']
        },
        {
          latitude: 21.1500,
          longitude: 79.0800,
          address: 'Medical Square',
          ward: 'Medical',
          zone: '2',
          landmarks: ['Medical Square']
        },
        {
          latitude: 21.1400,
          longitude: 79.0900,
          address: 'Ajni Square',
          ward: 'Ajni',
          zone: '3',
          landmarks: ['Ajni Square']
        }
      ];

      const departureTime = new Date();
      const startTime = Date.now();

      // Perform multiple concurrent operations
      const promises = [];
      
      for (let i = 0; i < testLocations.length; i++) {
        for (let j = 0; j < testLocations.length; j++) {
          if (i !== j) {
            promises.push(predictionEngine.estimateTravel(testLocations[i], testLocations[j], departureTime));
          }
        }
      }

      const results = await Promise.all(promises);
      const endTime = Date.now();
      const totalTime = endTime - startTime;

      // All operations should complete successfully
      expect(results.length).toBeGreaterThan(0);
      results.forEach(result => {
        expect(result.estimatedDuration).toBeGreaterThan(0);
        expect(result.confidenceLevel).toBeGreaterThan(0);
        expect(result.confidenceLevel).toBeLessThanOrEqual(1);
      });

      // Should complete within reasonable time (10 seconds for all operations)
      expect(totalTime).toBeLessThan(10000);
    });
  });

  describe('Service Integration Validation', () => {
    it('should validate that all services use consistent data models', async () => {
      const origin: Location = {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      };

      const destination: Location = {
        latitude: 21.1500,
        longitude: 79.0800,
        address: 'Medical Square',
        ward: 'Medical',
        zone: '2',
        landmarks: ['Medical Square']
      };

      const departureTime = new Date();

      // Get data from all services
      const travelEstimate = await predictionEngine.estimateTravel(origin, destination, departureTime);
      
      const routeRequest: RouteRequest = {
        origin,
        destination,
        departureTime,
        preferences: {
          avoidSchoolZones: false,
          preferMainRoads: true,
          acceptLongerSaferRoutes: false,
          notificationSettings: {
            enablePushNotifications: true,
            enableWhatsAppUpdates: false,
            trafficAlertThreshold: 0.7,
            constructionAlerts: true,
            weatherAlerts: true,
            enforcementAlerts: true
          }
        },
        avoidanceRules: []
      };

      const routeResponse = await routeService.calculateOptimalRoute(routeRequest);
      
      const activeEvents = await contextService.getActiveEvents(origin, {
        startTime: '08:00',
        endTime: '10:00',
        daysOfWeek: [1, 2, 3, 4, 5]
      });

      // Validate consistent Location model usage
      expect(routeResponse.primaryRoute.waypoints[0]).toMatchObject({
        latitude: expect.any(Number),
        longitude: expect.any(Number),
        address: expect.any(String),
        ward: expect.any(String),
        zone: expect.any(String),
        landmarks: expect.any(Array)
      });

      // Validate consistent risk factor structure
      travelEstimate.riskFactors.forEach(rf => {
        expect(rf).toMatchObject({
          type: expect.any(String),
          severity: expect.any(Number),
          description: expect.any(String)
        });
        expect(rf.severity).toBeGreaterThanOrEqual(0);
        expect(rf.severity).toBeLessThanOrEqual(1);
      });

      // Validate consistent event structure
      activeEvents.forEach(event => {
        expect(event).toMatchObject({
          id: expect.any(String),
          type: expect.any(String),
          location: expect.objectContaining({
            latitude: expect.any(Number),
            longitude: expect.any(Number)
          }),
          startTime: expect.any(Date),
          endTime: expect.any(Date),
          impactRadius: expect.any(Number)
        });
        expect(Object.values(EventType)).toContain(event.type);
      });

      // Validate time consistency
      expect(travelEstimate.estimatedDuration).toBeGreaterThan(0);
      expect(routeResponse.primaryRoute.estimatedDuration).toBeGreaterThan(0);
      
      // Both estimates should be in the same ballpark (within 100% difference)
      const timeDifference = Math.abs(travelEstimate.estimatedDuration - routeResponse.primaryRoute.estimatedDuration);
      const maxTime = Math.max(travelEstimate.estimatedDuration, routeResponse.primaryRoute.estimatedDuration);
      expect(timeDifference / maxTime).toBeLessThanOrEqual(1.0);
    });
  });
});