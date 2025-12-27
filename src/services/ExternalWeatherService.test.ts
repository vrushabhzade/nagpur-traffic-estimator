/**
 * Tests for External Weather Service
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ExternalWeatherService, WeatherAPIResponse, MonsoonDetection } from './ExternalWeatherService';
import { WeatherCondition, SeasonalPeriod } from './WeatherSeasonalImpactService';
import { Location } from '../models';

describe('ExternalWeatherService', () => {
  let service: ExternalWeatherService;
  let mockLocation: Location;

  beforeEach(() => {
    service = new ExternalWeatherService('test_key', 'http://test.api', 1000, 60000);
    mockLocation = {
      latitude: 21.1458,
      longitude: 79.0882,
      address: 'Test Location, Nagpur',
      ward: '45',
      zone: '8',
      landmarks: ['Test Landmark']
    };
  });

  describe('getCurrentWeather', () => {
    it('should return weather data for Nagpur', async () => {
      const weather = await service.getCurrentWeather(mockLocation);
      
      expect(weather).toBeDefined();
      expect(weather.temperature).toBeGreaterThan(0);
      expect(weather.humidity).toBeGreaterThanOrEqual(0);
      expect(weather.humidity).toBeLessThanOrEqual(100);
      expect(weather.precipitation).toBeGreaterThanOrEqual(0);
      expect(weather.conditionCode).toBeDefined();
      expect(weather.description).toBeDefined();
      expect(weather.timestamp).toBeInstanceOf(Date);
    });

    it('should use default Nagpur coordinates when no location provided', async () => {
      const weather = await service.getCurrentWeather();
      
      expect(weather).toBeDefined();
      expect(weather.temperature).toBeGreaterThan(0);
    });

    it('should cache weather data', async () => {
      const weather1 = await service.getCurrentWeather(mockLocation);
      const weather2 = await service.getCurrentWeather(mockLocation);
      
      // Should return same cached data
      expect(weather1.timestamp).toEqual(weather2.timestamp);
    });
  });

  describe('convertToWeatherCondition', () => {
    it('should convert clear sky condition correctly', () => {
      const apiResponse: WeatherAPIResponse = {
        temperature: 30,
        humidity: 60,
        precipitation: 0,
        windSpeed: 10,
        conditionCode: '800',
        description: 'Clear sky',
        visibility: 10,
        pressure: 1013,
        timestamp: new Date()
      };

      const condition = service.convertToWeatherCondition(apiResponse);
      expect(condition).toBe(WeatherCondition.CLEAR);
    });

    it('should convert light rain condition correctly', () => {
      const apiResponse: WeatherAPIResponse = {
        temperature: 25,
        humidity: 80,
        precipitation: 3,
        windSpeed: 15,
        conditionCode: '500',
        description: 'Light rain',
        visibility: 8,
        pressure: 1010,
        timestamp: new Date()
      };

      const condition = service.convertToWeatherCondition(apiResponse);
      expect(condition).toBe(WeatherCondition.LIGHT_RAIN);
    });

    it('should convert heavy rain condition correctly', () => {
      const apiResponse: WeatherAPIResponse = {
        temperature: 22,
        humidity: 90,
        precipitation: 15,
        windSpeed: 20,
        conditionCode: '502',
        description: 'Heavy rain',
        visibility: 5,
        pressure: 1005,
        timestamp: new Date()
      };

      const condition = service.convertToWeatherCondition(apiResponse);
      expect(condition).toBe(WeatherCondition.HEAVY_RAIN);
    });

    it('should convert monsoon condition correctly', () => {
      const apiResponse: WeatherAPIResponse = {
        temperature: 20,
        humidity: 95,
        precipitation: 25,
        windSpeed: 25,
        conditionCode: '502',
        description: 'Heavy rain',
        visibility: 3,
        pressure: 1000,
        timestamp: new Date()
      };

      const condition = service.convertToWeatherCondition(apiResponse);
      expect(condition).toBe(WeatherCondition.MONSOON);
    });

    it('should convert extreme heat condition correctly', () => {
      const apiResponse: WeatherAPIResponse = {
        temperature: 45,
        humidity: 30,
        precipitation: 0,
        windSpeed: 5,
        conditionCode: '800',
        description: 'Clear sky',
        visibility: 10,
        pressure: 1015,
        timestamp: new Date()
      };

      const condition = service.convertToWeatherCondition(apiResponse);
      expect(condition).toBe(WeatherCondition.EXTREME_HEAT);
    });

    it('should convert fog condition correctly', () => {
      const apiResponse: WeatherAPIResponse = {
        temperature: 18,
        humidity: 95,
        precipitation: 0,
        windSpeed: 2,
        conditionCode: '741',
        description: 'Fog',
        visibility: 1,
        pressure: 1012,
        timestamp: new Date()
      };

      const condition = service.convertToWeatherCondition(apiResponse);
      expect(condition).toBe(WeatherCondition.FOG);
    });
  });

  describe('detectMonsoon', () => {
    it('should detect active monsoon conditions', async () => {
      // Mock heavy rain weather
      vi.spyOn(service, 'getCurrentWeather').mockResolvedValue({
        temperature: 22,
        humidity: 95,
        precipitation: 30,
        windSpeed: 25,
        conditionCode: '502',
        description: 'Heavy rain',
        visibility: 3,
        pressure: 1000,
        timestamp: new Date()
      });

      const detection = await service.detectMonsoon(mockLocation);
      
      expect(detection.isMonsoonActive).toBe(true);
      expect(detection.intensity).toBeGreaterThan(0);
      expect(detection.expectedDuration).toBeGreaterThan(0);
      expect(detection.confidence).toBeGreaterThan(0.8);
      expect(detection.rainfallForecast).toHaveLength(24);
    });

    it('should not detect monsoon in clear conditions', async () => {
      // Mock clear weather
      vi.spyOn(service, 'getCurrentWeather').mockResolvedValue({
        temperature: 30,
        humidity: 60,
        precipitation: 0,
        windSpeed: 10,
        conditionCode: '800',
        description: 'Clear sky',
        visibility: 10,
        pressure: 1013,
        timestamp: new Date()
      });

      const detection = await service.detectMonsoon(mockLocation);
      
      expect(detection.isMonsoonActive).toBe(false);
      expect(detection.intensity).toBe(0);
      expect(detection.expectedDuration).toBe(0);
    });
  });

  describe('createWeatherCorrelation', () => {
    it('should create correlation data from weather and traffic data', () => {
      const weatherData: WeatherAPIResponse = {
        temperature: 25,
        humidity: 80,
        precipitation: 3, // Reduced to ensure light rain classification
        windSpeed: 15,
        conditionCode: '500',
        description: 'Light rain',
        visibility: 8,
        pressure: 1010,
        timestamp: new Date()
      };

      const trafficData = {
        averageSpeed: 20,
        congestionLevel: 0.6,
        delayMinutes: 15
      };

      const correlation = service.createWeatherCorrelation(weatherData, trafficData);
      
      expect(correlation.condition).toBe(WeatherCondition.LIGHT_RAIN);
      expect(correlation.trafficImpact).toBeGreaterThan(1);
      expect(correlation.correlationStrength).toBeGreaterThan(0);
      expect(correlation.sampleSize).toBe(1);
    });
  });

  describe('getSeasonalAdjustments', () => {
    it('should provide monsoon season adjustments', () => {
      const weatherData: WeatherAPIResponse = {
        temperature: 25,
        humidity: 85,
        precipitation: 20,
        windSpeed: 20,
        conditionCode: '502',
        description: 'Heavy rain',
        visibility: 5,
        pressure: 1005,
        timestamp: new Date()
      };

      const adjustments = service.getSeasonalAdjustments(SeasonalPeriod.MONSOON, weatherData);
      
      expect(adjustments.season).toBe(SeasonalPeriod.MONSOON);
      expect(adjustments.trafficMultiplier).toBeGreaterThan(1);
      expect(adjustments.speedReduction).toBeGreaterThan(0);
      expect(adjustments.delayIncrease).toBeGreaterThan(0);
      expect(adjustments.reliabilityAdjustment).toBeLessThan(0);
    });

    it('should provide summer season adjustments', () => {
      const weatherData: WeatherAPIResponse = {
        temperature: 40,
        humidity: 40,
        precipitation: 0,
        windSpeed: 8,
        conditionCode: '800',
        description: 'Clear sky',
        visibility: 10,
        pressure: 1015,
        timestamp: new Date()
      };

      const adjustments = service.getSeasonalAdjustments(SeasonalPeriod.SUMMER, weatherData);
      
      expect(adjustments.season).toBe(SeasonalPeriod.SUMMER);
      expect(adjustments.trafficMultiplier).toBeGreaterThanOrEqual(1);
    });

    it('should provide winter season adjustments', () => {
      const weatherData: WeatherAPIResponse = {
        temperature: 18,
        humidity: 70,
        precipitation: 0,
        windSpeed: 5,
        conditionCode: '801',
        description: 'Few clouds',
        visibility: 10,
        pressure: 1012,
        timestamp: new Date()
      };

      const adjustments = service.getSeasonalAdjustments(SeasonalPeriod.WINTER, weatherData);
      
      expect(adjustments.season).toBe(SeasonalPeriod.WINTER);
      expect(adjustments.trafficMultiplier).toBeLessThanOrEqual(1);
    });
  });

  describe('weather correlation data management', () => {
    it('should get initial correlation data for Nagpur', () => {
      const correlations = service.getWeatherCorrelationData('nagpur');
      
      expect(correlations).toHaveLength(6); // All weather conditions
      expect(correlations.every(c => c.trafficImpact > 0)).toBe(true);
      expect(correlations.every(c => c.correlationStrength > 0)).toBe(true);
    });

    it('should update correlation data with new observations', () => {
      const newCorrelation = {
        condition: WeatherCondition.LIGHT_RAIN,
        trafficImpact: 1.3,
        correlationStrength: 0.9,
        sampleSize: 10
      };

      service.updateWeatherCorrelation('nagpur', newCorrelation);
      
      const updated = service.getWeatherCorrelationData('nagpur');
      const lightRainCorr = updated.find(c => c.condition === WeatherCondition.LIGHT_RAIN);
      
      expect(lightRainCorr).toBeDefined();
      expect(lightRainCorr!.sampleSize).toBeGreaterThan(10);
    });
  });

  describe('cache management', () => {
    it('should provide cache statistics', () => {
      const stats = service.getCacheStats();
      
      expect(stats.size).toBeGreaterThanOrEqual(0);
      expect(stats.oldestEntry).toBeNull(); // Initially empty
    });

    it('should clear cache', () => {
      service.clearCache();
      const stats = service.getCacheStats();
      
      expect(stats.size).toBe(0);
      expect(stats.oldestEntry).toBeNull();
    });
  });
});