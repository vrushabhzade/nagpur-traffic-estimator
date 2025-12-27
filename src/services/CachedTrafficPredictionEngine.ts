import { 
  TrafficPredictionEngine, 
  ZoneTrafficStatus,
  NagpurTrafficPredictionEngine 
} from './TrafficPredictionEngine';
import { 
  Location, 
  TravelEstimate, 
  TimeRange, 
  CongestionLevel 
} from '../models';
import { CacheService, CacheKeyGenerator, CacheManager } from './CacheService';

/**
 * Cached wrapper for TrafficPredictionEngine with intelligent caching
 */
export class CachedTrafficPredictionEngine implements TrafficPredictionEngine {
  private baseEngine: TrafficPredictionEngine;
  private cacheManager: CacheManager;
  private cacheService: CacheService;

  constructor(baseEngine: TrafficPredictionEngine, cacheService: CacheService) {
    this.baseEngine = baseEngine;
    this.cacheService = cacheService;
    this.cacheManager = new CacheManager(cacheService);
  }

  /**
   * Estimate travel time with caching
   */
  async estimateTravel(
    origin: Location,
    destination: Location,
    departureTime: Date
  ): Promise<TravelEstimate> {
    // Generate cache key
    const cacheKey = CacheKeyGenerator.estimateKey(origin, destination, departureTime);
    
    // Use cache manager with fallback
    return await this.cacheManager.getWithFallback(
      cacheKey,
      () => this.baseEngine.estimateTravel(origin, destination, departureTime),
      this.calculateEstimateTTL(departureTime)
    );
  }

  /**
   * Get zone conditions with caching
   */
  async getZoneConditions(zoneId: string, timeWindow: TimeRange): Promise<ZoneTrafficStatus> {
    // Generate cache key
    const cacheKey = CacheKeyGenerator.zoneKey(zoneId, new Date());
    
    // Use cache manager with fallback
    return await this.cacheManager.getWithFallback(
      cacheKey,
      () => this.baseEngine.getZoneConditions(zoneId, timeWindow),
      this.calculateZoneTTL(zoneId)
    );
  }

  /**
   * Predict congestion with caching
   */
  async predictCongestion(
    intersection: string,
    timeRange: TimeRange
  ): Promise<CongestionLevel> {
    // Generate cache key for intersection prediction
    const cacheKey = `congestion:${intersection}:${timeRange.startTime}-${timeRange.endTime}`;
    
    // Check cache first
    const cached = await this.getCachedCongestion(cacheKey);
    if (cached !== null) {
      return cached;
    }

    // Calculate using base engine
    const result = await this.baseEngine.predictCongestion(intersection, timeRange);
    
    // Cache result with appropriate TTL
    await this.setCachedCongestion(cacheKey, result, this.calculateCongestionTTL(intersection));
    
    return result;
  }

  /**
   * Calculate TTL for travel estimates based on departure time
   */
  private calculateEstimateTTL(departureTime: Date): number {
    const now = new Date();
    const timeDiff = departureTime.getTime() - now.getTime();
    
    // Very short TTL for immediate departures
    if (timeDiff < 15 * 60 * 1000) { // Less than 15 minutes
      return 60; // 1 minute
    }
    
    // Short TTL for near-term departures
    if (timeDiff < 60 * 60 * 1000) { // Less than 1 hour
      return 180; // 3 minutes
    }
    
    // Medium TTL for future departures
    if (timeDiff < 4 * 60 * 60 * 1000) { // Less than 4 hours
      return 600; // 10 minutes
    }
    
    // Longer TTL for far future departures
    return 1800; // 30 minutes
  }

  /**
   * Calculate TTL for zone conditions based on zone characteristics
   */
  private calculateZoneTTL(zoneId: string): number {
    // High-traffic zones need more frequent updates
    const highTrafficZones = ['1', '2', '3', '8']; // Central business zones
    
    if (highTrafficZones.includes(zoneId)) {
      return 120; // 2 minutes
    }
    
    // Residential zones are more stable
    const residentialZones = ['4', '5', '7', '9', '10'];
    if (residentialZones.includes(zoneId)) {
      return 600; // 10 minutes
    }
    
    // Default TTL for other zones
    return 300; // 5 minutes
  }

