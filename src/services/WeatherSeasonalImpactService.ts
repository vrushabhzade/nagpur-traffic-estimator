/**
 * Weather and Seasonal Impact Service for handling weather-related traffic patterns
 */

import { Location, RiskFactor, RiskFactorType, Route } from '../models';
import { isMonsoonSeason, getWeekOfYear } from '../utils/dateUtils';
import { NAGPUR_CONSTANTS, TRAFFIC_CONSTANTS } from '../utils/constants';
import { calculateDistance } from '../utils/geoUtils';

/**
 * Weather condition types
 */
export enum WeatherCondition {
  CLEAR = 'clear',
  LIGHT_RAIN = 'light_rain',
  HEAVY_RAIN = 'heavy_rain',
  MONSOON = 'monsoon',
  FOG = 'fog',
  EXTREME_HEAT = 'extreme_heat'
}

/**
 * Seasonal period definitions
 */
export enum SeasonalPeriod {
  WINTER = 'winter',        // Dec-Feb
  SUMMER = 'summer',        // Mar-May
  MONSOON = 'monsoon',      // Jun-Sep
  POST_MONSOON = 'post_monsoon' // Oct-Nov
}

/**
 * Flood-prone intersection definition
 */
export interface FloodProneIntersection {
  /** Intersection identifier */
  id: string;
  /** Intersection name */
  name: string;
  /** Location coordinates */
  location: Location;
  /** Flood risk level (0-1) */
  floodRiskLevel: number;
  /** Historical flood frequency */
  floodFrequency: number; // floods per monsoon season
  /** Impact radius in kilometers */
  impactRadius: number;
  /** Alternative routes when flooded */
  alternativeRoutes?: string[];
}

/**
 * Weather impact assessment
 */
export interface WeatherImpact {
  /** Current weather condition */
  condition: WeatherCondition;
  /** Seasonal period */
  season: SeasonalPeriod;
  /** Traffic impact multiplier */
  trafficMultiplier: number;
  /** Affected flood-prone intersections */
  floodProneIntersections: FloodProneIntersection[];
  /** Weather-related risk factors */
  riskFactors: RiskFactor[];
  /** Recommended route adjustments */
  routeAdjustments: string[];
}

/**
 * Seasonal traffic pattern
 */
export interface SeasonalPattern {
  /** Season identifier */
  season: SeasonalPeriod;
  /** Week of year range */
  weekRange: { start: number; end: number };
  /** Traffic multiplier for this season */
  trafficMultiplier: number;
  /** Common weather conditions */
  commonConditions: WeatherCondition[];
  /** Special considerations */
  considerations: string[];
}

/**
 * Service for handling weather and seasonal traffic impacts
 */
export class WeatherSeasonalImpactService {
  private floodProneIntersections: FloodProneIntersection[] = [];
  private seasonalPatterns: SeasonalPattern[] = [];

  constructor() {
    this.initializeFloodProneIntersections();
    this.initializeSeasonalPatterns();
  }

