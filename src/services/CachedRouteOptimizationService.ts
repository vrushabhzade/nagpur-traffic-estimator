import { 
  RouteOptimizationService, 
  RouteRequest, 
  RouteResponse, 
  LocalConstraints,
  NagpurRouteOptimizationService 
} from './RouteOptimizationService';
import { Route } from '../models';
import { CacheService, CacheKeyGenerator, CacheManager } from './CacheService';

/**
 * Cached wrapper for RouteOptimizationService with intelligent caching strategies
 */
export class CachedRouteOptimizationService implements RouteOptimizationService {
  private baseService: RouteOptimizationService;
  private cacheManager: CacheManager;
  private cacheService: CacheService;

  constructor(baseService: RouteOptimizationService, cacheService: CacheService) {
    this.baseService = baseService;
    this.cacheService = cacheService;
    this.cacheManager = new CacheManager(cacheService);
  }

  /**
   * Calculate optimal route with caching
   */
  async calculateOptimalRoute(request: RouteRequest): Promise<RouteResponse> {
    // Generate cache key based on request parameters
    const cacheKey = this.generateRouteRequestKey(request);
    
    // Try to get from cache first
    const cached = await this.cacheService.getRoute(cacheKey);
    if (cached) {
      return {
        primaryRoute: cached,
        alternativeRoutes: [], // Alternative routes would need separate caching
        metadata: {
          calculationTime: 1, // Cached response is fast
          dataSources: ['cache'],
          confidenceLevel: 0.95, // High confidence for cached results
          factorsConsidered: ['cached_calculation']
        }
      };
    }

    // Calculate using base service
    const result = await this.baseService.calculateOptimalRoute(request);
    
    // Cache the primary route with appropriate TTL
    const ttl = this.calculateCacheTTL(request);
    await this.cacheService.setRoute(cacheKey, result.primaryRoute, ttl);
    
    // Cache alternative routes separately if needed
    for (let i = 0; i < result.alternativeRoutes.length; i++) {
      const altKey = `${cacheKey}:alt:${i}`;
      await this.cacheService.setRoute(altKey, result.alternativeRoutes[i], ttl);
    }

    return result;
  }

  /**
   * Apply local constraints with caching
   */
  async applyLocalConstraints(route: Route, constraints: LocalConstraints): Promise<Route> {
    // Generate cache key for constrained route
    const cacheKey = this.generateConstraintsKey(route, constraints);
    
    // Check cache
    const cached = await this.cacheService.getRoute(cacheKey);
    if (cached) {
      return cached;
    }

    // Apply constraints using base service
    const result = await this.baseService.applyLocalConstraints(route, constraints);
    
    // Cache result with shorter TTL since constraints can change frequently
    await this.cacheService.setRoute(cacheKey, result, 180); // 3 minutes
    
    return result;
  }

  /**
   * Find alternative routes with caching
   */
  async findAlternateRoutes(primary: Route, count: number): Promise<Route[]> {
    // Generate cache key for alternatives
    const cacheKey = this.generateAlternativesKey(primary, count);
    
    // For alternatives, we'll cache each route separately
    const alternatives: Route[] = [];
    
    for (let i = 0; i < count; i++) {
      const altKey = `${cacheKey}:${i}`;
      const cached = await this.cacheService.getRoute(altKey);
      if (cached) {
        alternatives.push(cached);
      }
    }
    
    // If we have all alternatives cached, return them
    if (alternatives.length === count) {
      return alternatives;
    }

    // Otherwise, calculate using base service
    const result = await this.baseService.findAlternateRoutes(primary, count);
    
    // Cache each alternative route
    for (let i = 0; i < result.length; i++) {
      const altKey = `${cacheKey}:${i}`;
      await this.cacheService.setRoute(altKey, result[i], 300); // 5 minutes
    }

    return result;
  }

  /**
   * Generate cache key for route request
   */
  private generateRouteRequestKey(request: RouteRequest): string {
    const { origin, destination, departureTime, preferences } = request;
    
    // Round departure time to 5-minute intervals for better cache hits
    const roundedTime = new Date(Math.floor(departureTime.getTime() / (5 * 60 * 1000)) * 5 * 60 * 1000);
    
    // Create a hash of preferences to include in key
    const prefsHash = this.hashPreferences(preferences);
    
    return CacheKeyGenerator.routeKey(origin, destination, roundedTime) + `:${prefsHash}`;
  }

