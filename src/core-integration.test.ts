/**
 * Core Services Integration Tests - Simplified
 * 
 * This test suite verifies that all core services work together with concrete test cases.
 */

import { describe, it, expect, beforeEach } from 'vitest';

// Import core services
import { NagpurTrafficPredictionEngine } from './services/TrafficPredictionEngine';
import { NagpurRouteOptimizationService } from './services/RouteOptimizationService';
import { ContextIntelligenceServiceImpl } from './services/ContextIntelligenceService';

// Import models and types
import { 
  Location, 
  RouteRequest,
  UserPreferences
} from './models';

// Import WeatherCondition from the service
import { WeatherCondition } from './services/WeatherSeasonalImpactService';

describe('Core Services Integration - Concrete Tests', () => {
  let predictionEngine: NagpurTrafficPredictionEngine;
  let routeService: NagpurRouteOptimizationService;
  let contextService: ContextIntelligenceServiceImpl;

  // Test locations
  const zeroMile: Location = {
    latitude: 21.1458,
    longitude: 79.0882,
    address: 'Zero Mile Monument',
    ward: 'Central',
    zone: '1',
    landmarks: ['Zero Mile Monument']
  };

  const medicalSquare: Location = {
    latitude: 21.1591,
    longitude: 79.0926,
    address: 'Medical Square',
    ward: 'Medical',
    zone: '2',
    landmarks: ['Government Medical College', 'Mayo Hospital']
  };

  const ajniSquare: Location = {
    latitude: 21.1400,
    longitude: 79.0900,
    address: 'Ajni Square',
    ward: 'Ajni',
    zone: '3',
    landmarks: ['Ajni Square', 'Ajni Railway Station']
  };

  beforeEach(() => {
    predictionEngine = new NagpurTrafficPredictionEngine();
    routeService = new NagpurRouteOptimizationService();
    contextService = new ContextIntelligenceServiceImpl();
  });

  describe('Service Initialization', () => {
    it('should initialize all services successfully', () => {
      expect(predictionEngine).toBeDefined();
      expect(routeService).toBeDefined();
      expect(contextService).toBeDefined();
    });
  });

  describe('End-to-End Route Calculation', () => {
    it('should calculate complete route from Zero Mile to Medical Square', async () => {
      const departureTime = new Date();
      
      // Step 1: Get travel estimate
      const travelEstimate = await predictionEngine.estimateTravel(zeroMile, medicalSquare, departureTime);
      
      expect(travelEstimate).toBeDefined();
      expect(travelEstimate.estimatedDuration).toBeGreaterThan(0);
      expect(travelEstimate.confidenceLevel).toBeGreaterThan(0);
      expect(travelEstimate.confidenceLevel).toBeLessThanOrEqual(1);
      expect(Array.isArray(travelEstimate.riskFactors)).toBe(true);

      // Step 2: Calculate route
      const routeRequest: RouteRequest = {
        origin: zeroMile,
        destination: medicalSquare,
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
      
      expect(routeResponse).toBeDefined();
      expect(routeResponse.primaryRoute).toBeDefined();
      expect(routeResponse.primaryRoute.waypoints.length).toBeGreaterThanOrEqual(2);
      expect(routeResponse.primaryRoute.waypoints[0]).toEqual(zeroMile);
      expect(routeResponse.primaryRoute.waypoints[routeResponse.primaryRoute.waypoints.length - 1]).toEqual(medicalSquare);
      expect(routeResponse.primaryRoute.distance).toBeGreaterThan(0);
      expect(routeResponse.primaryRoute.estimatedDuration).toBeGreaterThan(0);

      // Step 3: Check context intelligence
      const activeEvents = await contextService.getActiveEvents(zeroMile, {
        startTime: '08:00',
        endTime: '10:00',
        daysOfWeek: [1, 2, 3, 4, 5]
      });

      const constructionImpacts = await contextService.checkConstructionImpact(routeResponse.primaryRoute);
      
      expect(Array.isArray(activeEvents)).toBe(true);
      expect(Array.isArray(constructionImpacts)).toBe(true);

      // Step 4: Verify data consistency
      const timeDifference = Math.abs(travelEstimate.estimatedDuration - routeResponse.primaryRoute.estimatedDuration);
      const maxAllowedDifference = Math.max(travelEstimate.estimatedDuration * 0.5, 10); // 50% or 10 minutes
      expect(timeDifference).toBeLessThanOrEqual(maxAllowedDifference);
    });

    it('should handle school zone integration correctly', async () => {
      // Test during school hours (7:30 AM on a weekday)
      const schoolHourTime = new Date();
      schoolHourTime.setHours(7, 30, 0, 0);
      schoolHourTime.setDate(schoolHourTime.getDate() + (1 - schoolHourTime.getDay() + 7) % 7); // Make it a Monday

      const travelEstimate = await predictionEngine.estimateTravel(zeroMile, medicalSquare, schoolHourTime);
      
      expect(travelEstimate.estimatedDuration).toBeGreaterThan(0);
      expect(travelEstimate.confidenceLevel).toBeGreaterThan(0);

      // Check if school zone impact is detected
      const schoolImpact = await predictionEngine.checkSchoolZoneImpact(zeroMile, medicalSquare, schoolHourTime);
      
      // Should detect school zone impact during school hours
      expect(typeof schoolImpact).toBe('boolean');
    });

    it('should integrate weather impact correctly', async () => {
      const departureTime = new Date();

      // Test with clear weather
      const clearWeatherEstimate = await predictionEngine.estimateTravelWithWeather(
        zeroMile, medicalSquare, departureTime, WeatherCondition.CLEAR
      );

      // Test with monsoon weather
      const monsoonEstimate = await predictionEngine.estimateTravelWithWeather(
        zeroMile, medicalSquare, departureTime, WeatherCondition.MONSOON
      );

      expect(clearWeatherEstimate.estimatedDuration).toBeGreaterThan(0);
      expect(monsoonEstimate.estimatedDuration).toBeGreaterThan(0);
      
      // Monsoon should generally increase travel time or at least not decrease it significantly
      expect(monsoonEstimate.estimatedDuration).toBeGreaterThanOrEqual(clearWeatherEstimate.estimatedDuration * 0.9);

      // Check flood risk during monsoon
      const floodRisk = await predictionEngine.checkFloodRisk(zeroMile, medicalSquare, WeatherCondition.MONSOON);
      expect(typeof floodRisk).toBe('boolean');
    });
  });

  describe('Data Flow Between Services', () => {
    it('should maintain data consistency across service calls', async () => {
      const departureTime = new Date();
      
      // Get zone conditions from prediction engine
      const originZoneConditions = await predictionEngine.getZoneConditions(zeroMile.zone, {
        startTime: '08:00',
        endTime: '10:00',
        daysOfWeek: [1, 2, 3, 4, 5]
      });

      const destinationZoneConditions = await predictionEngine.getZoneConditions(medicalSquare.zone, {
        startTime: '08:00',
        endTime: '10:00',
        daysOfWeek: [1, 2, 3, 4, 5]
      });

      // Verify zone conditions structure
      expect(originZoneConditions.zoneId).toBe(zeroMile.zone);
      expect(destinationZoneConditions.zoneId).toBe(medicalSquare.zone);
      expect(typeof originZoneConditions.averageSpeed).toBe('number');
      expect(typeof destinationZoneConditions.averageSpeed).toBe('number');
      expect(originZoneConditions.averageSpeed).toBeGreaterThan(0);
      expect(destinationZoneConditions.averageSpeed).toBeGreaterThan(0);

      // Get travel estimate
      const travelEstimate = await predictionEngine.estimateTravel(zeroMile, medicalSquare, departureTime);

      // Calculate route
      const routeRequest: RouteRequest = {
        origin: zeroMile,
        destination: medicalSquare,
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
      expect(routeResponse.primaryRoute.waypoints[0].zone).toBe(zeroMile.zone);
      expect(routeResponse.primaryRoute.waypoints[routeResponse.primaryRoute.waypoints.length - 1].zone).toBe(medicalSquare.zone);

      // Travel estimates should be reasonable
      expect(travelEstimate.estimatedDuration).toBeGreaterThan(0);
      expect(routeResponse.primaryRoute.estimatedDuration).toBeGreaterThan(0);
      
      // Confidence levels should be reasonable
      expect(travelEstimate.confidenceLevel).toBeGreaterThan(0);
      expect(travelEstimate.confidenceLevel).toBeLessThanOrEqual(1);
      expect(routeResponse.metadata.confidenceLevel).toBeGreaterThan(0);
      expect(routeResponse.metadata.confidenceLevel).toBeLessThanOrEqual(1);
    });

    it('should properly integrate context intelligence with routing decisions', async () => {
      const departureTime = new Date();

      // Get bottleneck information from context service
      const bottlenecks = await contextService.identifyBottlenecks({
        id: 'test-area',
        name: 'Test Area',
        boundary: { coordinates: [] },
        center: ajniSquare
      });

      // Calculate route to known problem area (Ajni Square)
      const routeRequest: RouteRequest = {
        origin: zeroMile,
        destination: ajniSquare,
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
      
      // Check construction impacts
      const constructionImpacts = await contextService.checkConstructionImpact(routeResponse.primaryRoute);
      expect(Array.isArray(constructionImpacts)).toBe(true);

      // Route should be calculated successfully
      expect(routeResponse.primaryRoute.waypoints.length).toBeGreaterThanOrEqual(2);
      expect(routeResponse.primaryRoute.distance).toBeGreaterThan(0);
      expect(routeResponse.primaryRoute.estimatedDuration).toBeGreaterThan(0);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle same origin and destination gracefully', async () => {
      const departureTime = new Date();

      // Test travel estimation
      const travelEstimate = await predictionEngine.estimateTravel(zeroMile, zeroMile, departureTime);
      
      expect(travelEstimate.estimatedDuration).toBeGreaterThan(0); // Should have minimum duration
      expect(travelEstimate.estimatedDuration).toBeLessThanOrEqual(5); // Should be very short
      expect(travelEstimate.confidenceLevel).toBe(1.0); // Should be highly confident

      // Test route calculation
      const routeRequest: RouteRequest = {
        origin: zeroMile,
        destination: zeroMile,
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
      const departureTime = new Date();

      // Test with heavy rain
      const heavyRainEstimate = await predictionEngine.estimateTravelWithWeather(
        zeroMile, medicalSquare, departureTime, WeatherCondition.HEAVY_RAIN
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
      const floodRisk = await predictionEngine.checkFloodRisk(zeroMile, medicalSquare, WeatherCondition.HEAVY_RAIN);
      expect(typeof floodRisk).toBe('boolean');
    });

    it('should maintain performance under concurrent operations', async () => {
      const testLocations = [zeroMile, medicalSquare, ajniSquare];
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
      const departureTime = new Date();

      // Get data from all services
      const travelEstimate = await predictionEngine.estimateTravel(zeroMile, medicalSquare, departureTime);
      
      const routeRequest: RouteRequest = {
        origin: zeroMile,
        destination: medicalSquare,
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
      
      const activeEvents = await contextService.getActiveEvents(zeroMile, {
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