  /**
   * Initialize known flood-prone intersections in Nagpur
   */
  private initializeFloodProneIntersections(): void {
    this.floodProneIntersections = [
      {
        id: 'flood_1',
        name: 'Ajni Square',
        location: {
          latitude: 21.1458,
          longitude: 79.0882,
          address: 'Ajni Square, Nagpur',
          ward: '45',
          zone: '8',
          landmarks: ['Ajni Square', 'Railway Station']
        },
        floodRiskLevel: 0.8,
        floodFrequency: 3.2,
        impactRadius: 1.0,
        alternativeRoutes: ['Via Medical Square', 'Via Variety Square']
      },
      {
        id: 'flood_2',
        name: 'Medical Square',
        location: {
          latitude: 21.1520,
          longitude: 79.0850,
          address: 'Medical Square, Nagpur',
          ward: '52',
          zone: '5',
          landmarks: ['Medical Square', 'Government Medical College']
        },
        floodRiskLevel: 0.7,
        floodFrequency: 2.8,
        impactRadius: 0.8,
        alternativeRoutes: ['Via Seminary Hills', 'Via Civil Lines']
      },
      {
        id: 'flood_3',
        name: 'Variety Square',
        location: {
          latitude: 21.1400,
          longitude: 79.0900,
          address: 'Variety Square, Nagpur',
          ward: '42',
          zone: '4',
          landmarks: ['Variety Square', 'Residency Road']
        },
        floodRiskLevel: 0.6,
        floodFrequency: 2.1,
        impactRadius: 0.7,
        alternativeRoutes: ['Via Dharampeth', 'Via Sitabuldi']
      },
      {
        id: 'flood_4',
        name: 'Dharampeth Square',
        location: {
          latitude: 21.1350,
          longitude: 79.0750,
          address: 'Dharampeth Square, Nagpur',
          ward: '38',
          zone: '3',
          landmarks: ['Dharampeth Square', 'Peth Area']
        },
        floodRiskLevel: 0.9,
        floodFrequency: 4.1,
        impactRadius: 1.2,
        alternativeRoutes: ['Via Sitabuldi', 'Via Lakadganj']
      },
      {
        id: 'flood_5',
        name: 'Kasturchand Park Underpass',
        location: {
          latitude: 21.1300,
          longitude: 79.0800,
          address: 'Kasturchand Park, Nagpur',
          ward: '35',
          zone: '2',
          landmarks: ['Kasturchand Park', 'Underpass']
        },
        floodRiskLevel: 0.95,
        floodFrequency: 4.5,
        impactRadius: 0.5,
        alternativeRoutes: ['Via Overbridge', 'Via Ring Road']
      }
    ];
  }

  /**
   * Initialize seasonal traffic patterns
   */
  private initializeSeasonalPatterns(): void {
    this.seasonalPatterns = [
      {
        season: SeasonalPeriod.WINTER,
        weekRange: { start: 49, end: 8 }, // Dec-Feb (crosses year boundary)
        trafficMultiplier: 0.9, // Lighter traffic due to pleasant weather
        commonConditions: [WeatherCondition.CLEAR, WeatherCondition.FOG],
        considerations: ['Morning fog may reduce visibility', 'Pleasant weather increases outdoor activities']
      },
      {
        season: SeasonalPeriod.SUMMER,
        weekRange: { start: 9, end: 21 }, // Mar-May
        trafficMultiplier: 1.1, // Increased traffic due to heat avoidance patterns
        commonConditions: [WeatherCondition.CLEAR, WeatherCondition.EXTREME_HEAT],
        considerations: ['People avoid midday travel', 'Increased AC usage affects vehicle performance']
      },
      {
        season: SeasonalPeriod.MONSOON,
        weekRange: { start: 22, end: 39 }, // Jun-Sep
        trafficMultiplier: 1.3, // Significant increase due to weather conditions
        commonConditions: [WeatherCondition.LIGHT_RAIN, WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON],
        considerations: ['Flood-prone areas become impassable', 'Reduced visibility and road conditions']
      },
      {
        season: SeasonalPeriod.POST_MONSOON,
        weekRange: { start: 40, end: 48 }, // Oct-Nov
        trafficMultiplier: 1.0, // Normal traffic patterns
        commonConditions: [WeatherCondition.CLEAR],
        considerations: ['Road repairs may cause temporary disruptions', 'Festival season increases traffic']
      }
    ];
  }

  /**
   * Detect current seasonal period
   */
  getCurrentSeason(date: Date = new Date()): SeasonalPeriod {
    const weekOfYear = getWeekOfYear(date);
    
    for (const pattern of this.seasonalPatterns) {
      if (this.isWeekInRange(weekOfYear, pattern.weekRange)) {
        return pattern.season;
      }
    }
    
    return SeasonalPeriod.SUMMER; // Default fallback
  }

  /**
   * Check if week is in range (handles year boundary crossing)
   */
  private isWeekInRange(week: number, range: { start: number; end: number }): boolean {
    if (range.start <= range.end) {
      return week >= range.start && week <= range.end;
    } else {
      // Crosses year boundary (e.g., winter: week 49 to week 8)
      return week >= range.start || week <= range.end;
    }
  }

  /**
   * Detect monsoon season
   */
  isMonsoonSeason(date: Date = new Date()): boolean {
    return isMonsoonSeason(date);
  }