  /**
   * Calculate TTL for congestion predictions
   */
  private calculateCongestionTTL(intersection: string): number {
    // Known problem intersections change more frequently
    const problemIntersections = ['Ajni Square', 'Medical Square', 'Variety Square'];
    
    if (problemIntersections.includes(intersection)) {
      return 180; // 3 minutes
    }
    
    // Other intersections are more stable
    return 600; // 10 minutes
  }

  /**
   * Get cached congestion level
   */
  private async getCachedCongestion(key: string): Promise<CongestionLevel | null> {
    try {
      // Using a simple string cache for congestion levels
      const cached = await this.cacheService.getRoute(key); // Reusing route cache method
      return cached ? (cached as any).congestionLevel : null;
    } catch (error) {
      console.error('Error getting cached congestion:', error);
      return null;
    }
  }

  /**
   * Set cached congestion level
   */
  private async setCachedCongestion(key: string, level: CongestionLevel, ttl: number): Promise<void> {
    try {
      // Store as a simple object
      const cacheData = { congestionLevel: level };
      await this.cacheService.setRoute(key, cacheData as any, ttl);
    } catch (error) {
      console.error('Error setting cached congestion:', error);
    }
  }

  /**
   * Invalidate cache for traffic condition updates
   */
  async invalidateTrafficConditions(affectedZones: string[]): Promise<void> {
    for (const zone of affectedZones) {
      await this.cacheService.invalidateZone(zone);
    }
  }

  /**
   * Invalidate cache for weather updates
   */
  async invalidateWeatherCache(): Promise<void> {
    // Weather affects all estimates, so invalidate all estimate caches
    await this.cacheService.invalidatePattern('estimate:*');
  }

  /**
   * Invalidate cache for construction updates
   */
  async invalidateConstructionCache(affectedZones: string[]): Promise<void> {
    for (const zone of affectedZones) {
      // Invalidate both estimates and zone conditions
      await this.cacheService.invalidatePattern(`estimate:*${zone}*`);
      await this.cacheService.invalidatePattern(`zone:${zone}*`);
    }
  }

  /**
   * Warm up cache with common predictions
   */
  async warmUpPredictions(): Promise<void> {
    const commonLocations = this.getCommonLocations();
    const timeSlots = this.getCommonTimeSlots();
    
    const promises: Promise<any>[] = [];
    
    // Warm up travel estimates for common routes
    for (let i = 0; i < commonLocations.length; i++) {
      for (let j = i + 1; j < commonLocations.length; j++) {
        for (const timeSlot of timeSlots) {
          promises.push(
            this.estimateTravel(commonLocations[i], commonLocations[j], timeSlot)
              .catch(error => console.warn('Failed to warm up estimate:', error))
          );
        }
      }
    }
    
    // Warm up zone conditions
    const zones = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
    for (const zone of zones) {
      for (const timeSlot of timeSlots) {
        const timeRange = {
          startTime: timeSlot.toISOString(),
          endTime: new Date(timeSlot.getTime() + 60 * 60 * 1000).toISOString(), // 1 hour window
          daysOfWeek: [timeSlot.getDay()]
        };
        
        promises.push(
          this.getZoneConditions(zone, timeRange)
            .catch(error => console.warn('Failed to warm up zone conditions:', error))
        );
      }
    }
    
    await Promise.allSettled(promises);
    console.log('Traffic prediction cache warm-up completed');
  }

