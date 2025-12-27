import { 
  Location, 
  TravelEstimate, 
  TimeRange, 
  CongestionLevel, 
  TrafficPattern,
  RiskFactor,
  RiskFactorType,
  Route
} from '../models';
import { 
  isBlinkerModeActive, 
  isPeakHours, 
  isSchoolHours,
  formatTimeHHMM,
  getDayOfWeek 
} from '../utils/dateUtils';
import { 
  NAGPUR_CONSTANTS, 
  TRAFFIC_CONSTANTS 
} from '../utils/constants';
import { calculateDistance } from '../utils/geoUtils';
import { SchoolZoneTrafficService } from './SchoolZoneTrafficService';
import { WeatherSeasonalImpactService, WeatherCondition } from './WeatherSeasonalImpactService';

/**
 * Traffic prediction engine interface
 */
export interface TrafficPredictionEngine {
  /**
   * Estimate travel time between two locations
   */
  estimateTravel(
    origin: Location,
    destination: Location,
    departureTime: Date
  ): Promise<TravelEstimate>;

  /**
   * Get current traffic conditions for a zone
   */
  getZoneConditions(zoneId: string, timeWindow: TimeRange): Promise<ZoneTrafficStatus>;

  /**
   * Predict congestion at a specific intersection
   */
  predictCongestion(
    intersection: string,
    timeRange: TimeRange
  ): Promise<CongestionLevel>;
}

/**
 * Zone traffic status
 */
export interface ZoneTrafficStatus {
  /** Zone identifier */
  zoneId: string;
  /** Current congestion level */
  congestionLevel: CongestionLevel;
  /** Average speed in km/h */
  averageSpeed: number;
  /** Active incidents count */
  activeIncidents: number;
  /** Reliability score */
  reliability: number;
}

/**
 * Concrete implementation of Traffic Prediction Engine with Nagpur-specific algorithms
 */
export class NagpurTrafficPredictionEngine implements TrafficPredictionEngine {
  private trafficPatterns: Map<string, TrafficPattern[]> = new Map();
  private zoneMultipliers: Map<string, number> = new Map();
  private schoolZoneService: SchoolZoneTrafficService;
  private weatherService: WeatherSeasonalImpactService;

  constructor() {
    this.initializeZoneMultipliers();
    this.schoolZoneService = new SchoolZoneTrafficService();
    this.weatherService = new WeatherSeasonalImpactService();
  }

  /**
   * Initialize zone-specific congestion multipliers based on local knowledge
   */
  private initializeZoneMultipliers(): void {
    // Zone-specific multipliers based on Nagpur's traffic characteristics
    this.zoneMultipliers.set('1', 1.4); // Sitabuldi - Central business district
    this.zoneMultipliers.set('2', 1.3); // Dhantoli - Commercial area
    this.zoneMultipliers.set('3', 1.2); // Dharampeth - Market area with peth structure
    this.zoneMultipliers.set('4', 1.1); // Hanuman Nagar - Residential with schools
    this.zoneMultipliers.set('5', 1.0); // Mangalwari - Mixed residential
    this.zoneMultipliers.set('6', 1.2); // Lakadganj - Market and commercial
    this.zoneMultipliers.set('7', 1.1); // Ashi Nagar - Residential
    this.zoneMultipliers.set('8', 1.3); // Gandhibagh - Commercial and railway proximity
    this.zoneMultipliers.set('9', 1.0); // Nehru Nagar - Outer residential
    this.zoneMultipliers.set('10', 1.1); // Laxmi Nagar - Mixed development
    this.zoneMultipliers.set('11', 1.0); // Outer zones - Less congested
  }