  /**
   * Assess weather impact on traffic
   */
  assessWeatherImpact(
    origin: Location,
    destination: Location,
    currentWeather: WeatherCondition = WeatherCondition.CLEAR,
    date: Date = new Date()
  ): WeatherImpact {
    const season = this.getCurrentSeason(date);
    const seasonalPattern = this.seasonalPatterns.find(p => p.season === season);
    
    // Calculate traffic multiplier based on weather and season
    let trafficMultiplier = seasonalPattern?.trafficMultiplier || 1.0;
    trafficMultiplier *= this.getWeatherMultiplier(currentWeather);

    // Find affected flood-prone intersections
    const floodProneIntersections = this.findFloodProneIntersections(origin, destination, currentWeather);

    // Generate risk factors
    const riskFactors = this.generateWeatherRiskFactors(currentWeather, season, floodProneIntersections);

    // Generate route adjustments
    const routeAdjustments = this.generateRouteAdjustments(currentWeather, floodProneIntersections);

    return {
      condition: currentWeather,
      season,
      trafficMultiplier,
      floodProneIntersections,
      riskFactors,
      routeAdjustments
    };
  }

  /**
   * Get weather-specific traffic multiplier
   */
  private getWeatherMultiplier(weather: WeatherCondition): number {
    switch (weather) {
      case WeatherCondition.CLEAR:
        return 1.0;
      case WeatherCondition.LIGHT_RAIN:
        return 1.2;
      case WeatherCondition.HEAVY_RAIN:
        return 1.5;
      case WeatherCondition.MONSOON:
        return 1.8;
      case WeatherCondition.FOG:
        return 1.3;
      case WeatherCondition.EXTREME_HEAT:
        return 1.1;
      default:
        return 1.0;
    }
  }