  /**
   * Get common locations for cache warming
   */
  private getCommonLocations(): Location[] {
    return [
      {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      },
      {
        latitude: 21.1520,
        longitude: 79.0850,
        address: 'Sitabuldi Market',
        ward: 'Sitabuldi',
        zone: '2',
        landmarks: ['Sitabuldi Market']
      },
      {
        latitude: 21.1400,
        longitude: 79.0900,
        address: 'Ajni Square',
        ward: 'Ajni',
        zone: '3',
        landmarks: ['Ajni Square']
      },
      {
        latitude: 21.1500,
        longitude: 79.0800,
        address: 'Medical Square',
        ward: 'Medical',
        zone: '4',
        landmarks: ['Medical Square']
      },
      {
        latitude: 21.1420,
        longitude: 79.0780,
        address: 'Dharampeth Market',
        ward: 'Dharampeth',
        zone: '4',
        landmarks: ['Dharampeth Market']
      }
    ];
  }

  /**
   * Get common time slots for cache warming
   */
  private getCommonTimeSlots(): Date[] {
    const now = new Date();
    const slots: Date[] = [];
    
    // Current time
    slots.push(new Date(now));
    
    // Peak hours
    const morningPeak = new Date(now);
    morningPeak.setHours(8, 30, 0, 0);
    slots.push(morningPeak);
    
    const eveningPeak = new Date(now);
    eveningPeak.setHours(18, 30, 0, 0);
    slots.push(eveningPeak);
    
    // Blinker mode
    const blinkerTime = new Date(now);
    blinkerTime.setHours(14, 30, 0, 0);
    slots.push(blinkerTime);
    
    // School hours
    const schoolMorning = new Date(now);
    schoolMorning.setHours(7, 30, 0, 0);
    slots.push(schoolMorning);
    
    const schoolAfternoon = new Date(now);
    schoolAfternoon.setHours(14, 0, 0, 0);
    slots.push(schoolAfternoon);
    
    return slots;
  }

  /**
   * Get cache statistics
   */
  async getCacheStats() {
    return await this.cacheService.getStats();
  }

  /**
   * Clear prediction caches
   */
  async clearCache(): Promise<void> {
    await this.cacheService.clearAll();
  }

  /**
   * Get base engine for direct access when needed
   */
  getBaseEngine(): TrafficPredictionEngine {
    return this.baseEngine;
  }
}

/**
 * Predictive cache preloader for traffic predictions
 */
export class PredictiveCachePreloader {
  private cachedEngine: CachedTrafficPredictionEngine;
  private preloadingActive = false;

  constructor(cachedEngine: CachedTrafficPredictionEngine) {
    this.cachedEngine = cachedEngine;
  }

  /**
   * Start predictive preloading based on usage patterns
   */
  async startPredictivePreloading(): Promise<void> {
    if (this.preloadingActive) {
      return;
    }

    this.preloadingActive = true;
    
    // Preload predictions for next few hours
    await this.preloadUpcomingPredictions();
    
    // Schedule periodic preloading
    setInterval(async () => {
      if (this.preloadingActive) {
        await this.preloadUpcomingPredictions();
      }
    }, 15 * 60 * 1000); // Every 15 minutes
  }

  /**
   * Stop predictive preloading
   */
  stopPredictivePreloading(): void {
    this.preloadingActive = false;
  }

  /**
   * Preload predictions for upcoming time periods
   */
  private async preloadUpcomingPredictions(): Promise<void> {
    const now = new Date();
    const locations = this.getHighTrafficLocations();
    
    // Preload for next 2 hours in 30-minute intervals
    for (let i = 0; i < 4; i++) {
      const futureTime = new Date(now.getTime() + (i * 30 * 60 * 1000));
      
      // Skip if it's not a likely travel time
      if (!this.isLikelyTravelTime(futureTime)) {
        continue;
      }
      
      // Preload estimates for high-traffic location pairs
      const promises: Promise<any>[] = [];
      
      for (let j = 0; j < locations.length; j++) {
        for (let k = j + 1; k < locations.length; k++) {
          promises.push(
            this.cachedEngine.estimateTravel(locations[j], locations[k], futureTime)
              .catch(error => console.warn('Preload failed:', error))
          );
        }
      }
      
      await Promise.allSettled(promises);
    }
  }