  /**
   * Generate cache key for constraints application
   */
  private generateConstraintsKey(route: Route, constraints: LocalConstraints): string {
    const routeHash = this.hashRoute(route);
    const constraintsHash = this.hashConstraints(constraints);
    return `constraints:${routeHash}:${constraintsHash}`;
  }

  /**
   * Generate cache key for alternative routes
   */
  private generateAlternativesKey(primary: Route, count: number): string {
    const routeHash = this.hashRoute(primary);
    return `alternatives:${routeHash}:${count}`;
  }

  /**
   * Calculate appropriate cache TTL based on request characteristics
   */
  private calculateCacheTTL(request: RouteRequest): number {
    const now = new Date();
    const departureTime = request.departureTime;
    
    // Shorter TTL for routes requested for immediate departure
    const timeDiff = departureTime.getTime() - now.getTime();
    if (timeDiff < 30 * 60 * 1000) { // Less than 30 minutes
      return 120; // 2 minutes
    }
    
    // Shorter TTL during peak hours (more dynamic conditions)
    const hour = departureTime.getHours();
    if ((hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 20)) {
      return 180; // 3 minutes
    }
    
    // Longer TTL for off-peak hours
    return 600; // 10 minutes
  }

  /**
   * Hash user preferences for cache key
   */
  private hashPreferences(preferences: any): string {
    const key = JSON.stringify(preferences);
    return this.simpleHash(key);
  }

  /**
   * Hash route for cache key
   */
  private hashRoute(route: Route): string {
    const key = `${route.waypoints.length}:${route.distance}:${route.riskLevel}`;
    return this.simpleHash(key);
  }

  /**
   * Hash constraints for cache key
   */
  private hashConstraints(constraints: LocalConstraints): string {
    const key = JSON.stringify(constraints);
    return this.simpleHash(key);
  }

  /**
   * Simple hash function for cache keys
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Invalidate cache for specific zones
   */
  async invalidateZoneCache(zoneIds: string[]): Promise<void> {
    for (const zoneId of zoneIds) {
      await this.cacheService.invalidateZone(zoneId);
    }
  }

  /**
   * Warm up cache with common routes
   */
  async warmUpCache(commonRoutes: RouteRequest[]): Promise<void> {
    const promises = commonRoutes.map(async (request) => {
      try {
        await this.calculateOptimalRoute(request);
      } catch (error) {
        console.warn('Failed to warm up cache for route:', error);
      }
    });
    
    await Promise.allSettled(promises);
  }

  /**
   * Get cache statistics
   */
  async getCacheStats() {
    return await this.cacheService.getStats();
  }

  /**
   * Clear all route caches
   */
  async clearCache(): Promise<void> {
    await this.cacheService.clearAll();
  }
}

/**
 * Geographic cache partitioning service
 */
export class GeographicCachePartitioner {
  private cacheService: CacheService;
  private zonePartitions: Map<string, string[]> = new Map();

  constructor(cacheService: CacheService) {
    this.cacheService = cacheService;
    this.initializeZonePartitions();
  }

  /**
   * Initialize zone-based cache partitions
   */
  private initializeZonePartitions(): void {
    // Central business zones - high traffic, frequent updates
    this.zonePartitions.set('central', ['1', '2', '3']); // Sitabuldi, Dhantoli, Dharampeth
    
    // Residential zones - moderate traffic, less frequent updates
    this.zonePartitions.set('residential', ['4', '5', '7', '9', '10']); // Hanuman Nagar, Mangalwari, etc.
    
    // Commercial zones - mixed traffic patterns
    this.zonePartitions.set('commercial', ['6', '8']); // Lakadganj, Gandhibagh
    
    // Outer zones - light traffic, stable patterns
    this.zonePartitions.set('outer', ['11']); // Outer zones
  }

  /**
   * Get partition for a zone
   */
  getPartitionForZone(zoneId: string): string {
    for (const [partition, zones] of this.zonePartitions.entries()) {
      if (zones.includes(zoneId)) {
        return partition;
      }
    }
    return 'default';
  }