  /**
   * Estimate travel time between two locations with zone-specific pattern recognition
   */
  async estimateTravel(
    origin: Location,
    destination: Location,
    departureTime: Date
  ): Promise<TravelEstimate> {
    // Calculate base distance and time
    const distance = calculateDistance(origin, destination);
    
    // Handle zero distance case (same location)
    if (distance === 0 || !isFinite(distance)) {
      return {
        estimatedDuration: 1, // Minimum 1 minute for same location
        confidenceLevel: 1.0,
        alternateRoutes: [],
        riskFactors: []
      };
    }

    const baseSpeed = this.getBaseSpeed(origin, destination);
    let baseDuration = (distance / baseSpeed) * 60; // Convert to minutes

    // Ensure minimum duration
    baseDuration = Math.max(baseDuration, 1);

    // Apply zone-specific multipliers
    const zoneMultiplier = this.calculateZoneMultiplier(origin, destination);
    baseDuration *= zoneMultiplier;

    // Apply time-based multipliers
    const timeMultiplier = this.calculateTimeMultiplier(departureTime);
    baseDuration *= timeMultiplier;

    // Calculate blinker mode advantage
    const blinkerAdvantage = this.calculateBlinkerModeAdvantage(departureTime);
    baseDuration *= blinkerAdvantage;

    // Apply peak hour multipliers
    const peakMultiplier = this.calculatePeakHourMultiplier(departureTime, origin.zone, destination.zone);
    baseDuration *= peakMultiplier;

    // Apply school zone impact
    const schoolImpact = this.schoolZoneService.assessSchoolTrafficImpact(origin, destination, departureTime);
    baseDuration += schoolImpact.estimatedDelay;

    // Apply weather and seasonal impact
    const weatherImpact = this.weatherService.assessWeatherImpact(origin, destination, WeatherCondition.CLEAR, departureTime);
    baseDuration *= weatherImpact.trafficMultiplier;

    // Generate risk factors
    const riskFactors = this.generateRiskFactors(origin, destination, departureTime);
    riskFactors.push(...schoolImpact.riskFactors);
    riskFactors.push(...weatherImpact.riskFactors);

    // Calculate confidence level
    const confidenceLevel = this.calculateConfidenceLevel(origin, destination, departureTime);

    return {
      estimatedDuration: Math.round(Math.max(baseDuration, 1)), // Ensure minimum 1 minute
      confidenceLevel,
      alternateRoutes: [], // Will be populated by RouteOptimizationService
      riskFactors
    };
  }

  /**
   * Get current traffic conditions for a zone
   */
  async getZoneConditions(zoneId: string, timeWindow: TimeRange): Promise<ZoneTrafficStatus> {
    const patterns = this.trafficPatterns.get(zoneId) || [];
    const currentTime = new Date();
    
    // Find relevant patterns for the time window
    const relevantPatterns = patterns.filter(pattern => 
      this.isPatternRelevant(pattern, timeWindow, currentTime)
    );

    let congestionLevel = CongestionLevel.LIGHT;
    let averageSpeed = TRAFFIC_CONSTANTS.DEFAULT_CITY_SPEED;
    let reliability = TRAFFIC_CONSTANTS.DEFAULT_CONFIDENCE_LEVEL;

    if (relevantPatterns.length > 0) {
      // Calculate weighted averages
      const totalWeight = relevantPatterns.length;
      averageSpeed = relevantPatterns.reduce((sum, p) => sum + p.averageSpeed, 0) / totalWeight;
      reliability = relevantPatterns.reduce((sum, p) => sum + p.reliability, 0) / totalWeight;
      
      // Determine congestion level based on average speed
      congestionLevel = this.speedToCongestionLevel(averageSpeed);
    }

    return {
      zoneId,
      congestionLevel,
      averageSpeed,
      activeIncidents: 0, // Would be populated from real-time data
      reliability
    };
  }

  /**
   * Predict congestion at a specific intersection
   */
  async predictCongestion(
    intersection: string,
    timeRange: TimeRange
  ): Promise<CongestionLevel> {
    // Check if it's a known problem intersection
    if ((NAGPUR_CONSTANTS.PROBLEM_INTERSECTIONS as readonly string[]).includes(intersection)) {
      return CongestionLevel.HEAVY;
    }

    // Default prediction based on time
    const currentTime = new Date();
    if (isPeakHours(currentTime)) {
      return CongestionLevel.MODERATE;
    } else if (isBlinkerModeActive(currentTime)) {
      return CongestionLevel.LIGHT;
    }

    return CongestionLevel.LIGHT;
  }

  /**
   * Calculate zone-specific multiplier for route
   */
  private calculateZoneMultiplier(origin: Location, destination: Location): number {
    const originMultiplier = this.zoneMultipliers.get(origin.zone) || 1.0;
    const destinationMultiplier = this.zoneMultipliers.get(destination.zone) || 1.0;
    
    // Use the higher multiplier as routes through congested zones affect entire journey
    return Math.max(originMultiplier, destinationMultiplier);
  }

  /**
   * Calculate time-based multiplier
   */
  private calculateTimeMultiplier(departureTime: Date): number {
    let multiplier = 1.0;

    // School hours impact
    if (isSchoolHours(departureTime)) {
      multiplier *= TRAFFIC_CONSTANTS.SCHOOL_ZONE_MULTIPLIER;
    }

    return multiplier;
  }

  /**
   * Calculate blinker mode advantage (1:00-4:00 PM)
   */
  private calculateBlinkerModeAdvantage(departureTime: Date): number {
    if (isBlinkerModeActive(departureTime)) {
      // 15% speed advantage during blinker mode
      return 0.85;
    }
    return 1.0;
  }