  /**
   * Get high-traffic locations for preloading
   */
  private getHighTrafficLocations(): Location[] {
    return [
      {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      },
      {
        latitude: 21.1520,
        longitude: 79.0850,
        address: 'Sitabuldi Market',
        ward: 'Sitabuldi',
        zone: '2',
        landmarks: ['Sitabuldi Market']
      },
      {
        latitude: 21.1400,
        longitude: 79.0900,
        address: 'Ajni Square',
        ward: 'Ajni',
        zone: '3',
        landmarks: ['Ajni Square']
      }
    ];
  }

  /**
   * Check if time is likely to have travel requests
   */
  private isLikelyTravelTime(time: Date): boolean {
    const hour = time.getHours();
    const day = time.getDay();
    
    // Skip late night hours
    if (hour < 6 || hour > 23) {
      return false;
    }
    
    // Weekend patterns are different
    if (day === 0 || day === 6) {
      return hour >= 9 && hour <= 21;
    }
    
    // Weekday patterns
    return true;
  }
}

/**
 * Cache performance monitor for traffic predictions
 */
export class CachePerformanceMonitor {
  private cachedEngine: CachedTrafficPredictionEngine;
  private metrics: CacheMetrics = {
    totalRequests: 0,
    cacheHits: 0,
    cacheMisses: 0,
    averageResponseTime: 0,
    lastResetTime: new Date()
  };

  constructor(cachedEngine: CachedTrafficPredictionEngine) {
    this.cachedEngine = cachedEngine;
  }

  /**
   * Record cache hit
   */
  recordHit(responseTime: number): void {
    this.metrics.totalRequests++;
    this.metrics.cacheHits++;
    this.updateAverageResponseTime(responseTime);
  }

  /**
   * Record cache miss
   */
  recordMiss(responseTime: number): void {
    this.metrics.totalRequests++;
    this.metrics.cacheMisses++;
    this.updateAverageResponseTime(responseTime);
  }

  /**
   * Get current metrics
   */
  getMetrics(): CacheMetrics {
    const hitRate = this.metrics.totalRequests > 0 
      ? this.metrics.cacheHits / this.metrics.totalRequests 
      : 0;
    
    return {
      ...this.metrics,
      hitRate,
      missRate: 1 - hitRate
    };
  }

  /**
   * Reset metrics
   */
  resetMetrics(): void {
    this.metrics = {
      totalRequests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      averageResponseTime: 0,
      lastResetTime: new Date()
    };
  }

  /**
   * Update average response time
   */
  private updateAverageResponseTime(responseTime: number): void {
    const currentAvg = this.metrics.averageResponseTime;
    const totalRequests = this.metrics.totalRequests;
    
    this.metrics.averageResponseTime = 
      ((currentAvg * (totalRequests - 1)) + responseTime) / totalRequests;
  }

  /**
   * Get performance report
   */
  async getPerformanceReport(): Promise<PerformanceReport> {
    const metrics = this.getMetrics();
    const cacheStats = await this.cachedEngine.getCacheStats();
    
    return {
      cacheMetrics: metrics,
      cacheStats,
      recommendations: this.generateRecommendations(metrics, cacheStats)
    };
  }

  /**
   * Generate performance recommendations
   */
  private generateRecommendations(metrics: CacheMetrics, stats: any): string[] {
    const recommendations: string[] = [];
    
    if (metrics.hitRate && metrics.hitRate < 0.7) {
      recommendations.push('Consider increasing cache TTL or improving cache key strategy');
    }
    
    if (metrics.averageResponseTime > 100) {
      recommendations.push('Consider optimizing cache lookup performance');
    }
    
    if (stats.totalKeys > 10000) {
      recommendations.push('Consider implementing cache size limits or more aggressive cleanup');
    }
    
    return recommendations;
  }
}

/**
 * Cache metrics interface
 */
interface CacheMetrics {
  totalRequests: number;
  cacheHits: number;
  cacheMisses: number;
  averageResponseTime: number;
  lastResetTime: Date;
  hitRate?: number;
  missRate?: number;
}

/**
 * Performance report interface
 */
interface PerformanceReport {
  cacheMetrics: CacheMetrics;
  cacheStats: any;
  recommendations: string[];
}