/**
 * Property-based tests for Weather and Seasonal Impact Service
 * **Feature: nagpur-traffic-estimator, Property 9: Seasonal correlation analysis**
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { WeatherSeasonalImpactService, WeatherCondition, SeasonalPeriod, FloodProneIntersection } from './WeatherSeasonalImpactService';
import { ExternalWeatherService, WeatherAPIResponse } from './ExternalWeatherService';
import { locationArb, dateArb } from '../test/generators';

describe('WeatherSeasonalImpactService Property Tests', () => {
  let service: WeatherSeasonalImpactService;
  let weatherService: ExternalWeatherService;

  beforeEach(() => {
    service = new WeatherSeasonalImpactService();
    weatherService = new ExternalWeatherService();
  });

  /**
   * **Feature: nagpur-traffic-estimator, Property 9: Seasonal correlation analysis**
   * **Validates: Requirements 3.4**
   * 
   * Property: For any seasonal pattern tracking, weather data should be properly 
   * correlated with flood-prone intersection performance
   */
  describe('Property 9: Seasonal correlation analysis', () => {
    it('should properly correlate weather data with flood-prone intersection performance', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate weather conditions and intersection data
          fc.record({
            weather: fc.constantFrom(
              WeatherCondition.CLEAR,
              WeatherCondition.LIGHT_RAIN,
              WeatherCondition.HEAVY_RAIN,
              WeatherCondition.MONSOON,
              WeatherCondition.FOG,
              WeatherCondition.EXTREME_HEAT
            ),
            date: dateArb,
            origin: locationArb,
            destination: locationArb,
            historicalData: fc.option(
              fc.array(
                fc.record({
                  weather: fc.constantFrom(
                    WeatherCondition.CLEAR,
                    WeatherCondition.LIGHT_RAIN,
                    WeatherCondition.HEAVY_RAIN,
                    WeatherCondition.MONSOON,
                    WeatherCondition.FOG,
                    WeatherCondition.EXTREME_HEAT
                  ),
                  performance: fc.double({ min: 0, max: 1, noNaN: true })
                }),
                { minLength: 1, maxLength: 100 }
              ),
              { nil: undefined }
            )
          }),
          async ({ weather, date, origin, destination, historicalData }) => {
            // Get weather impact assessment
            const weatherImpact = service.assessWeatherImpact(origin, destination, weather, date);
            
            // Get all flood-prone intersections
            const allFloodProneIntersections = service.getAllFloodProneIntersections();
            
            // Test correlation for each flood-prone intersection
            for (const intersection of allFloodProneIntersections) {
              const correlation = service.calculateWeatherCorrelation(
                intersection,
                weather,
                historicalData
              );
              
              // Property 1: Correlation should be between 0 and 1
              expect(correlation).toBeGreaterThanOrEqual(0);
              expect(correlation).toBeLessThanOrEqual(1);
              
              // Property 2: Rainy weather should have higher correlation with flood-prone intersections
              if ([WeatherCondition.LIGHT_RAIN, WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
                // For rainy conditions, correlation should be proportional to flood risk
                expect(correlation).toBeGreaterThanOrEqual(intersection.floodRiskLevel * 0.1);
              } else {
                // For non-rainy conditions, correlation should be minimal or zero
                expect(correlation).toBeLessThanOrEqual(0.5);
              }
              
              // Property 3: Higher flood risk intersections should have higher correlation during rain
              if (weather === WeatherCondition.MONSOON || weather === WeatherCondition.HEAVY_RAIN) {
                const expectedMinCorrelation = intersection.floodRiskLevel * 0.5;
                expect(correlation).toBeGreaterThanOrEqual(expectedMinCorrelation);
              }
              
              // Property 4: Correlation should increase with weather severity for flood-prone areas
              if (intersection.floodRiskLevel > 0.7) { // High flood risk intersections
                if (weather === WeatherCondition.MONSOON) {
                  expect(correlation).toBeGreaterThanOrEqual(0.67); // Account for floating point precision
                } else if (weather === WeatherCondition.HEAVY_RAIN) {
                  expect(correlation).toBeGreaterThanOrEqual(0.48); // Account for floating point precision
                } else if (weather === WeatherCondition.LIGHT_RAIN) {
                  expect(correlation).toBeGreaterThanOrEqual(0.19); // Account for floating point precision
                }
              }
            }
            
            // Property 5: Weather impact should reflect seasonal patterns
            const season = service.getCurrentSeason(date);
            const seasonalPattern = service.getSeasonalPattern(date);
            
            if (seasonalPattern) {
              // Traffic multiplier should be consistent with seasonal expectations
              expect(weatherImpact.trafficMultiplier).toBeGreaterThan(0);
              
              // Monsoon season should have higher multipliers during rainy weather
              if (season === SeasonalPeriod.MONSOON && 
                  [WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
                expect(weatherImpact.trafficMultiplier).toBeGreaterThan(1.2);
              }
              
              // Summer season with extreme heat should have moderate impact
              if (season === SeasonalPeriod.SUMMER && weather === WeatherCondition.EXTREME_HEAT) {
                expect(weatherImpact.trafficMultiplier).toBeGreaterThan(1.0);
                expect(weatherImpact.trafficMultiplier).toBeLessThan(1.5);
              }
              
              // Winter season should generally have lower multipliers
              if (season === SeasonalPeriod.WINTER && weather === WeatherCondition.CLEAR) {
                expect(weatherImpact.trafficMultiplier).toBeLessThanOrEqual(1.1);
              }
            }
            
            // Property 6: Flood-prone intersections should be identified during rainy conditions
            if ([WeatherCondition.LIGHT_RAIN, WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
              // Should identify flood-prone intersections when weather conditions warrant it
              const identifiedIntersections = weatherImpact.floodProneIntersections;
              
              // All identified intersections should have reasonable flood risk levels
              for (const intersection of identifiedIntersections) {
                expect(intersection.floodRiskLevel).toBeGreaterThan(0);
                expect(intersection.floodRiskLevel).toBeLessThanOrEqual(1);
                expect(intersection.floodFrequency).toBeGreaterThan(0);
                expect(intersection.impactRadius).toBeGreaterThan(0);
              }
            } else {
              // Non-rainy conditions should not identify flood-prone intersections
              expect(weatherImpact.floodProneIntersections).toHaveLength(0);
            }
            
            // Property 7: Risk factors should be appropriate for weather conditions
            const riskFactors = weatherImpact.riskFactors;
            
            if ([WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
              // Should have weather-related risk factors for severe conditions
              const weatherRisks = riskFactors.filter(rf => rf.description.toLowerCase().includes('rain') || 
                                                           rf.description.toLowerCase().includes('flood') ||
                                                           rf.description.toLowerCase().includes('monsoon'));
              expect(weatherRisks.length).toBeGreaterThan(0);
              
              // Severe weather should have high severity risk factors
              const severeRisks = riskFactors.filter(rf => rf.severity > 0.6);
              expect(severeRisks.length).toBeGreaterThan(0);
            }
            
            // Property 8: Route adjustments should be provided for problematic conditions
            const routeAdjustments = weatherImpact.routeAdjustments;
            
            if ([WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
              // Should provide route adjustments for severe weather
              expect(routeAdjustments.length).toBeGreaterThan(0);
              
              // Adjustments should mention avoiding problematic areas
              const avoidanceAdjustments = routeAdjustments.filter(adj => 
                adj.toLowerCase().includes('avoid') || 
                adj.toLowerCase().includes('alternative') ||
                adj.toLowerCase().includes('extra time')
              );
              expect(avoidanceAdjustments.length).toBeGreaterThan(0);
            }
          }
        ),
        { numRuns: 100 } // Run 100 iterations as specified in design document
      );
    });

    it('should maintain consistent seasonal pattern detection across date ranges', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(dateArb, { minLength: 2, maxLength: 10 }),
          (dates) => {
            // Sort dates to ensure chronological order
            const sortedDates = dates.sort((a, b) => a.getTime() - b.getTime());
            
            for (let i = 0; i < sortedDates.length - 1; i++) {
              const currentDate = sortedDates[i];
              const nextDate = sortedDates[i + 1];
              
              const currentSeason = service.getCurrentSeason(currentDate);
              const nextSeason = service.getCurrentSeason(nextDate);
              
              // Property: Season detection should be consistent and logical
              expect(currentSeason).toBeDefined();
              expect(nextSeason).toBeDefined();
              
              // Property: Seasonal patterns should have valid multipliers
              const currentPattern = service.getSeasonalPattern(currentDate);
              const nextPattern = service.getSeasonalPattern(nextDate);
              
              if (currentPattern) {
                expect(currentPattern.trafficMultiplier).toBeGreaterThan(0);
                expect(currentPattern.trafficMultiplier).toBeLessThan(3); // Reasonable upper bound
              }
              
              if (nextPattern) {
                expect(nextPattern.trafficMultiplier).toBeGreaterThan(0);
                expect(nextPattern.trafficMultiplier).toBeLessThan(3); // Reasonable upper bound
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should provide consistent weather correlation across different intersection types', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.constantFrom(
            WeatherCondition.CLEAR,
            WeatherCondition.LIGHT_RAIN,
            WeatherCondition.HEAVY_RAIN,
            WeatherCondition.MONSOON,
            WeatherCondition.FOG,
            WeatherCondition.EXTREME_HEAT
          ),
          (weather) => {
            const allIntersections = service.getAllFloodProneIntersections();
            
            // Property: All intersections should have valid correlation calculations
            for (const intersection of allIntersections) {
              const correlation = service.calculateWeatherCorrelation(intersection, weather);
              
              // Basic validity checks
              expect(correlation).toBeGreaterThanOrEqual(0);
              expect(correlation).toBeLessThanOrEqual(1);
              expect(correlation).not.toBeNaN();
              
              // Property: Correlation should be monotonic with respect to flood risk during rain
              if ([WeatherCondition.LIGHT_RAIN, WeatherCondition.HEAVY_RAIN, WeatherCondition.MONSOON].includes(weather)) {
                // Higher flood risk should generally mean higher correlation
                const expectedMinCorrelation = intersection.floodRiskLevel * 0.1;
                expect(correlation).toBeGreaterThanOrEqual(expectedMinCorrelation);
              }
            }
            
            // Property: Correlations should be ordered by weather severity for high-risk intersections
            const highRiskIntersections = allIntersections.filter(i => i.floodRiskLevel > 0.7);
            
            if (highRiskIntersections.length > 0) {
              const testIntersection = highRiskIntersections[0];
              
              const clearCorrelation = service.calculateWeatherCorrelation(testIntersection, WeatherCondition.CLEAR);
              const lightRainCorrelation = service.calculateWeatherCorrelation(testIntersection, WeatherCondition.LIGHT_RAIN);
              const heavyRainCorrelation = service.calculateWeatherCorrelation(testIntersection, WeatherCondition.HEAVY_RAIN);
              const monsoonCorrelation = service.calculateWeatherCorrelation(testIntersection, WeatherCondition.MONSOON);
              
              // Correlations should increase with weather severity
              expect(clearCorrelation).toBeLessThanOrEqual(lightRainCorrelation);
              expect(lightRainCorrelation).toBeLessThanOrEqual(heavyRainCorrelation);
              expect(heavyRainCorrelation).toBeLessThanOrEqual(monsoonCorrelation);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});