  /**
   * Calculate peak hour multiplier with zone-specific considerations
   */
  private calculatePeakHourMultiplier(departureTime: Date, originZone: string, destinationZone: string): number {
    if (!isPeakHours(departureTime)) {
      return 1.0;
    }

    // Base peak hour multiplier
    let multiplier = TRAFFIC_CONSTANTS.PEAK_HOUR_MULTIPLIER;

    // Additional multiplier for high-congestion zones during peak hours
    const highCongestionZones = ['1', '2', '3', '8']; // Sitabuldi, Dhantoli, Dharampeth, Gandhibagh
    
    if (highCongestionZones.includes(originZone) || highCongestionZones.includes(destinationZone)) {
      multiplier *= 1.2; // Additional 20% penalty for high-congestion zones
    }

    return multiplier;
  }

  /**
   * Generate risk factors for the route
   */
  private generateRiskFactors(origin: Location, destination: Location, departureTime: Date): RiskFactor[] {
    const riskFactors: RiskFactor[] = [];

    // School traffic risk
    if (isSchoolHours(departureTime)) {
      riskFactors.push({
        type: RiskFactorType.SCHOOL_TRAFFIC,
        severity: 0.6,
        description: 'School hours may cause delays in residential areas',
        timeWindow: {
          startTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
          endTime: NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END,
          daysOfWeek: [1, 2, 3, 4, 5] // Weekdays
        }
      });
    }

    // Peak hour risk
    if (isPeakHours(departureTime)) {
      riskFactors.push({
        type: RiskFactorType.EVENT,
        severity: 0.7,
        description: 'Peak hour congestion expected',
        timeWindow: {
          startTime: NAGPUR_CONSTANTS.PEAK_HOURS.MORNING.START,
          endTime: NAGPUR_CONSTANTS.PEAK_HOURS.EVENING.END,
          daysOfWeek: [1, 2, 3, 4, 5] // Weekdays
        }
      });
    }

    // Market congestion risk for specific zones
    const marketZones = ['3', '6']; // Dharampeth, Lakadganj
    if (marketZones.includes(origin.zone) || marketZones.includes(destination.zone)) {
      riskFactors.push({
        type: RiskFactorType.MARKET_CONGESTION,
        severity: 0.5,
        description: 'Market area congestion possible',
      });
    }

    return riskFactors;
  }

  /**
   * Calculate confidence level based on data availability and route characteristics
   */
  private calculateConfidenceLevel(origin: Location, destination: Location, departureTime: Date): number {
    let confidence = TRAFFIC_CONSTANTS.DEFAULT_CONFIDENCE_LEVEL;

    // Reduce confidence for routes through multiple zones
    if (origin.zone !== destination.zone) {
      confidence *= 0.9;
    }

    // Reduce confidence during peak hours due to variability
    if (isPeakHours(departureTime)) {
      confidence *= 0.85;
    }

    // Increase confidence during blinker mode (more predictable)
    if (isBlinkerModeActive(departureTime)) {
      confidence *= 1.1;
    }

    return Math.min(confidence, TRAFFIC_CONSTANTS.MAX_CONFIDENCE_LEVEL);
  }

  /**
   * Get base speed for route based on area characteristics
   */
  private getBaseSpeed(origin: Location, destination: Location): number {
    // Check if route involves high-speed areas
    const highSpeedLandmarks = ['Orange City Road', 'Amravati Road', 'Ring Road'];
    const hasHighSpeedSegment = origin.landmarks.some(landmark => 
      highSpeedLandmarks.some(hsLandmark => landmark.includes(hsLandmark))
    ) || destination.landmarks.some(landmark => 
      highSpeedLandmarks.some(hsLandmark => landmark.includes(hsLandmark))
    );

    if (hasHighSpeedSegment) {
      return TRAFFIC_CONSTANTS.DEFAULT_HIGHWAY_SPEED;
    }

    // Check for residential areas
    const residentialZones = ['4', '5', '7', '9', '10']; // Residential zones
    if (residentialZones.includes(origin.zone) && residentialZones.includes(destination.zone)) {
      return TRAFFIC_CONSTANTS.DEFAULT_RESIDENTIAL_SPEED;
    }

    return TRAFFIC_CONSTANTS.DEFAULT_CITY_SPEED;
  }

  /**
   * Check if a traffic pattern is relevant for the given time window
   */
  private isPatternRelevant(pattern: TrafficPattern, timeWindow: TimeRange, currentTime: Date): boolean {
    const currentHour = currentTime.getHours();
    const currentDay = getDayOfWeek(currentTime);

    // Check if pattern matches current time characteristics
    return pattern.timeSlot.hour === currentHour && 
           pattern.timeSlot.dayOfWeek === currentDay;
  }

  /**
   * Convert average speed to congestion level
   */
  private speedToCongestionLevel(averageSpeed: number): CongestionLevel {
    if (averageSpeed >= 40) return CongestionLevel.FREE_FLOW;
    if (averageSpeed >= 30) return CongestionLevel.LIGHT;
    if (averageSpeed >= 20) return CongestionLevel.MODERATE;
    if (averageSpeed >= 10) return CongestionLevel.HEAVY;
    return CongestionLevel.SEVERE;
  }

