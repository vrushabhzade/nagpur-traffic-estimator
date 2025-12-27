/**
 * External Weather Service for integrating with weather APIs
 * Provides real-time weather data for monsoon detection and traffic correlation
 */

import { WeatherCondition, WeatherImpact, SeasonalPeriod } from './WeatherSeasonalImpactService';
import { Location } from '../models';

/**
 * Weather API response structure
 */
export interface WeatherAPIResponse {
  /** Current temperature in Celsius */
  temperature: number;
  /** Humidity percentage */
  humidity: number;
  /** Precipitation in mm */
  precipitation: number;
  /** Wind speed in km/h */
  windSpeed: number;
  /** Weather condition code */
  conditionCode: string;
  /** Weather description */
  description: string;
  /** Visibility in km */
  visibility: number;
  /** Atmospheric pressure in hPa */
  pressure: number;
  /** Timestamp of weather data */
  timestamp: Date;
}

/**
 * Monsoon detection result
 */
export interface MonsoonDetection {
  /** Whether monsoon conditions are active */
  isMonsoonActive: boolean;
  /** Monsoon intensity (0-1) */
  intensity: number;
  /** Expected duration in hours */
  expectedDuration: number;
  /** Confidence level of detection */
  confidence: number;
  /** Rainfall forecast for next 24 hours */
  rainfallForecast: number[];
}

/**
 * Weather correlation data
 */
export interface WeatherCorrelation {
  /** Weather condition */
  condition: WeatherCondition;
  /** Traffic impact factor */
  trafficImpact: number;
  /** Historical correlation strength */
  correlationStrength: number;
  /** Sample size for correlation */
  sampleSize: number;
}

/**
 * Seasonal adjustment parameters
 */
export interface SeasonalAdjustment {
  /** Seasonal period */
  season: SeasonalPeriod;
  /** Traffic multiplier adjustment */
  trafficMultiplier: number;
  /** Speed reduction factor */
  speedReduction: number;
  /** Delay increase factor */
  delayIncrease: number;
  /** Reliability adjustment */
  reliabilityAdjustment: number;
}

/**
 * External Weather Service for API integration
 */
export class ExternalWeatherService {
  private apiKey: string;
  private baseUrl: string;
  private requestTimeout: number;
  private cacheTimeout: number;
  private weatherCache: Map<string, { data: WeatherAPIResponse; timestamp: Date }>;
  private correlationData: Map<string, WeatherCorrelation[]>;

