/**
 * Serialization and deserialization utilities for data persistence
 */

import { Location, TrafficZone, Route, TrafficPattern, Event, UserPreferences } from '../models';
import { validateLocation, validateTrafficZone, validateRoute, validateTrafficPattern, validateEvent, validateUserPreferences } from './validationUtils';

/**
 * Serialization result interface
 */
export interface SerializationResult<T> {
  success: boolean;
  data?: string;
  error?: string;
}

/**
 * Deserialization result interface
 */
export interface DeserializationResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Serialize a location object to JSON string
 */
export function serializeLocation(location: Location): SerializationResult<Location> {
  try {
    const validation = validateLocation(location);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid location: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: JSON.stringify(location)
    };
  } catch (error) {
    return {
      success: false,
      error: `Serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize a location object from JSON string
 */
export function deserializeLocation(jsonString: string): DeserializationResult<Location> {
  try {
    const location = JSON.parse(jsonString) as Location;
    const validation = validateLocation(location);
    
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid location data: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: location
    };
  } catch (error) {
    return {
      success: false,
      error: `Deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Serialize a traffic zone object to JSON string
 */
export function serializeTrafficZone(zone: TrafficZone): SerializationResult<TrafficZone> {
  try {
    const validation = validateTrafficZone(zone);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid traffic zone: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: JSON.stringify(zone)
    };
  } catch (error) {
    return {
      success: false,
      error: `Serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize a traffic zone object from JSON string
 */
export function deserializeTrafficZone(jsonString: string): DeserializationResult<TrafficZone> {
  try {
    const zone = JSON.parse(jsonString) as TrafficZone;
    const validation = validateTrafficZone(zone);
    
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid traffic zone data: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: zone
    };
  } catch (error) {
    return {
      success: false,
      error: `Deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Serialize a route object to JSON string
 */
export function serializeRoute(route: Route): SerializationResult<Route> {
  try {
    const validation = validateRoute(route);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid route: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: JSON.stringify(route)
    };
  } catch (error) {
    return {
      success: false,
      error: `Serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize a route object from JSON string
 */
export function deserializeRoute(jsonString: string): DeserializationResult<Route> {
  try {
    const route = JSON.parse(jsonString) as Route;
    const validation = validateRoute(route);
    
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid route data: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: route
    };
  } catch (error) {
    return {
      success: false,
      error: `Deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Serialize a traffic pattern object to JSON string
 */
export function serializeTrafficPattern(pattern: TrafficPattern): SerializationResult<TrafficPattern> {
  try {
    const validation = validateTrafficPattern(pattern);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid traffic pattern: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: JSON.stringify(pattern)
    };
  } catch (error) {
    return {
      success: false,
      error: `Serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize a traffic pattern object from JSON string
 */
export function deserializeTrafficPattern(jsonString: string): DeserializationResult<TrafficPattern> {
  try {
    const pattern = JSON.parse(jsonString) as TrafficPattern;
    const validation = validateTrafficPattern(pattern);
    
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid traffic pattern data: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: pattern
    };
  } catch (error) {
    return {
      success: false,
      error: `Deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Serialize an event object to JSON string with Date handling
 */
export function serializeEvent(event: Event): SerializationResult<Event> {
  try {
    const validation = validateEvent(event);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid event: ${validation.errors.join(', ')}`
      };
    }
    
    // Convert dates to ISO strings for JSON serialization
    const serializedEvent = {
      ...event,
      startTime: event.startTime.toISOString(),
      endTime: event.endTime.toISOString()
    };
    
    return {
      success: true,
      data: JSON.stringify(serializedEvent)
    };
  } catch (error) {
    return {
      success: false,
      error: `Serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize an event object from JSON string with Date handling
 */
export function deserializeEvent(jsonString: string): DeserializationResult<Event> {
  try {
    const parsed = JSON.parse(jsonString);
    
    // Convert ISO strings back to Date objects
    const event: Event = {
      ...parsed,
      startTime: new Date(parsed.startTime),
      endTime: new Date(parsed.endTime)
    };
    
    const validation = validateEvent(event);
    
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid event data: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: event
    };
  } catch (error) {
    return {
      success: false,
      error: `Deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Serialize user preferences object to JSON string
 */
export function serializeUserPreferences(preferences: UserPreferences): SerializationResult<UserPreferences> {
  try {
    const validation = validateUserPreferences(preferences);
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid user preferences: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: JSON.stringify(preferences)
    };
  } catch (error) {
    return {
      success: false,
      error: `Serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize user preferences object from JSON string
 */
export function deserializeUserPreferences(jsonString: string): DeserializationResult<UserPreferences> {
  try {
    const preferences = JSON.parse(jsonString) as UserPreferences;
    const validation = validateUserPreferences(preferences);
    
    if (!validation.isValid) {
      return {
        success: false,
        error: `Invalid user preferences data: ${validation.errors.join(', ')}`
      };
    }
    
    return {
      success: true,
      data: preferences
    };
  } catch (error) {
    return {
      success: false,
      error: `Deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Serialize an array of objects to JSON string
 */
export function serializeArray<T>(
  items: T[],
  serializer: (item: T) => SerializationResult<T>
): SerializationResult<T[]> {
  try {
    const serializedItems: string[] = [];
    
    for (const item of items) {
      const result = serializer(item);
      if (!result.success || !result.data) {
        return {
          success: false,
          error: result.error || 'Serialization failed'
        };
      }
      serializedItems.push(result.data);
    }
    
    return {
      success: true,
      data: JSON.stringify(serializedItems)
    };
  } catch (error) {
    return {
      success: false,
      error: `Array serialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Deserialize an array of objects from JSON string
 */
export function deserializeArray<T>(
  jsonString: string,
  deserializer: (jsonString: string) => DeserializationResult<T>
): DeserializationResult<T[]> {
  try {
    const serializedItems = JSON.parse(jsonString) as string[];
    const items: T[] = [];
    
    for (const serializedItem of serializedItems) {
      const result = deserializer(serializedItem);
      if (!result.success || !result.data) {
        return {
          success: false,
          error: result.error || 'Deserialization failed'
        };
      }
      items.push(result.data);
    }
    
    return {
      success: true,
      data: items
    };
  } catch (error) {
    return {
      success: false,
      error: `Array deserialization error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}