  /**
   * Add traffic pattern data for zone-specific analysis
   */
  addTrafficPattern(zoneId: string, pattern: TrafficPattern): void {
    if (!this.trafficPatterns.has(zoneId)) {
      this.trafficPatterns.set(zoneId, []);
    }
    this.trafficPatterns.get(zoneId)!.push(pattern);
  }

  /**
   * Get all traffic patterns for a zone
   */
  getZoneTrafficPatterns(zoneId: string): TrafficPattern[] {
    return this.trafficPatterns.get(zoneId) || [];
  }

  /**
   * Get school zone service for direct access to school zone functionality
   */
  getSchoolZoneService(): SchoolZoneTrafficService {
    return this.schoolZoneService;
  }

  /**
   * Get weather and seasonal impact service
   */
  getWeatherService(): WeatherSeasonalImpactService {
    return this.weatherService;
  }

  /**
   * Check if a route passes through school zones during school hours
   */
  async checkSchoolZoneImpact(origin: Location, destination: Location, departureTime: Date): Promise<boolean> {
    const impact = this.schoolZoneService.assessSchoolTrafficImpact(origin, destination, departureTime);
    return impact.affectedBySchoolZones;
  }

  /**
   * Estimate travel with specific weather conditions
   */
  async estimateTravelWithWeather(
    origin: Location,
    destination: Location,
    departureTime: Date,
    weatherCondition: WeatherCondition
  ): Promise<TravelEstimate> {
    // Calculate base distance and time
    const distance = calculateDistance(origin, destination);
    
    // Handle zero distance case (same location)
    if (distance === 0 || !isFinite(distance)) {
      return {
        estimatedDuration: 1, // Minimum 1 minute for same location
        confidenceLevel: 1.0,
        alternateRoutes: [],
        riskFactors: []
      };
    }

    const baseSpeed = this.getBaseSpeed(origin, destination);
    let baseDuration = (distance / baseSpeed) * 60; // Convert to minutes

    // Ensure minimum duration
    baseDuration = Math.max(baseDuration, 1);

    // Apply zone-specific multipliers
    const zoneMultiplier = this.calculateZoneMultiplier(origin, destination);
    baseDuration *= zoneMultiplier;

    // Apply time-based multipliers
    const timeMultiplier = this.calculateTimeMultiplier(departureTime);
    baseDuration *= timeMultiplier;

    // Calculate blinker mode advantage
    const blinkerAdvantage = this.calculateBlinkerModeAdvantage(departureTime);
    baseDuration *= blinkerAdvantage;

    // Apply peak hour multipliers
    const peakMultiplier = this.calculatePeakHourMultiplier(departureTime, origin.zone, destination.zone);
    baseDuration *= peakMultiplier;

    // Apply school zone impact
    const schoolImpact = this.schoolZoneService.assessSchoolTrafficImpact(origin, destination, departureTime);
    baseDuration += schoolImpact.estimatedDelay;

    // Apply weather and seasonal impact with specific weather condition
    const weatherImpact = this.weatherService.assessWeatherImpact(origin, destination, weatherCondition, departureTime);
    baseDuration *= weatherImpact.trafficMultiplier;

    // Generate risk factors
    const riskFactors = this.generateRiskFactors(origin, destination, departureTime);
    riskFactors.push(...schoolImpact.riskFactors);
    riskFactors.push(...weatherImpact.riskFactors);

    // Calculate confidence level (reduced for adverse weather)
    let confidenceLevel = this.calculateConfidenceLevel(origin, destination, departureTime);
    if (weatherCondition === WeatherCondition.HEAVY_RAIN || weatherCondition === WeatherCondition.MONSOON) {
      confidenceLevel *= 0.7; // Reduce confidence for severe weather
    }

    return {
      estimatedDuration: Math.round(Math.max(baseDuration, 1)), // Ensure minimum 1 minute
      confidenceLevel,
      alternateRoutes: [], // Will be populated by RouteOptimizationService
      riskFactors
    };
  }

  /**
   * Check if route passes through flood-prone areas during monsoon
   */
  async checkFloodRisk(origin: Location, destination: Location, weatherCondition: WeatherCondition): Promise<boolean> {
    const weatherImpact = this.weatherService.assessWeatherImpact(origin, destination, weatherCondition);
    return weatherImpact.floodProneIntersections.length > 0;
  }

  /**
   * Get seasonal traffic multiplier for current date
   */
  getSeasonalMultiplier(date: Date = new Date()): number {
    const seasonalPattern = this.weatherService.getSeasonalPattern(date);
    return seasonalPattern?.trafficMultiplier || 1.0;
  }
}