  /**
   * Invalidate entire partition
   */
  async invalidatePartition(partition: string): Promise<void> {
    const zones = this.zonePartitions.get(partition) || [];
    for (const zone of zones) {
      await this.cacheService.invalidateZone(zone);
    }
  }

  /**
   * Get partition-specific cache key
   */
  getPartitionedKey(baseKey: string, zoneId: string): string {
    const partition = this.getPartitionForZone(zoneId);
    return `${partition}:${baseKey}`;
  }

  /**
   * Set different TTL based on partition characteristics
   */
  getPartitionTTL(partition: string): number {
    const ttlMap: Record<string, number> = {
      'central': 120,     // 2 minutes - high volatility
      'commercial': 300,  // 5 minutes - moderate volatility
      'residential': 600, // 10 minutes - low volatility
      'outer': 900,      // 15 minutes - very stable
      'default': 300     // 5 minutes - default
    };
    
    return ttlMap[partition] || ttlMap['default'];
  }
}

/**
 * Cache warming service for preloading common routes
 */
export class CacheWarmingService {
  private cachedService: CachedRouteOptimizationService;
  private commonRoutes: RouteRequest[] = [];

  constructor(cachedService: CachedRouteOptimizationService) {
    this.cachedService = cachedService;
    this.initializeCommonRoutes();
  }

  /**
   * Initialize common routes for cache warming
   */
  private initializeCommonRoutes(): void {
    // Common routes would be loaded from analytics data
    // For now, we'll define some typical Nagpur routes
    
    const zeroMile = {
      latitude: 21.1458,
      longitude: 79.0882,
      address: 'Zero Mile Monument',
      ward: 'Central',
      zone: '1',
      landmarks: ['Zero Mile Monument']
    };

    const ajniSquare = {
      latitude: 21.1400,
      longitude: 79.0900,
      address: 'Ajni Square',
      ward: 'Ajni',
      zone: '3',
      landmarks: ['Ajni Square']
    };

    const sitabuldi = {
      latitude: 21.1520,
      longitude: 79.0850,
      address: 'Sitabuldi Market',
      ward: 'Sitabuldi',
      zone: '2',
      landmarks: ['Sitabuldi Market']
    };

    // Add common route patterns
    const basePreferences = {
      avoidSchoolZones: false,
      preferMainRoads: true,
      acceptLongerSaferRoutes: false,
      notificationSettings: {
        enableTrafficAlerts: true,
        enableSafetyWarnings: true,
        enableEnforcementNotifications: true,
        whatsappIntegration: true
      }
    };

    // Morning peak hour routes
    const morningTime = new Date();
    morningTime.setHours(8, 30, 0, 0);

    this.commonRoutes.push(
      {
        origin: zeroMile,
        destination: ajniSquare,
        departureTime: morningTime,
        preferences: basePreferences,
        avoidanceRules: []
      },
      {
        origin: sitabuldi,
        destination: zeroMile,
        departureTime: morningTime,
        preferences: basePreferences,
        avoidanceRules: []
      }
    );

    // Evening peak hour routes
    const eveningTime = new Date();
    eveningTime.setHours(18, 30, 0, 0);

    this.commonRoutes.push(
      {
        origin: ajniSquare,
        destination: zeroMile,
        departureTime: eveningTime,
        preferences: basePreferences,
        avoidanceRules: []
      },
      {
        origin: zeroMile,
        destination: sitabuldi,
        departureTime: eveningTime,
        preferences: basePreferences,
        avoidanceRules: []
      }
    );
  }

  /**
   * Warm up cache with common routes
   */
  async warmUp(): Promise<void> {
    console.log('Starting cache warm-up...');
    await this.cachedService.warmUpCache(this.commonRoutes);
    console.log('Cache warm-up completed');
  }

  /**
   * Schedule periodic cache warming
   */
  startPeriodicWarming(intervalMinutes = 30): NodeJS.Timeout {
    return setInterval(async () => {
      try {
        await this.warmUp();
      } catch (error) {
        console.error('Cache warming failed:', error);
      }
    }, intervalMinutes * 60 * 1000);
  }

  /**
   * Add route to common routes list
   */
  addCommonRoute(route: RouteRequest): void {
    this.commonRoutes.push(route);
  }

  /**
   * Get common routes
   */
  getCommonRoutes(): RouteRequest[] {
    return [...this.commonRoutes];
  }
}