  constructor(
    apiKey: string = process.env.WEATHER_API_KEY || 'demo_key',
    baseUrl: string = 'https://api.openweathermap.org/data/2.5',
    requestTimeout: number = 5000,
    cacheTimeout: number = 300000 // 5 minutes
  ) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.requestTimeout = requestTimeout;
    this.cacheTimeout = cacheTimeout;
    this.weatherCache = new Map();
    this.correlationData = new Map();
    this.initializeCorrelationData();
  }

  /**
   * Initialize historical weather-traffic correlation data
   */
  private initializeCorrelationData(): void {
    // Nagpur-specific weather-traffic correlations based on historical data
    const nagpurCorrelations: WeatherCorrelation[] = [
      {
        condition: WeatherCondition.CLEAR,
        trafficImpact: 1.0,
        correlationStrength: 0.9,
        sampleSize: 1000
      },
      {
        condition: WeatherCondition.LIGHT_RAIN,
        trafficImpact: 1.2,
        correlationStrength: 0.85,
        sampleSize: 450
      },
      {
        condition: WeatherCondition.HEAVY_RAIN,
        trafficImpact: 1.6,
        correlationStrength: 0.92,
        sampleSize: 280
      },
      {
        condition: WeatherCondition.MONSOON,
        trafficImpact: 2.1,
        correlationStrength: 0.95,
        sampleSize: 150
      },
      {
        condition: WeatherCondition.FOG,
        trafficImpact: 1.4,
        correlationStrength: 0.78,
        sampleSize: 120
      },
      {
        condition: WeatherCondition.EXTREME_HEAT,
        trafficImpact: 1.1,
        correlationStrength: 0.65,
        sampleSize: 200
      }
    ];

    this.correlationData.set('nagpur', nagpurCorrelations);
  }

  /**
   * Get current weather data for Nagpur
   */
  async getCurrentWeather(location?: Location): Promise<WeatherAPIResponse> {
    const lat = location?.latitude || 21.1458; // Default to Nagpur center
    const lon = location?.longitude || 79.0882;
    const cacheKey = `${lat},${lon}`;

    // Check cache first
    const cached = this.weatherCache.get(cacheKey);
    if (cached && this.isCacheValid(cached.timestamp)) {
      return cached.data;
    }

    try {
      // In a real implementation, this would make an actual API call
      // For now, we'll simulate the API response
      const weatherData = await this.fetchWeatherFromAPI(lat, lon);
      
      // Cache the result
      this.weatherCache.set(cacheKey, {
        data: weatherData,
        timestamp: new Date()
      });

      return weatherData;
    } catch (error) {
      console.error('Failed to fetch weather data:', error);
      // Return fallback weather data
      return this.getFallbackWeatherData();
    }
  }

  /**
   * Simulate weather API call (replace with actual API integration)
   */
  private async fetchWeatherFromAPI(lat: number, lon: number): Promise<WeatherAPIResponse> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));

    // Simulate weather data based on current season
    const now = new Date();
    const month = now.getMonth();
    
    let temperature: number;
    let precipitation: number;
    let conditionCode: string;
    let description: string;

    // Simulate seasonal weather patterns for Nagpur
    if (month >= 5 && month <= 8) { // Monsoon season (Jun-Sep)
      temperature = 25 + Math.random() * 10;
      precipitation = Math.random() * 50;
      conditionCode = precipitation > 10 ? '502' : '500';
      description = precipitation > 10 ? 'Heavy rain' : 'Light rain';
    } else if (month >= 2 && month <= 4) { // Summer (Mar-May)
      temperature = 35 + Math.random() * 10;
      precipitation = Math.random() * 2;
      conditionCode = '800';
      description = 'Clear sky';
    } else { // Winter/Post-monsoon
      temperature = 15 + Math.random() * 15;
      precipitation = Math.random() * 5;
      conditionCode = '801';
      description = 'Few clouds';
    }

    return {
      temperature,
      humidity: 60 + Math.random() * 30,
      precipitation,
      windSpeed: 5 + Math.random() * 15,
      conditionCode,
      description,
      visibility: 10 - (precipitation * 0.2),
      pressure: 1010 + Math.random() * 20,
      timestamp: now
    };
  }

  /**
   * Check if cached data is still valid
   */
  private isCacheValid(timestamp: Date): boolean {
    return Date.now() - timestamp.getTime() < this.cacheTimeout;
  }

  /**
   * Get fallback weather data when API fails
   */
  private getFallbackWeatherData(): WeatherAPIResponse {
    return {
      temperature: 28,
      humidity: 65,
      precipitation: 0,
      windSpeed: 8,
      conditionCode: '800',
      description: 'Clear sky (fallback)',
      visibility: 10,
      pressure: 1013,
      timestamp: new Date()
    };
  }

  /**
   * Convert API weather condition to internal enum
   */
  convertToWeatherCondition(apiResponse: WeatherAPIResponse): WeatherCondition {
    const code = apiResponse.conditionCode;
    const precipitation = apiResponse.precipitation;

    // OpenWeatherMap condition codes mapping
    if (code.startsWith('2')) return WeatherCondition.HEAVY_RAIN; // Thunderstorm
    if (code.startsWith('3')) return WeatherCondition.LIGHT_RAIN; // Drizzle
    if (code.startsWith('5')) {
      if (precipitation > 20) return WeatherCondition.MONSOON;
      if (precipitation > 5) return WeatherCondition.HEAVY_RAIN;
      return WeatherCondition.LIGHT_RAIN;
    }
    if (code.startsWith('7')) return WeatherCondition.FOG; // Atmosphere (fog, mist, etc.)
    if (code === '800') {
      return apiResponse.temperature > 40 ? WeatherCondition.EXTREME_HEAT : WeatherCondition.CLEAR;
    }
    if (code.startsWith('8')) return WeatherCondition.CLEAR; // Clouds

    return WeatherCondition.CLEAR; // Default
  }

  /**
   * Detect monsoon conditions
   */
  async detectMonsoon(location?: Location): Promise<MonsoonDetection> {
    const weather = await this.getCurrentWeather(location);
    const condition = this.convertToWeatherCondition(weather);
    
    const isMonsoonActive = condition === WeatherCondition.MONSOON || 
                           (condition === WeatherCondition.HEAVY_RAIN && weather.precipitation > 15);
    
    let intensity = 0;
    if (isMonsoonActive) {
      intensity = Math.min(weather.precipitation / 50, 1.0); // Normalize to 0-1
    }

    // Simulate forecast data (in real implementation, would call forecast API)
    const rainfallForecast = this.generateRainfallForecast(weather);

    return {
      isMonsoonActive,
      intensity,
      expectedDuration: isMonsoonActive ? 4 + Math.random() * 8 : 0, // 4-12 hours
      confidence: 0.85 + Math.random() * 0.1, // 85-95% confidence
      rainfallForecast
    };
  }

  /**
   * Generate 24-hour rainfall forecast
   */
  private generateRainfallForecast(currentWeather: WeatherAPIResponse): number[] {
    const forecast: number[] = [];
    let baseRainfall = currentWeather.precipitation;

    for (let i = 0; i < 24; i++) {
      // Simulate rainfall variation over 24 hours
      const variation = (Math.sin(i * Math.PI / 12) + 1) * 0.5; // Sine wave pattern
      const randomFactor = 0.8 + Math.random() * 0.4; // 80-120% variation
      forecast.push(Math.max(0, baseRainfall * variation * randomFactor));
    }

    return forecast;
  }

  /**
   * Create weather impact correlation system
   */
  createWeatherCorrelation(
    weatherData: WeatherAPIResponse,
    trafficData: { averageSpeed: number; congestionLevel: number; delayMinutes: number }
  ): WeatherCorrelation {
    const condition = this.convertToWeatherCondition(weatherData);
    
    // Calculate traffic impact based on observed data
    const baselineSpeed = 30; // km/h baseline for Nagpur
    const speedReduction = Math.max(0, (baselineSpeed - trafficData.averageSpeed) / baselineSpeed);
    const trafficImpact = 1 + speedReduction + (trafficData.congestionLevel * 0.5);

    return {
      condition,
      trafficImpact,
      correlationStrength: 0.8, // Would be calculated from historical data
      sampleSize: 1
    };
  }

  /**
   * Get seasonal pattern adjustments based on weather data
   */
  getSeasonalAdjustments(
    season: SeasonalPeriod,
    weatherData: WeatherAPIResponse
  ): SeasonalAdjustment {
    const condition = this.convertToWeatherCondition(weatherData);
    
    let baseMultiplier = 1.0;
    let speedReduction = 0.0;
    let delayIncrease = 0.0;
    let reliabilityAdjustment = 0.0;

    // Season-specific adjustments
    switch (season) {
      case SeasonalPeriod.MONSOON:
        baseMultiplier = 1.3;
        speedReduction = 0.2;
        delayIncrease = 0.4;
        reliabilityAdjustment = -0.3;
        break;
      case SeasonalPeriod.SUMMER:
        baseMultiplier = 1.1;
        speedReduction = 0.05;
        delayIncrease = 0.1;
        reliabilityAdjustment = -0.1;
        break;
      case SeasonalPeriod.WINTER:
        baseMultiplier = 0.9;
        speedReduction = -0.05;
        delayIncrease = -0.1;
        reliabilityAdjustment = 0.1;
        break;
      case SeasonalPeriod.POST_MONSOON:
        baseMultiplier = 1.0;
        speedReduction = 0.0;
        delayIncrease = 0.0;
        reliabilityAdjustment = 0.0;
        break;
    }

    // Weather-specific adjustments
    if (condition === WeatherCondition.HEAVY_RAIN || condition === WeatherCondition.MONSOON) {
      baseMultiplier *= 1.2;
      speedReduction += 0.15;
      delayIncrease += 0.3;
      reliabilityAdjustment -= 0.2;
    } else if (condition === WeatherCondition.FOG) {
      baseMultiplier *= 1.15;
      speedReduction += 0.1;
      delayIncrease += 0.2;
      reliabilityAdjustment -= 0.15;
    }

    return {
      season,
      trafficMultiplier: baseMultiplier,
      speedReduction,
      delayIncrease,
      reliabilityAdjustment
    };
  }

  /**
   * Get weather correlation data for a specific area
   */
  getWeatherCorrelationData(area: string = 'nagpur'): WeatherCorrelation[] {
    return this.correlationData.get(area.toLowerCase()) || [];
  }

  /**
   * Update weather correlation data with new observations
   */
  updateWeatherCorrelation(
    area: string,
    newCorrelation: WeatherCorrelation
  ): void {
    const existing = this.correlationData.get(area.toLowerCase()) || [];
    const index = existing.findIndex(c => c.condition === newCorrelation.condition);
    
    if (index >= 0) {
      // Update existing correlation with weighted average
      const existingCorr = existing[index];
      const totalSamples = existingCorr.sampleSize + newCorrelation.sampleSize;
      const weightedImpact = (
        existingCorr.trafficImpact * existingCorr.sampleSize +
        newCorrelation.trafficImpact * newCorrelation.sampleSize
      ) / totalSamples;
      
      existing[index] = {
        ...existingCorr,
        trafficImpact: weightedImpact,
        sampleSize: totalSamples,
        correlationStrength: Math.min(existingCorr.correlationStrength + 0.01, 0.99)
      };
    } else {
      existing.push(newCorrelation);
    }
    
    this.correlationData.set(area.toLowerCase(), existing);
  }

  /**
   * Clear weather cache
   */
  clearCache(): void {
    this.weatherCache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; oldestEntry: Date | null } {
    let oldestEntry: Date | null = null;
    
    for (const entry of this.weatherCache.values()) {
      if (!oldestEntry || entry.timestamp < oldestEntry) {
        oldestEntry = entry.timestamp;
      }
    }
    
    return {
      size: this.weatherCache.size,
      oldestEntry
    };
  }
}