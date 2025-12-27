import { Location, Route, TravelEstimate } from '../models';
import { ZoneTrafficStatus } from './TrafficPredictionEngine';

/**
 * Cache service interface for traffic data caching
 */
export interface CacheService {
  /**
   * Get cached route calculation
   */
  getRoute(key: string): Promise<Route | null>;

  /**
   * Cache route calculation
   */
  setRoute(key: string, route: Route, ttlSeconds?: number): Promise<void>;

  /**
   * Get cached travel estimate
   */
  getTravelEstimate(key: string): Promise<TravelEstimate | null>;

  /**
   * Cache travel estimate
   */
  setTravelEstimate(key: string, estimate: TravelEstimate, ttlSeconds?: number): Promise<void>;

  /**
   * Get cached zone traffic status
   */
  getZoneStatus(zoneId: string): Promise<ZoneTrafficStatus | null>;

  /**
   * Cache zone traffic status
   */
  setZoneStatus(zoneId: string, status: ZoneTrafficStatus, ttlSeconds?: number): Promise<void>;

  /**
   * Invalidate cache by pattern
   */
  invalidatePattern(pattern: string): Promise<void>;

  /**
   * Invalidate zone-specific cache
   */
  invalidateZone(zoneId: string): Promise<void>;

  /**
   * Clear all cache
   */
  clearAll(): Promise<void>;

  /**
   * Get cache statistics
   */
  getStats(): Promise<CacheStats>;
}

/**
 * Cache statistics
 */
export interface CacheStats {
  totalKeys: number;
  hitRate: number;
  missRate: number;
  memoryUsage: number;
}

/**
 * In-memory cache implementation for development/testing
 */
export class InMemoryCacheService implements CacheService {
  private cache = new Map<string, CacheEntry>();
  private stats = {
    hits: 0,
    misses: 0
  };

  async getRoute(key: string): Promise<Route | null> {
    const entry = this.cache.get(key);
    if (entry && !this.isExpired(entry)) {
      this.stats.hits++;
      return entry.value as Route;
    }
    
    if (entry) {
      this.cache.delete(key);
    }
    this.stats.misses++;
    return null;
  }

  async setRoute(key: string, route: Route, ttlSeconds = 300): Promise<void> {
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.cache.set(key, {
      value: route,
      expiresAt,
      type: 'route'
    });
  }

  async getTravelEstimate(key: string): Promise<TravelEstimate | null> {
    const entry = this.cache.get(key);
    if (entry && !this.isExpired(entry)) {
      this.stats.hits++;
      return entry.value as TravelEstimate;
    }
    
    if (entry) {
      this.cache.delete(key);
    }
    this.stats.misses++;
    return null;
  }

  async setTravelEstimate(key: string, estimate: TravelEstimate, ttlSeconds = 180): Promise<void> {
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.cache.set(key, {
      value: estimate,
      expiresAt,
      type: 'estimate'
    });
  }

  async getZoneStatus(zoneId: string): Promise<ZoneTrafficStatus | null> {
    const key = `zone:${zoneId}`;
    const entry = this.cache.get(key);
    if (entry && !this.isExpired(entry)) {
      this.stats.hits++;
      return entry.value as ZoneTrafficStatus;
    }
    
    if (entry) {
      this.cache.delete(key);
    }
    this.stats.misses++;
    return null;
  }

  async setZoneStatus(zoneId: string, status: ZoneTrafficStatus, ttlSeconds = 120): Promise<void> {
    const key = `zone:${zoneId}`;
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.cache.set(key, {
      value: status,
      expiresAt,
      type: 'zone'
    });
  }

  async invalidatePattern(pattern: string): Promise<void> {
    const regex = new RegExp(pattern.replace('*', '.*'));
    const keysToDelete: string[] = [];
    
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
  }

  async invalidateZone(zoneId: string): Promise<void> {
    await this.invalidatePattern(`*zone:${zoneId}*`);
    await this.invalidatePattern(`*${zoneId}*`);
  }

  async clearAll(): Promise<void> {
    this.cache.clear();
    this.stats.hits = 0;
    this.stats.misses = 0;
  }

  async getStats(): Promise<CacheStats> {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? this.stats.hits / totalRequests : 0;
    const missRate = totalRequests > 0 ? this.stats.misses / totalRequests : 0;
    
    return {
      totalKeys: this.cache.size,
      hitRate,
      missRate,
      memoryUsage: this.estimateMemoryUsage()
    };
  }

