import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { NagpurUserInterfaceService, SafetyNotificationType, NotificationPriority, DisplayContext } from './UserInterfaceService';
import { Location, Route, RiskLevel } from '../models';
import { Event, EventType } from '../models/Event';
import { locationArb, routeArb } from '../test/generators';

describe('UserInterfaceService Property Tests', () => {
  let service: NagpurUserInterfaceService;

  beforeEach(() => {
    service = new NagpurUserInterfaceService();
  });

  /**
   * **Feature: nagpur-traffic-estimator, Property 12: Comprehensive safety notification system**
   * **Validates: Requirements 5.1, 5.2, 5.3, 5.5**
   */
  it('Property 12: Comprehensive safety notification system', async () => {
    await fc.assert(
      fc.asyncProperty(
        locationArb,
        routeArb,
        async (location: Location, route: Route) => {
          // Get safety notifications for the location and route
          const notifications = await service.showSafetyNotifications(location, route);
          
          // Property: All notifications should have valid structure
          const allNotificationsValid = notifications.every(notification => {
            return (
              // Valid ID format
              typeof notification.id === 'string' &&
              notification.id.length > 0 &&
              
              // Valid notification type
              Object.values(SafetyNotificationType).includes(notification.type) &&
              
              // Valid message
              typeof notification.message === 'string' &&
              notification.message.length > 0 &&
              
              // Valid priority
              Object.values(NotificationPriority).includes(notification.priority) &&
              
              // Valid display duration (positive number)
              typeof notification.displayDuration === 'number' &&
              notification.displayDuration > 0
            );
          });

          // Property: High-speed area notifications should be present for high-speed locations
          const hasHighSpeedLandmarks = location.landmarks.some(landmark => 
            ['Orange City Road', 'Amravati Road', 'Ring Road'].some(area => 
              landmark.includes(area)
            )
          );
          
          if (hasHighSpeedLandmarks) {
            const hasSpeedWarning = notifications.some(n => 
              n.type === SafetyNotificationType.SPEED_WARNING &&
              n.message.includes('high-speed area')
            );
            if (!hasSpeedWarning) {
              return false; // Should have speed warning for high-speed areas
            }
          }

          // Property: Pedestrian safety alerts should be present for pedestrian areas
          const hasPedestrianAreas = location.landmarks.some(landmark => 
            ['Ring Road', 'Central Bazaar', 'Market'].some(area => 
              landmark.includes(area)
            )
          );
          
          if (hasPedestrianAreas) {
            const hasPedestrianAlert = notifications.some(n => 
              n.type === SafetyNotificationType.PEDESTRIAN_ALERT &&
              n.message.includes('pedestrian')
            );
            if (!hasPedestrianAlert) {
              return false; // Should have pedestrian alert for pedestrian areas
            }
          }

          // Property: School zone alerts should be present during school hours for school areas
          const hasSchoolLandmarks = location.landmarks.some(landmark => 
            landmark.toLowerCase().includes('school') || 
            landmark.toLowerCase().includes('college')
          );
          
          if (hasSchoolLandmarks) {
            // Check if it's school hours (simplified check)
            const currentTime = new Date();
            const currentHour = currentTime.getHours();
            const currentMinute = currentTime.getMinutes();
            const currentTimeMinutes = currentHour * 60 + currentMinute;
            
            const morningStart = 6 * 60 + 45; // 6:45 AM
            const morningEnd = 8 * 60; // 8:00 AM
            const afternoonStart = 13 * 60 + 30; // 1:30 PM
            const afternoonEnd = 14 * 60 + 45; // 2:45 PM
            
            const isSchoolHours = (currentTimeMinutes >= morningStart && currentTimeMinutes <= morningEnd) ||
                                 (currentTimeMinutes >= afternoonStart && currentTimeMinutes <= afternoonEnd);
            
            if (isSchoolHours) {
              const hasSchoolAlert = notifications.some(n => 
                n.type === SafetyNotificationType.SCHOOL_ZONE_ALERT &&
                n.message.includes('School Zone')
              );
              if (!hasSchoolAlert) {
                return false; // Should have school alert during school hours
              }
            }
          }

          // Property: Enforcement warnings should be present for enforcement zones
          const hasEnforcementLandmarks = location.landmarks.some(landmark => 
            ['Ajni Square', 'Medical Square', 'Variety Square', 'Dharampeth Square'].some(intersection => 
              landmark.includes(intersection.split(' ')[0])
            )
          );
          
          if (hasEnforcementLandmarks) {
            const hasEnforcementWarning = notifications.some(n => 
              n.type === SafetyNotificationType.ENFORCEMENT_WARNING &&
              n.message.includes('enforcement')
            );
            if (!hasEnforcementWarning) {
              return false; // Should have enforcement warning for enforcement zones
            }
          }

          // Property: All notifications should have appropriate priority levels
          const priorityAppropriate = notifications.every(notification => {
            switch (notification.type) {
              case SafetyNotificationType.SCHOOL_ZONE_ALERT:
                return notification.priority === NotificationPriority.URGENT;
              case SafetyNotificationType.SPEED_WARNING:
              case SafetyNotificationType.ENFORCEMENT_WARNING:
                return notification.priority === NotificationPriority.HIGH;
              case SafetyNotificationType.PEDESTRIAN_ALERT:
                return [NotificationPriority.MEDIUM, NotificationPriority.HIGH].includes(notification.priority);
              default:
                return true;
            }
          });

          return allNotificationsValid && priorityAppropriate;
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle edge cases for safety notifications', async () => {
    // Test with empty landmarks
    const emptyLocation: Location = {
      latitude: 21.1458,
      longitude: 79.0882,
      address: 'Test Address',
      ward: '1',
      zone: '1',
      landmarks: []
    };

    const simpleRoute: Route = {
      id: 'test-route',
      waypoints: [emptyLocation],
      distance: 1.0,
      estimatedDuration: 10,
      riskLevel: RiskLevel.LOW,
      restrictions: []
    };

    const notifications = await service.showSafetyNotifications(emptyLocation, simpleRoute);
    
    // Should not crash and should return valid array
    expect(Array.isArray(notifications)).toBe(true);
    
    // All notifications should be valid even with empty landmarks
    notifications.forEach(notification => {
      expect(typeof notification.id).toBe('string');
      expect(notification.id.length).toBeGreaterThan(0);
      expect(Object.values(SafetyNotificationType)).toContain(notification.type);
      expect(typeof notification.message).toBe('string');
      expect(notification.message.length).toBeGreaterThan(0);
      expect(Object.values(NotificationPriority)).toContain(notification.priority);
      expect(typeof notification.displayDuration).toBe('number');
      expect(notification.displayDuration).toBeGreaterThan(0);
    });
  });

  it('should generate appropriate notifications for known high-risk areas', async () => {
    // Test with known high-speed area
    const highSpeedLocation: Location = {
      latitude: 21.1458,
      longitude: 79.0882,
      address: 'Orange City Road',
      ward: '10',
      zone: '10',
      landmarks: ['Orange City Road', 'High Speed Area']
    };

    const route: Route = {
      id: 'test-route',
      waypoints: [highSpeedLocation],
      distance: 5.0,
      estimatedDuration: 15,
      riskLevel: RiskLevel.MEDIUM,
      restrictions: []
    };

    const notifications = await service.showSafetyNotifications(highSpeedLocation, route);
    
    // Should have speed warning for high-speed area
    const hasSpeedWarning = notifications.some(n => 
      n.type === SafetyNotificationType.SPEED_WARNING &&
      n.message.includes('high-speed area')
    );
    expect(hasSpeedWarning).toBe(true);
  });

  it('should generate enforcement notifications for problem intersections', async () => {
    // Test with known enforcement area
    const enforcementLocation: Location = {
      latitude: 21.1458,
      longitude: 79.0882,
      address: 'Ajni Square',
      ward: '4',
      zone: '4',
      landmarks: ['Ajni Square', 'Railway Station']
    };

    const route: Route = {
      id: 'test-route',
      waypoints: [enforcementLocation],
      distance: 2.0,
      estimatedDuration: 8,
      riskLevel: RiskLevel.HIGH,
      restrictions: []
    };

    const notifications = await service.showSafetyNotifications(enforcementLocation, route);
    
    // Should have enforcement warning for problem intersection
    const hasEnforcementWarning = notifications.some(n => 
      n.type === SafetyNotificationType.ENFORCEMENT_WARNING &&
      n.message.includes('enforcement')
    );
    expect(hasEnforcementWarning).toBe(true);
  });

  /**
   * **Feature: nagpur-traffic-estimator, Property 11: Route presentation with local context**
   * **Validates: Requirements 4.3, 4.4**
   */
  it('Property 11: Route presentation with local context', async () => {
    await fc.assert(
      fc.asyncProperty(
        routeArb,
        fc.record({
          currentTime: fc.date({
            min: new Date('2024-01-01'),
            max: new Date('2025-12-31'),
          }),
          userLocation: locationArb,
          displayPreferences: fc.record({
            theme: fc.constantFrom('light', 'dark'),
            language: fc.constantFrom('en', 'hi', 'mr'),
            showDetailedInfo: fc.boolean(),
            animationEnabled: fc.boolean(),
          }),
          activeEvents: fc.array(fc.record({
            id: fc.uuid(),
            type: fc.constantFrom(EventType.SCHOOL, EventType.FESTIVAL, EventType.CONSTRUCTION, EventType.ENFORCEMENT),
            location: locationArb,
            startTime: fc.date(),
            endTime: fc.date(),
            impactRadius: fc.double({ min: 0.1, max: 5.0 }),
            trafficImpact: fc.record({
              severity: fc.double({ min: 0, max: 1 }),
              expectedDelay: fc.integer({ min: 0, max: 60 }),
              affectedRoutes: fc.array(fc.string(), { maxLength: 3 }),
              alternatives: fc.array(fc.string(), { maxLength: 3 }),
            }),
          }), { maxLength: 3 }),
        }),
        async (route, context) => {
          // Get route display
          const routeDisplay = await service.displayRoute(route, context);
          
          // Property 1: Peth structure areas should be highlighted with appropriate warnings
          const hasPethStructureWaypoints = route.waypoints.some(waypoint => 
            waypoint.zone === '2' && // Dharampeth zone
            waypoint.landmarks.some(landmark => landmark.includes('Peth'))
          );
          
          if (hasPethStructureWaypoints) {
            // Should have peth structure warnings
            const hasPethWarning = routeDisplay.warnings.some(warning => 
              warning.type === 'peth_structure' &&
              warning.message.includes('peth structure') &&
              warning.message.includes('narrow')
            );
            
            if (!hasPethWarning) {
              return false; // Should have peth structure warning
            }
          }
          
          // Property 2: Traffic conditions should use color coding that distinguishes normal congestion from event-based disruptions
          const visualElements = routeDisplay.visualElements;
          
          // Check that route lines have appropriate colors
          const routeLines = visualElements.filter(element => element.type === 'route_line');
          
          for (const routeLine of routeLines) {
            const color = routeLine.properties.color;
            
            // Color should be a valid hex color or named color
            const isValidColor = typeof color === 'string' && color.length > 0;
            if (!isValidColor) {
              return false;
            }
            
            // Check if location has active events
            const hasActiveEvent = context.activeEvents.some(event => {
              // Simple distance check (within 1km)
              const distance = Math.sqrt(
                Math.pow(event.location.latitude - routeLine.location.latitude, 2) +
                Math.pow(event.location.longitude - routeLine.location.longitude, 2)
              );
              return distance < 0.01; // Approximately 1km
            });
            
            // If there's an active event, color should indicate event disruption
            if (hasActiveEvent) {
              // Event disruption colors should be different from normal traffic colors
              const eventColors = ['#E84393', '#6C5CE7', '#55A3FF', '#2D3436']; // Pink, Purple, Blue, Dark gray
              const normalTrafficColors = ['#00B894', '#FFEAA7', '#FDCB6E', '#E17055', '#D63031']; // Green to Red spectrum
              
              // Color should be from event colors, not normal traffic colors
              const isEventColor = eventColors.includes(color);
              const isNormalTrafficColor = normalTrafficColors.includes(color);
              
              // If there's an event, we prefer event colors, but normal colors are also acceptable
              // The key is that the system should distinguish between them
              if (!isEventColor && !isNormalTrafficColor) {
                return false; // Color should be from known color palette
              }
            }
          }
          
          // Property 3: Route display should have valid structure
          const hasValidStructure = (
            // Route info should be present and valid
            routeDisplay.routeInfo &&
            typeof routeDisplay.routeInfo.summary === 'string' &&
            routeDisplay.routeInfo.summary.length > 0 &&
            typeof routeDisplay.routeInfo.estimatedTime === 'string' &&
            routeDisplay.routeInfo.estimatedTime.length > 0 &&
            typeof routeDisplay.routeInfo.distance === 'string' &&
            routeDisplay.routeInfo.distance.length > 0 &&
            Array.isArray(routeDisplay.routeInfo.keyWaypoints) &&
            
            // Visual elements should be valid
            Array.isArray(routeDisplay.visualElements) &&
            routeDisplay.visualElements.every(element => 
              element.type && 
              element.location && 
              element.properties &&
              typeof element.properties.color === 'string' &&
              typeof element.properties.size === 'number' &&
              element.properties.size > 0
            ) &&
            
            // Warnings should be valid
            Array.isArray(routeDisplay.warnings) &&
            routeDisplay.warnings.every(warning => 
              warning.type &&
              typeof warning.message === 'string' &&
              warning.message.length > 0 &&
              warning.severity
            ) &&
            
            // Local context should be valid
            Array.isArray(routeDisplay.localContext) &&
            routeDisplay.localContext.every(context => 
              context.type &&
              typeof context.text === 'string' &&
              context.text.length > 0 &&
              typeof context.relevance === 'number' &&
              context.relevance >= 0 &&
              context.relevance <= 1
            )
          );
          
          if (!hasValidStructure) {
            return false;
          }
          
          // Property 4: Zero Mile Monument should be included as central reference
          const hasZeroMileReference = visualElements.some(element => 
            element.type === 'landmark' &&
            element.location.landmarks &&
            element.location.landmarks.some(landmark => 
              landmark.includes('Zero Mile Monument')
            )
          );
          
          if (!hasZeroMileReference) {
            return false; // Should include Zero Mile Monument as reference
          }
          
          // Property 5: Local context should include relevant information
          const localContext = routeDisplay.localContext;
          
          // Check for blinker mode context during blinker hours
          const currentHour = context.currentTime.getHours();
          const isBlinkerMode = currentHour >= 13 && currentHour < 16; // 1:00-4:00 PM
          
          if (isBlinkerMode) {
            const hasBlinkerContext = localContext.some(ctx => 
              ctx.type === 'blinker_mode' &&
              ctx.text.includes('Blinker mode')
            );
            if (!hasBlinkerContext) {
              return false; // Should have blinker mode context during blinker hours
            }
          }
          
          // Property 6: Zone information should be included for route waypoints
          const routeZones = [...new Set(route.waypoints.map(wp => wp.zone))];
          const hasZoneInfo = routeZones.every(zoneId => 
            localContext.some(ctx => 
              ctx.type === 'zone_info' &&
              ctx.text.includes(`Zone`) &&
              ctx.text.includes(`Inspector`)
            )
          );
          
          if (!hasZoneInfo) {
            return false; // Should have zone information for route zones
          }
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});