  /**
   * Find flood-prone intersections that might affect the route
   */
  private findFloodProneIntersections(
    origin: Location,
    destination: Location,
    weather: WeatherCondition
  ): FloodProneIntersection[] {
    // Only consider flood-prone intersections during rainy conditions
    if (![WeatherCondition.LIGHT_RAIN, WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
      return [];
    }

    const affectedIntersections: FloodProneIntersection[] = [];

    for (const intersection of this.floodProneIntersections) {
      // Check if route might pass near this intersection
      const originDistance = calculateDistance(origin, intersection.location);
      const destinationDistance = calculateDistance(destination, intersection.location);

      if (originDistance <= intersection.impactRadius || destinationDistance <= intersection.impactRadius) {
        // Consider flood risk level and weather severity
        const weatherSeverity = this.getWeatherSeverity(weather);
        if (intersection.floodRiskLevel * weatherSeverity > 0.5) {
          affectedIntersections.push(intersection);
        }
      }
    }

    return affectedIntersections;
  }

  /**
   * Get weather severity factor
   */
  private getWeatherSeverity(weather: WeatherCondition): number {
    switch (weather) {
      case WeatherCondition.LIGHT_RAIN:
        return 0.3;
      case WeatherCondition.HEAVY_RAIN:
        return 0.7;
      case WeatherCondition.MONSOON:
        return 1.0;
      default:
        return 0.0;
    }
  }

  /**
   * Generate weather-related risk factors
   */
  private generateWeatherRiskFactors(
    weather: WeatherCondition,
    season: SeasonalPeriod,
    floodProneIntersections: FloodProneIntersection[]
  ): RiskFactor[] {
    const riskFactors: RiskFactor[] = [];

    // Weather-specific risks
    if (weather === WeatherCondition.HEAVY_RAIN || weather === WeatherCondition.MONSOON) {
      riskFactors.push({
        type: RiskFactorType.WEATHER,
        severity: 0.8,
        description: 'Heavy rain conditions may cause significant delays and flooding'
      });
    } else if (weather === WeatherCondition.LIGHT_RAIN) {
      riskFactors.push({
        type: RiskFactorType.WEATHER,
        severity: 0.5,
        description: 'Light rain may cause minor delays and reduced visibility'
      });
    } else if (weather === WeatherCondition.FOG) {
      riskFactors.push({
        type: RiskFactorType.WEATHER,
        severity: 0.6,
        description: 'Fog conditions may reduce visibility and slow traffic'
      });
    }

    // Flood-prone intersection risks
    for (const intersection of floodProneIntersections) {
      riskFactors.push({
        type: RiskFactorType.WEATHER,
        severity: intersection.floodRiskLevel,
        description: `${intersection.name} is prone to flooding during monsoon`
      });
    }

    // Seasonal risks
    if (season === SeasonalPeriod.MONSOON) {
      riskFactors.push({
        type: RiskFactorType.WEATHER,
        severity: 0.7,
        description: 'Monsoon season increases overall traffic delays and road conditions'
      });
    }

    return riskFactors;
  }

  /**
   * Generate route adjustment recommendations
   */
  private generateRouteAdjustments(
    weather: WeatherCondition,
    floodProneIntersections: FloodProneIntersection[]
  ): string[] {
    const adjustments: string[] = [];

    // Weather-specific adjustments
    if (weather === WeatherCondition.HEAVY_RAIN || weather === WeatherCondition.MONSOON) {
      adjustments.push('Avoid low-lying areas and underpasses');
      adjustments.push('Allow extra travel time for weather conditions');
      adjustments.push('Consider postponing non-essential travel');
    }

    if (weather === WeatherCondition.FOG) {
      adjustments.push('Use headlights and drive slowly');
      adjustments.push('Avoid highways during peak fog hours (early morning)');
    }

    // Flood-prone intersection adjustments
    for (const intersection of floodProneIntersections) {
      if (intersection.alternativeRoutes) {
        adjustments.push(`Avoid ${intersection.name}, use alternatives: ${intersection.alternativeRoutes.join(', ')}`);
      }
    }

    return adjustments;
  }

  /**
   * Get seasonal traffic pattern for current date
   */
  getSeasonalPattern(date: Date = new Date()): SeasonalPattern | null {
    const season = this.getCurrentSeason(date);
    return this.seasonalPatterns.find(p => p.season === season) || null;
  }

  /**
   * Check if intersection is flood-prone
   */
  isIntersectionFloodProne(intersectionName: string): FloodProneIntersection | null {
    return this.floodProneIntersections.find(i => i.name === intersectionName) || null;
  }

  /**
   * Get all flood-prone intersections
   */
  getAllFloodProneIntersections(): FloodProneIntersection[] {
    return [...this.floodProneIntersections];
  }

  /**
   * Add new flood-prone intersection
   */
  addFloodProneIntersection(intersection: FloodProneIntersection): void {
    this.floodProneIntersections.push(intersection);
  }

  /**
   * Calculate weather correlation for intersection performance
   */
  calculateWeatherCorrelation(
    intersection: FloodProneIntersection,
    weather: WeatherCondition,
    historicalData?: { weather: WeatherCondition; performance: number }[]
  ): number {
    // Base correlation based on flood risk and weather severity
    const weatherSeverity = this.getWeatherSeverity(weather);
    const baseCorrelation = intersection.floodRiskLevel * weatherSeverity;

    // If historical data is available, use it to refine correlation
    if (historicalData && historicalData.length > 0) {
      const relevantData = historicalData.filter(d => d.weather === weather);
      if (relevantData.length > 0) {
        const avgPerformance = relevantData.reduce((sum, d) => sum + d.performance, 0) / relevantData.length;
        return Math.min(baseCorrelation * (1 - avgPerformance), 1.0);
      }
    }

    return baseCorrelation;
  }

  /**
   * Track seasonal pattern for analytics
   */
  trackSeasonalPattern(
    date: Date,
    trafficData: { averageSpeed: number; congestionLevel: number }
  ): void {
    // This would typically store data for seasonal analysis
    // Implementation would depend on data storage strategy
    const season = this.getCurrentSeason(date);
    const weekOfYear = getWeekOfYear(date);
    
    // Log seasonal pattern data for future analysis
    console.log(`Seasonal tracking: ${season}, Week ${weekOfYear}, Speed: ${trafficData.averageSpeed}, Congestion: ${trafficData.congestionLevel}`);
  }
}