  private isExpired(entry: CacheEntry): boolean {
    return Date.now() > entry.expiresAt;
  }

  private estimateMemoryUsage(): number {
    // Rough estimation of memory usage in bytes
    let size = 0;
    for (const [key, entry] of this.cache.entries()) {
      size += key.length * 2; // UTF-16 characters
      size += JSON.stringify(entry.value).length * 2;
      size += 24; // Overhead for entry object
    }
    return size;
  }

  /**
   * Cleanup expired entries
   */
  cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.cache.delete(key));
  }
}

/**
 * Redis cache implementation for production
 */
export class RedisCacheService implements CacheService {
  private client: any; // Redis client type would be imported from redis package
  private keyPrefix: string;

  constructor(redisClient: any, keyPrefix = 'nagpur_traffic:') {
    this.client = redisClient;
    this.keyPrefix = keyPrefix;
  }

  async getRoute(key: string): Promise<Route | null> {
    try {
      const data = await this.client.get(this.prefixKey(key));
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async setRoute(key: string, route: Route, ttlSeconds = 300): Promise<void> {
    try {
      const prefixedKey = this.prefixKey(key);
      await this.client.setex(prefixedKey, ttlSeconds, JSON.stringify(route));
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async getTravelEstimate(key: string): Promise<TravelEstimate | null> {
    try {
      const data = await this.client.get(this.prefixKey(key));
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async setTravelEstimate(key: string, estimate: TravelEstimate, ttlSeconds = 180): Promise<void> {
    try {
      const prefixedKey = this.prefixKey(key);
      await this.client.setex(prefixedKey, ttlSeconds, JSON.stringify(estimate));
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async getZoneStatus(zoneId: string): Promise<ZoneTrafficStatus | null> {
    try {
      const key = this.prefixKey(`zone:${zoneId}`);
      const data = await this.client.get(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async setZoneStatus(zoneId: string, status: ZoneTrafficStatus, ttlSeconds = 120): Promise<void> {
    try {
      const key = this.prefixKey(`zone:${zoneId}`);
      await this.client.setex(key, ttlSeconds, JSON.stringify(status));
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const prefixedPattern = this.prefixKey(pattern);
      const keys = await this.client.keys(prefixedPattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      console.error('Redis invalidate error:', error);
    }
  }

  async invalidateZone(zoneId: string): Promise<void> {
    await this.invalidatePattern(`*zone:${zoneId}*`);
    await this.invalidatePattern(`*${zoneId}*`);
  }

  async clearAll(): Promise<void> {
    try {
      const keys = await this.client.keys(this.prefixKey('*'));
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (error) {
      console.error('Redis clear error:', error);
    }
  }

  async getStats(): Promise<CacheStats> {
    try {
      const info = await this.client.info('memory');
      const keyCount = await this.client.dbsize();
      
      // Parse memory info (simplified)
      const memoryMatch = info.match(/used_memory:(\d+)/);
      const memoryUsage = memoryMatch ? parseInt(memoryMatch[1]) : 0;
      
      return {
        totalKeys: keyCount,
        hitRate: 0, // Would need to track this separately
        missRate: 0, // Would need to track this separately
        memoryUsage
      };
    } catch (error) {
      console.error('Redis stats error:', error);
      return {
        totalKeys: 0,
        hitRate: 0,
        missRate: 0,
        memoryUsage: 0
      };
    }
  }

  private prefixKey(key: string): string {
    return `${this.keyPrefix}${key}`;
  }
}

/**
 * Cache entry model
 */
interface CacheEntry {
  value: any;
  expiresAt: number;
  type: 'route' | 'estimate' | 'zone';
}

/**
 * Cache key generator utility
 */
export class CacheKeyGenerator {
  /**
   * Generate cache key for route calculation
   */
  static routeKey(origin: Location, destination: Location, departureTime: Date): string {
    const timeSlot = Math.floor(departureTime.getTime() / (5 * 60 * 1000)); // 5-minute slots
    return `route:${origin.latitude.toFixed(4)},${origin.longitude.toFixed(4)}:${destination.latitude.toFixed(4)},${destination.longitude.toFixed(4)}:${timeSlot}`;
  }

  /**
   * Generate cache key for travel estimate
   */
  static estimateKey(origin: Location, destination: Location, departureTime: Date): string {
    const timeSlot = Math.floor(departureTime.getTime() / (5 * 60 * 1000)); // 5-minute slots
    return `estimate:${origin.zone}:${destination.zone}:${timeSlot}`;
  }

  /**
   * Generate cache key for zone status
   */
  static zoneKey(zoneId: string, timeWindow?: Date): string {
    if (timeWindow) {
      const timeSlot = Math.floor(timeWindow.getTime() / (10 * 60 * 1000)); // 10-minute slots
      return `zone:${zoneId}:${timeSlot}`;
    }
    return `zone:${zoneId}`;
  }

  /**
   * Generate cache key for geographic partition
   */
  static geoPartitionKey(zone: string, subZone?: string): string {
    return subZone ? `geo:${zone}:${subZone}` : `geo:${zone}`;
  }
}

/**
 * Cache manager with intelligent invalidation
 */
export class CacheManager {
  private cacheService: CacheService;
  private invalidationRules: Map<string, InvalidationRule[]> = new Map();

  constructor(cacheService: CacheService) {
    this.cacheService = cacheService;
    this.setupInvalidationRules();
  }

  /**
   * Get cached data with fallback
   */
  async getWithFallback<T>(
    key: string,
    fallbackFn: () => Promise<T>,
    ttlSeconds?: number
  ): Promise<T> {
    // Try cache first
    let cached: T | null = null;
    
    if (key.startsWith('route:')) {
      cached = await this.cacheService.getRoute(key) as T;
    } else if (key.startsWith('estimate:')) {
      cached = await this.cacheService.getTravelEstimate(key) as T;
    } else if (key.startsWith('zone:')) {
      cached = await this.cacheService.getZoneStatus(key.split(':')[1]) as T;
    }

    if (cached) {
      return cached;
    }

    // Fallback to computation
    const result = await fallbackFn();
    
    // Cache the result
    if (key.startsWith('route:')) {
      await this.cacheService.setRoute(key, result as Route, ttlSeconds);
    } else if (key.startsWith('estimate:')) {
      await this.cacheService.setTravelEstimate(key, result as TravelEstimate, ttlSeconds);
    } else if (key.startsWith('zone:')) {
      const zoneId = key.split(':')[1];
      await this.cacheService.setZoneStatus(zoneId, result as ZoneTrafficStatus, ttlSeconds);
    }

    return result;
  }

  /**
   * Invalidate cache based on real-time data updates
   */
  async invalidateForUpdate(updateType: UpdateType, affectedZones: string[]): Promise<void> {
    const rules = this.invalidationRules.get(updateType) || [];
    
    for (const rule of rules) {
      for (const zone of affectedZones) {
        const pattern = rule.pattern.replace('{zone}', zone);
        await this.cacheService.invalidatePattern(pattern);
      }
    }
  }

  /**
   * Setup intelligent invalidation rules
   */
  private setupInvalidationRules(): void {
    // Traffic condition updates invalidate zone and route caches
    this.invalidationRules.set(UpdateType.TRAFFIC_CONDITIONS, [
      { pattern: 'zone:{zone}*', ttl: 0 },
      { pattern: 'route:*{zone}*', ttl: 0 },
      { pattern: 'estimate:*{zone}*', ttl: 0 }
    ]);

    // Construction updates invalidate affected area caches
    this.invalidationRules.set(UpdateType.CONSTRUCTION, [
      { pattern: 'route:*{zone}*', ttl: 0 },
      { pattern: 'estimate:*{zone}*', ttl: 0 }
    ]);

    // Weather updates invalidate all route calculations
    this.invalidationRules.set(UpdateType.WEATHER, [
      { pattern: 'route:*', ttl: 0 },
      { pattern: 'estimate:*', ttl: 0 }
    ]);

    // Event updates invalidate affected zones
    this.invalidationRules.set(UpdateType.EVENTS, [
      { pattern: 'zone:{zone}*', ttl: 0 },
      { pattern: 'route:*{zone}*', ttl: 0 }
    ]);
  }

  /**
   * Get cache service instance
   */
  getCacheService(): CacheService {
    return this.cacheService;
  }
}

/**
 * Update types for cache invalidation
 */
export enum UpdateType {
  TRAFFIC_CONDITIONS = 'traffic_conditions',
  CONSTRUCTION = 'construction',
  WEATHER = 'weather',
  EVENTS = 'events',
  ENFORCEMENT = 'enforcement'
}

/**
 * Cache invalidation rule
 */
interface InvalidationRule {
  pattern: string;
  ttl: number;
}