/**
 * Constants for Nagpur Traffic Estimator
 */

// Nagpur-specific constants
export const NAGPUR_CONSTANTS = {
  // Geographic bounds
  CITY_BOUNDS: {
    NORTH: 21.2497,
    SOUTH: 21.0498,
    EAST: 79.1943,
    WEST: 78.9629,
  },
  
  // Administrative divisions
  TOTAL_ZONES: 11,
  TOTAL_WARDS: 145,
  
  // Central reference point (Zero Mile Monument)
  ZERO_MILE: {
    latitude: 21.1458,
    longitude: 79.0882,
  },
  
  // Traffic timing constants
  BLINKER_MODE: {
    START_HOUR: 13, // 1:00 PM
    END_HOUR: 16,   // 4:00 PM
  },
  
  SCHOOL_HOURS: {
    MORNING: { START: '06:45', END: '08:00' },
    AFTERNOON: { START: '13:30', END: '14:45' },
  },
  
  PEAK_HOURS: {
    MORNING: { START: '08:00', END: '10:00' },
    EVENING: { START: '18:00', END: '20:00' },
  },
  
  RIGHT_TURN_RESTRICTION: {
    START: '17:30', // 5:30 PM
    END: '20:30',   // 8:30 PM
  },
  
  // WhatsApp integration
  TRAFFIC_POLICE_WHATSAPP: '8976897698',
  
  // Speed limits
  HIGH_SPEED_THRESHOLD: 60, // km/h
  
  // Known problem intersections
  PROBLEM_INTERSECTIONS: [
    'Ajni Square',
    'Medical Square',
    'Variety Square',
    'Dharampeth Square',
  ],
  
  // Market areas
  MAJOR_MARKETS: [
    'Cotton Market',
    'Vegetable Market',
    'Sitabuldi Market',
    'Dharampeth Market',
  ],
  
  // Construction projects (8 flyover/underpass projects)
  CONSTRUCTION_PROJECTS: [
    'Ajni Square Flyover',
    'Medical Square Underpass',
    'Variety Square Flyover',
    'Dharampeth Underpass',
    'Sitabuldi Flyover',
    'Kasturchand Park Underpass',
    'Manewada Square Flyover',
    'Trimurti Nagar Underpass',
  ],
} as const;

// Time-related constants
export const TIME_CONSTANTS = {
  MINUTES_PER_HOUR: 60,
  HOURS_PER_DAY: 24,
  DAYS_PER_WEEK: 7,
  MILLISECONDS_PER_MINUTE: 60000,
} as const;

// Traffic estimation constants
export const TRAFFIC_CONSTANTS = {
  DEFAULT_CONFIDENCE_LEVEL: 0.8,
  MIN_CONFIDENCE_LEVEL: 0.3,
  MAX_CONFIDENCE_LEVEL: 1.0,
  
  // Congestion multipliers
  PEAK_HOUR_MULTIPLIER: 1.5,
  SCHOOL_ZONE_MULTIPLIER: 1.3,
  MARKET_HOUR_MULTIPLIER: 1.4,
  CONSTRUCTION_MULTIPLIER: 1.6,
  WEATHER_MULTIPLIER: 1.2,
  
  // Default speeds (km/h)
  DEFAULT_CITY_SPEED: 25,
  DEFAULT_HIGHWAY_SPEED: 60,
  DEFAULT_RESIDENTIAL_SPEED: 20,
} as const;