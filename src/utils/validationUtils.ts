/**
 * Validation utility functions for Nagpur Traffic Estimator
 */

import { Location, TrafficZone, Route, TimeRange } from '../models';
import { NAGPUR_CONSTANTS } from './constants';
import { isWithinNagpurBounds } from './geoUtils';

/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validate a location object
 */
export function validateLocation(location: Location): ValidationResult {
  const errors: string[] = [];
  
  // Check required fields
  if (typeof location.latitude !== 'number') {
    errors.push('Latitude must be a number');
  } else if (location.latitude < -90 || location.latitude > 90) {
    errors.push('Latitude must be between -90 and 90');
  }
  
  if (typeof location.longitude !== 'number') {
    errors.push('Longitude must be a number');
  } else if (location.longitude < -180 || location.longitude > 180) {
    errors.push('Longitude must be between -180 and 180');
  }
  
  if (!location.address || location.address.trim().length === 0) {
    errors.push('Address is required');
  }
  
  if (!location.ward || location.ward.trim().length === 0) {
    errors.push('Ward is required');
  }
  
  if (!location.zone || location.zone.trim().length === 0) {
    errors.push('Zone is required');
  }
  
  // Check if location is within Nagpur bounds
  if (errors.length === 0 && !isWithinNagpurBounds(location)) {
    errors.push('Location must be within Nagpur city bounds');
  }
  
  // Validate zone number (1-11)
  const zoneNum = parseInt(location.zone);
  if (isNaN(zoneNum) || zoneNum < 1 || zoneNum > NAGPUR_CONSTANTS.TOTAL_ZONES) {
    errors.push(`Zone must be between 1 and ${NAGPUR_CONSTANTS.TOTAL_ZONES}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate a traffic zone object
 */
export function validateTrafficZone(zone: TrafficZone): ValidationResult {
  const errors: string[] = [];
  
  if (!zone.id || zone.id.trim().length === 0) {
    errors.push('Zone ID is required');
  }
  
  if (!zone.name || zone.name.trim().length === 0) {
    errors.push('Zone name is required');
  }
  
  if (!zone.inspector || zone.inspector.trim().length === 0) {
    errors.push('Zone inspector is required');
  }
  
  if (!Array.isArray(zone.wards) || zone.wards.length === 0) {
    errors.push('Zone must have at least one ward');
  }
  
  if (!zone.boundaries || !Array.isArray(zone.boundaries.coordinates)) {
    errors.push('Zone boundaries are required');
  }
  
  if (!zone.characteristics) {
    errors.push('Zone characteristics are required');
  } else {
    const char = zone.characteristics;
    
    if (typeof char.baseCongestionLevel !== 'number' || 
        char.baseCongestionLevel < 0 || char.baseCongestionLevel > 1) {
      errors.push('Base congestion level must be between 0 and 1');
    }
    
    if (typeof char.peakHourMultiplier !== 'number' || char.peakHourMultiplier < 1) {
      errors.push('Peak hour multiplier must be >= 1');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate a route object
 */
export function validateRoute(route: Route): ValidationResult {
  const errors: string[] = [];
  
  if (!route.id || route.id.trim().length === 0) {
    errors.push('Route ID is required');
  }
  
  if (!Array.isArray(route.waypoints) || route.waypoints.length < 2) {
    errors.push('Route must have at least 2 waypoints');
  } else {
    // Validate each waypoint
    route.waypoints.forEach((waypoint, index) => {
      const validation = validateLocation(waypoint);
      if (!validation.isValid) {
        errors.push(`Waypoint ${index + 1}: ${validation.errors.join(', ')}`);
      }
    });
  }
  
  if (typeof route.distance !== 'number' || route.distance <= 0) {
    errors.push('Distance must be a positive number');
  }
  
  if (typeof route.estimatedDuration !== 'number' || route.estimatedDuration <= 0) {
    errors.push('Estimated duration must be a positive number');
  }
  
  if (!Object.values(['low', 'medium', 'high', 'critical']).includes(route.riskLevel)) {
    errors.push('Risk level must be low, medium, high, or critical');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate a time range object
 */
export function validateTimeRange(timeRange: TimeRange): ValidationResult {
  const errors: string[] = [];
  
  if (!isValidTimeString(timeRange.startTime)) {
    errors.push('Start time must be in HH:MM format');
  }
  
  if (!isValidTimeString(timeRange.endTime)) {
    errors.push('End time must be in HH:MM format');
  }
  
  if (!Array.isArray(timeRange.daysOfWeek)) {
    errors.push('Days of week must be an array');
  } else {
    const invalidDays = timeRange.daysOfWeek.filter(day => 
      typeof day !== 'number' || day < 0 || day > 6
    );
    if (invalidDays.length > 0) {
      errors.push('Days of week must be numbers between 0 (Sunday) and 6 (Saturday)');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Check if a string is a valid time in HH:MM format
 */
export function isValidTimeString(time: string): boolean {
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
}

/**
 * Validate coordinates are within valid ranges
 */
export function validateCoordinates(latitude: number, longitude: number): ValidationResult {
  const errors: string[] = [];
  
  if (typeof latitude !== 'number' || latitude < -90 || latitude > 90) {
    errors.push('Latitude must be a number between -90 and 90');
  }
  
  if (typeof longitude !== 'number' || longitude < -180 || longitude > 180) {
    errors.push('Longitude must be a number between -180 and 180');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate ward number is within Nagpur's range
 */
export function validateWardNumber(wardId: string): ValidationResult {
  const errors: string[] = [];
  
  if (!wardId || wardId.trim().length === 0) {
    errors.push('Ward ID is required');
    return { isValid: false, errors };
  }
  
  // Ward IDs can be numbers or names, so we'll be flexible here
  // Just check it's not empty and has reasonable length
  if (wardId.trim().length > 50) {
    errors.push('Ward ID is too long');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate zone number is within Nagpur's range (1-11)
 */
export function validateZoneNumber(zoneId: string): ValidationResult {
  const errors: string[] = [];
  
  const zoneNum = parseInt(zoneId);
  if (isNaN(zoneNum) || zoneNum < 1 || zoneNum > NAGPUR_CONSTANTS.TOTAL_ZONES) {
    errors.push(`Zone must be between 1 and ${NAGPUR_CONSTANTS.TOTAL_ZONES}`);
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate that a ward belongs to the specified zone
 */
export function validateWardZoneMapping(wardId: string, zoneId: string, zoneWardMappings?: Map<string, string[]>): ValidationResult {
  const errors: string[] = [];
  
  if (!wardId || !zoneId) {
    errors.push('Both ward ID and zone ID are required');
    return { isValid: false, errors };
  }
  
  // If mappings are provided, validate the relationship
  if (zoneWardMappings && zoneWardMappings.has(zoneId)) {
    const wardsInZone = zoneWardMappings.get(zoneId) || [];
    if (!wardsInZone.includes(wardId)) {
      errors.push(`Ward ${wardId} does not belong to zone ${zoneId}`);
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate GeoPolygon structure
 */
export function validateGeoPolygon(polygon: any): ValidationResult {
  const errors: string[] = [];
  
  if (!polygon || typeof polygon !== 'object') {
    errors.push('Polygon must be an object');
    return { isValid: false, errors };
  }
  
  if (!Array.isArray(polygon.coordinates)) {
    errors.push('Polygon coordinates must be an array');
    return { isValid: false, errors };
  }
  
  if (polygon.coordinates.length < 3) {
    errors.push('Polygon must have at least 3 coordinate pairs');
  }
  
  // Validate each coordinate pair
  polygon.coordinates.forEach((coord: any, index: number) => {
    if (!Array.isArray(coord) || coord.length !== 2) {
      errors.push(`Coordinate ${index + 1} must be an array of [longitude, latitude]`);
    } else {
      const [lon, lat] = coord;
      if (typeof lon !== 'number' || typeof lat !== 'number') {
        errors.push(`Coordinate ${index + 1} must contain numeric values`);
      } else {
        const coordValidation = validateCoordinates(lat, lon);
        if (!coordValidation.isValid) {
          errors.push(`Coordinate ${index + 1}: ${coordValidation.errors.join(', ')}`);
        }
      }
    }
  });
  
  // Check if polygon is closed (first and last coordinates should be the same)
  if (polygon.coordinates.length > 0) {
    const first = polygon.coordinates[0];
    const last = polygon.coordinates[polygon.coordinates.length - 1];
    if (Array.isArray(first) && Array.isArray(last)) {
      if (first[0] !== last[0] || first[1] !== last[1]) {
        errors.push('Polygon should be closed (first and last coordinates should be the same)');
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}
/**
 * Validate a traffic pattern object
 */
export function validateTrafficPattern(pattern: any): ValidationResult {
  const errors: string[] = [];
  
  if (!pattern || typeof pattern !== 'object') {
    errors.push('Traffic pattern must be an object');
    return { isValid: false, errors };
  }
  
  if (!pattern.zoneId || typeof pattern.zoneId !== 'string') {
    errors.push('Zone ID is required and must be a string');
  }
  
  if (!pattern.timeSlot || typeof pattern.timeSlot !== 'object') {
    errors.push('Time slot is required');
  } else {
    const timeSlot = pattern.timeSlot;
    
    if (typeof timeSlot.hour !== 'number' || timeSlot.hour < 0 || timeSlot.hour > 23) {
      errors.push('Hour must be a number between 0 and 23');
    }
    
    if (typeof timeSlot.dayOfWeek !== 'number' || timeSlot.dayOfWeek < 0 || timeSlot.dayOfWeek > 6) {
      errors.push('Day of week must be a number between 0 (Sunday) and 6 (Saturday)');
    }
    
    if (timeSlot.weekOfYear !== undefined && 
        (typeof timeSlot.weekOfYear !== 'number' || timeSlot.weekOfYear < 1 || timeSlot.weekOfYear > 53)) {
      errors.push('Week of year must be a number between 1 and 53');
    }
  }
  
  if (typeof pattern.averageSpeed !== 'number' || pattern.averageSpeed < 0) {
    errors.push('Average speed must be a non-negative number');
  }
  
  if (!['free_flow', 'light', 'moderate', 'heavy', 'severe'].includes(pattern.congestionLevel)) {
    errors.push('Congestion level must be one of: free_flow, light, moderate, heavy, severe');
  }
  
  if (typeof pattern.reliability !== 'number' || pattern.reliability < 0 || pattern.reliability > 1) {
    errors.push('Reliability must be a number between 0 and 1');
  }
  
  if (typeof pattern.seasonalVariation !== 'number') {
    errors.push('Seasonal variation must be a number');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate an event object
 */
export function validateEvent(event: any): ValidationResult {
  const errors: string[] = [];
  
  if (!event || typeof event !== 'object') {
    errors.push('Event must be an object');
    return { isValid: false, errors };
  }
  
  if (!event.id || typeof event.id !== 'string') {
    errors.push('Event ID is required and must be a string');
  }
  
  if (!['school', 'festival', 'construction', 'enforcement', 'shobhayatra', 'market', 'weather'].includes(event.type)) {
    errors.push('Event type must be one of: school, festival, construction, enforcement, shobhayatra, market, weather');
  }
  
  if (!event.location) {
    errors.push('Event location is required');
  } else {
    const locationValidation = validateLocation(event.location);
    if (!locationValidation.isValid) {
      errors.push(`Event location: ${locationValidation.errors.join(', ')}`);
    }
  }
  
  if (!(event.startTime instanceof Date)) {
    errors.push('Start time must be a Date object');
  }
  
  if (!(event.endTime instanceof Date)) {
    errors.push('End time must be a Date object');
  }
  
  if (event.startTime instanceof Date && event.endTime instanceof Date) {
    if (event.startTime >= event.endTime) {
      errors.push('Start time must be before end time');
    }
  }
  
  if (typeof event.impactRadius !== 'number' || event.impactRadius < 0) {
    errors.push('Impact radius must be a non-negative number');
  }
  
  if (!event.trafficImpact || typeof event.trafficImpact !== 'object') {
    errors.push('Traffic impact is required');
  } else {
    const impact = event.trafficImpact;
    
    if (typeof impact.severity !== 'number' || impact.severity < 0 || impact.severity > 1) {
      errors.push('Traffic impact severity must be a number between 0 and 1');
    }
    
    if (typeof impact.expectedDelay !== 'number' || impact.expectedDelay < 0) {
      errors.push('Expected delay must be a non-negative number');
    }
    
    if (!Array.isArray(impact.affectedRoutes)) {
      errors.push('Affected routes must be an array');
    }
    
    if (!Array.isArray(impact.alternatives)) {
      errors.push('Alternatives must be an array');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate user preferences object
 */
export function validateUserPreferences(preferences: any): ValidationResult {
  const errors: string[] = [];
  
  if (!preferences || typeof preferences !== 'object') {
    errors.push('User preferences must be an object');
    return { isValid: false, errors };
  }
  
  if (typeof preferences.avoidSchoolZones !== 'boolean') {
    errors.push('avoidSchoolZones must be a boolean');
  }
  
  if (typeof preferences.preferMainRoads !== 'boolean') {
    errors.push('preferMainRoads must be a boolean');
  }
  
  if (typeof preferences.acceptLongerSaferRoutes !== 'boolean') {
    errors.push('acceptLongerSaferRoutes must be a boolean');
  }
  
  if (!preferences.notificationSettings || typeof preferences.notificationSettings !== 'object') {
    errors.push('Notification settings are required');
  } else {
    const settings = preferences.notificationSettings;
    
    if (typeof settings.enableTrafficAlerts !== 'boolean') {
      errors.push('enableTrafficAlerts must be a boolean');
    }
    
    if (typeof settings.enableSafetyWarnings !== 'boolean') {
      errors.push('enableSafetyWarnings must be a boolean');
    }
    
    if (typeof settings.enableEnforcementNotifications !== 'boolean') {
      errors.push('enableEnforcementNotifications must be a boolean');
    }
    
    if (typeof settings.whatsappIntegration !== 'boolean') {
      errors.push('whatsappIntegration must be a boolean');
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}