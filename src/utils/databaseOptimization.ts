import { Location, TrafficPattern, TimeRange } from '../models';

/**
 * Database optimization utilities for traffic data storage and retrieval
 */

/**
 * Geographic indexing utilities for efficient spatial queries
 */
export class GeographicIndexing {
  /**
   * Create spatial index configuration for location-based queries
   */
  static createSpatialIndexConfig(): SpatialIndexConfig {
    return {
      // Primary spatial index for location queries
      locationIndex: {
        fields: ['latitude', 'longitude'],
        type: 'geospatial',
        options: {
          precision: 6, // 6 decimal places for ~1 meter precision
          indexType: '2dsphere' // MongoDB-style geospatial index
        }
      },
      
      // Zone-based index for administrative queries
      zoneIndex: {
        fields: ['zone', 'ward'],
        type: 'compound',
        options: {
          sparse: true // Only index documents with zone/ward data
        }
      },
      
      // Landmark-based index for search functionality
      landmarkIndex: {
        fields: ['landmarks'],
        type: 'text',
        options: {
          textIndexVersion: 3,
          defaultLanguage: 'english'
        }
      }
    };
  }

  /**
   * Generate optimized query for geographic bounds
   */
  static createBoundsQuery(bounds: GeographicBounds): GeographicQuery {
    return {
      type: 'bounds',
      query: {
        latitude: {
          $gte: bounds.southWest.latitude,
          $lte: bounds.northEast.latitude
        },
        longitude: {
          $gte: bounds.southWest.longitude,
          $lte: bounds.northEast.longitude
        }
      },
      indexHint: 'locationIndex'
    };
  }

  /**
   * Generate optimized query for zone-based retrieval
   */
  static createZoneQuery(zones: string[]): GeographicQuery {
    return {
      type: 'zone',
      query: {
        zone: { $in: zones }
      },
      indexHint: 'zoneIndex'
    };
  }

  /**
   * Generate optimized query for radius-based search
   */
  static createRadiusQuery(center: Location, radiusKm: number): GeographicQuery {
    return {
      type: 'radius',
      query: {
        location: {
          $geoWithin: {
            $centerSphere: [
              [center.longitude, center.latitude],
              radiusKm / 6371 // Convert km to radians (Earth radius = 6371 km)
            ]
          }
        }
      },
      indexHint: 'locationIndex'
    };
  }

  /**
   * Optimize location data for storage
   */
  static optimizeLocationForStorage(location: Location): OptimizedLocation {
    return {
      // Round coordinates to 6 decimal places (sufficient for traffic purposes)
      lat: Math.round(location.latitude * 1000000) / 1000000,
      lng: Math.round(location.longitude * 1000000) / 1000000,
      zone: location.zone,
      ward: location.ward,
      // Store landmarks as array for text indexing
      landmarks: location.landmarks || [],
      // Create compound key for efficient lookups
      zoneWard: `${location.zone}_${location.ward}`,
      // Create geohash for spatial partitioning
      geohash: this.generateGeohash(location.latitude, location.longitude, 8)
    };
  }

  /**
   * Generate geohash for spatial partitioning
   */
  private static generateGeohash(lat: number, lng: number, precision: number): string {
    // Simplified geohash implementation
    const base32 = '0123456789bcdefghjkmnpqrstuvwxyz';
    let latRange = [-90, 90];
    let lngRange = [-180, 180];
    let hash = '';
    let isEven = true;
    let bit = 0;
    let ch = 0;

    while (hash.length < precision) {
      if (isEven) {
        const mid = (lngRange[0] + lngRange[1]) / 2;
        if (lng >= mid) {
          ch |= (1 << (4 - bit));
          lngRange[0] = mid;
        } else {
          lngRange[1] = mid;
        }
      } else {
        const mid = (latRange[0] + latRange[1]) / 2;
        if (lat >= mid) {
          ch |= (1 << (4 - bit));
          latRange[0] = mid;
        } else {
          latRange[1] = mid;
        }
      }

      isEven = !isEven;
      bit++;

      if (bit === 5) {
        hash += base32[ch];
        bit = 0;
        ch = 0;
      }
    }

    return hash;
  }
}

/**
 * Time-series optimization for traffic pattern storage
 */
export class TimeSeriesOptimization {
  /**
   * Create time-series index configuration
   */
  static createTimeSeriesIndexConfig(): TimeSeriesIndexConfig {
    return {
      // Primary time-based index
      timeIndex: {
        fields: ['timestamp', 'zoneId'],
        type: 'compound',
        options: {
          expireAfterSeconds: 90 * 24 * 60 * 60, // 90 days retention
          partialFilterExpression: {
            timestamp: { $exists: true }
          }
        }
      },
      
      // Hour-based aggregation index
      hourlyIndex: {
        fields: ['hour', 'dayOfWeek', 'zoneId'],
        type: 'compound',
        options: {
          sparse: true
        }
      },
      
      // Pattern type index for efficient filtering
      patternTypeIndex: {
        fields: ['patternType', 'zoneId', 'timestamp'],
        type: 'compound',
        options: {}
      }
    };
  }

  /**
   * Optimize traffic pattern for time-series storage
   */
  static optimizeTrafficPatternForStorage(
    pattern: TrafficPattern,
    timestamp: Date
  ): OptimizedTrafficPattern {
    return {
      // Time-based fields for efficient querying
      timestamp: timestamp,
      hour: timestamp.getHours(),
      dayOfWeek: timestamp.getDay(),
      weekOfYear: this.getWeekOfYear(timestamp),
      
      // Zone information
      zoneId: pattern.zoneId,
      
      // Traffic metrics (compressed)
      avgSpeed: Math.round(pattern.averageSpeed * 10) / 10, // 1 decimal place
      congestion: this.compressCongestionLevel(pattern.congestionLevel),
      reliability: Math.round(pattern.reliability * 100) / 100, // 2 decimal places
      
      // Seasonal variation (compressed to percentage)
      seasonalVar: Math.round(pattern.seasonalVariation * 100),
      
      // Pattern type for efficient filtering
      patternType: this.determinePatternType(pattern, timestamp),
      
      // Metadata
      dataSource: 'traffic_sensor',
      quality: this.assessDataQuality(pattern)
    };
  }

  /**
   * Create efficient query for time-series data retrieval
   */
  static createTimeSeriesQuery(
    zoneId: string,
    timeRange: TimeRange,
    patternType?: string
  ): TimeSeriesQuery {
    const query: any = {
      zoneId: zoneId,
      timestamp: {
        $gte: new Date(timeRange.startTime),
        $lte: new Date(timeRange.endTime)
      }
    };

    if (patternType) {
      query.patternType = patternType;
    }

    return {
      query,
      indexHint: 'timeIndex',
      projection: {
        timestamp: 1,
        avgSpeed: 1,
        congestion: 1,
        reliability: 1,
        patternType: 1
      },
      sort: { timestamp: 1 }
    };
  }

  /**
   * Create aggregation pipeline for hourly traffic patterns
   */
  static createHourlyAggregationPipeline(zoneId: string, days: number): AggregationPipeline {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return {
      pipeline: [
        {
          $match: {
            zoneId: zoneId,
            timestamp: { $gte: startDate }
          }
        },
        {
          $group: {
            _id: {
              hour: '$hour',
              dayOfWeek: '$dayOfWeek'
            },
            avgSpeed: { $avg: '$avgSpeed' },
            avgCongestion: { $avg: '$congestion' },
            avgReliability: { $avg: '$reliability' },
            count: { $sum: 1 }
          }
        },
        {
          $sort: {
            '_id.dayOfWeek': 1,
            '_id.hour': 1
          }
        }
      ],
      indexHint: 'hourlyIndex'
    };
  }

  /**
   * Compress congestion level to integer for storage efficiency
   */
  private static compressCongestionLevel(level: any): number {
    const levelMap: Record<string, number> = {
      'FREE_FLOW': 0,
      'LIGHT': 1,
      'MODERATE': 2,
      'HEAVY': 3,
      'SEVERE': 4
    };
    return levelMap[level] || 2;
  }

  /**
   * Determine pattern type for efficient filtering
   */
  private static determinePatternType(pattern: TrafficPattern, timestamp: Date): string {
    const hour = timestamp.getHours();
    const dayOfWeek = timestamp.getDay();
    
    // Weekend pattern
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return 'weekend';
    }
    
    // Peak hour patterns
    if ((hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 20)) {
      return 'peak';
    }
    
    // School hour patterns
    if ((hour >= 7 && hour <= 8) || (hour >= 14 && hour <= 15)) {
      return 'school';
    }
    
    // Blinker mode
    if (hour >= 13 && hour <= 16) {
      return 'blinker';
    }
    
    return 'normal';
  }

  /**
   * Assess data quality for storage optimization
   */
  private static assessDataQuality(pattern: TrafficPattern): number {
    let quality = 1.0;
    
    // Reduce quality for unrealistic speeds
    if (pattern.averageSpeed < 5 || pattern.averageSpeed > 80) {
      quality *= 0.7;
    }
    
    // Reduce quality for low reliability
    if (pattern.reliability < 0.5) {
      quality *= 0.8;
    }
    
    return Math.round(quality * 100) / 100;
  }

  /**
   * Get week of year for seasonal analysis
   */
  private static getWeekOfYear(date: Date): number {
    const start = new Date(date.getFullYear(), 0, 1);
    const diff = date.getTime() - start.getTime();
    return Math.ceil(diff / (7 * 24 * 60 * 60 * 1000));
  }
}

/**
 * Zone-based query optimization
 */
export class ZoneBasedOptimization {
  /**
   * Create zone-based index configuration
   */
  static createZoneIndexConfig(): ZoneIndexConfig {
    return {
      // Primary zone index
      primaryZoneIndex: {
        fields: ['zoneId'],
        type: 'single',
        options: {
          unique: false,
          sparse: false
        }
      },
      
      // Compound zone-time index
      zoneTimeIndex: {
        fields: ['zoneId', 'timestamp'],
        type: 'compound',
        options: {
          background: true
        }
      },
      
      // Zone hierarchy index for administrative queries
      zoneHierarchyIndex: {
        fields: ['zoneId', 'wardId', 'subZoneId'],
        type: 'compound',
        options: {
          sparse: true
        }
      }
    };
  }

  /**
   * Optimize data retrieval by zone partitioning
   */
  static createZonePartitionStrategy(): ZonePartitionStrategy {
    return {
      // High-traffic zones get dedicated partitions
      highTrafficZones: ['1', '2', '3', '8'], // Central business zones
      
      // Medium-traffic zones share partitions
      mediumTrafficZones: ['4', '6'], // Commercial zones
      
      // Low-traffic zones share partitions
      lowTrafficZones: ['5', '7', '9', '10', '11'], // Residential zones
      
      // Partition configuration
      partitionConfig: {
        highTraffic: {
          maxDocumentsPerPartition: 100000,
          indexingStrategy: 'aggressive',
          cacheStrategy: 'hot'
        },
        mediumTraffic: {
          maxDocumentsPerPartition: 250000,
          indexingStrategy: 'moderate',
          cacheStrategy: 'warm'
        },
        lowTraffic: {
          maxDocumentsPerPartition: 500000,
          indexingStrategy: 'minimal',
          cacheStrategy: 'cold'
        }
      }
    };
  }

  /**
   * Generate optimized zone-based query
   */
  static createOptimizedZoneQuery(
    zones: string[],
    timeRange?: TimeRange,
    options?: QueryOptions
  ): OptimizedZoneQuery {
    const strategy = this.createZonePartitionStrategy();
    
    // Categorize zones by traffic level
    const highTrafficZones = zones.filter(z => strategy.highTrafficZones.includes(z));
    const mediumTrafficZones = zones.filter(z => strategy.mediumTrafficZones.includes(z));
    const lowTrafficZones = zones.filter(z => strategy.lowTrafficZones.includes(z));
    
    const queries: ZoneQuery[] = [];
    
    // Create separate queries for each traffic level
    if (highTrafficZones.length > 0) {
      queries.push({
        zones: highTrafficZones,
        partition: 'highTraffic',
        indexHint: 'zoneTimeIndex',
        priority: 'high'
      });
    }
    
    if (mediumTrafficZones.length > 0) {
      queries.push({
        zones: mediumTrafficZones,
        partition: 'mediumTraffic',
        indexHint: 'zoneTimeIndex',
        priority: 'medium'
      });
    }
    
    if (lowTrafficZones.length > 0) {
      queries.push({
        zones: lowTrafficZones,
        partition: 'lowTraffic',
        indexHint: 'primaryZoneIndex',
        priority: 'low'
      });
    }
    
    return {
      queries,
      timeRange,
      options: options || {},
      executionStrategy: 'parallel'
    };
  }

  /**
   * Create zone-based aggregation pipeline
   */
  static createZoneAggregationPipeline(
    zones: string[],
    aggregationType: 'hourly' | 'daily' | 'weekly'
  ): ZoneAggregationPipeline {
    const groupBy: any = { zoneId: '$zoneId' };
    
    switch (aggregationType) {
      case 'hourly':
        groupBy.hour = '$hour';
        groupBy.dayOfWeek = '$dayOfWeek';
        break;
      case 'daily':
        groupBy.date = { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } };
        break;
      case 'weekly':
        groupBy.week = '$weekOfYear';
        groupBy.year = { $year: '$timestamp' };
        break;
    }
    
    return {
      pipeline: [
        {
          $match: {
            zoneId: { $in: zones }
          }
        },
        {
          $group: {
            _id: groupBy,
            avgSpeed: { $avg: '$avgSpeed' },
            avgCongestion: { $avg: '$congestion' },
            maxCongestion: { $max: '$congestion' },
            minCongestion: { $min: '$congestion' },
            dataPoints: { $sum: 1 }
          }
        },
        {
          $sort: {
            '_id.zoneId': 1,
            '_id.hour': 1
          }
        }
      ],
      indexHint: 'zoneTimeIndex'
    };
  }
}

/**
 * Database performance monitoring
 */
export class DatabasePerformanceMonitor {
  /**
   * Create performance monitoring configuration
   */
  static createMonitoringConfig(): PerformanceMonitoringConfig {
    return {
      // Query performance thresholds
      queryThresholds: {
        slowQueryMs: 100,
        verySlowQueryMs: 1000,
        timeoutMs: 5000
      },
      
      // Index usage monitoring
      indexMonitoring: {
        trackUnusedIndexes: true,
        trackSlowIndexScans: true,
        indexEfficiencyThreshold: 0.8
      },
      
      // Storage monitoring
      storageMonitoring: {
        trackGrowthRate: true,
        compressionRatio: true,
        fragmentationLevel: true
      }
    };
  }

  /**
   * Generate database optimization recommendations
   */
  static generateOptimizationRecommendations(
    queryStats: QueryStatistics,
    indexStats: IndexStatistics
  ): OptimizationRecommendation[] {
    const recommendations: OptimizationRecommendation[] = [];
    
    // Check for slow queries
    if (queryStats.averageQueryTime > 100) {
      recommendations.push({
        type: 'query_optimization',
        priority: 'high',
        description: 'Average query time exceeds threshold',
        action: 'Review and optimize slow queries, consider adding indexes'
      });
    }
    
    // Check for unused indexes
    if (indexStats.unusedIndexes.length > 0) {
      recommendations.push({
        type: 'index_cleanup',
        priority: 'medium',
        description: `${indexStats.unusedIndexes.length} unused indexes found`,
        action: 'Remove unused indexes to improve write performance'
      });
    }
    
    // Check for missing indexes
    if (queryStats.fullTableScans > queryStats.totalQueries * 0.1) {
      recommendations.push({
        type: 'index_creation',
        priority: 'high',
        description: 'High number of full table scans detected',
        action: 'Create indexes for frequently queried fields'
      });
    }
    
    return recommendations;
  }
}

// Type definitions for database optimization

interface SpatialIndexConfig {
  locationIndex: IndexDefinition;
  zoneIndex: IndexDefinition;
  landmarkIndex: IndexDefinition;
}

interface IndexDefinition {
  fields: string[];
  type: string;
  options: any;
}

interface GeographicBounds {
  northEast: { latitude: number; longitude: number };
  southWest: { latitude: number; longitude: number };
}

interface GeographicQuery {
  type: string;
  query: any;
  indexHint: string;
}

interface OptimizedLocation {
  lat: number;
  lng: number;
  zone: string;
  ward: string;
  landmarks: string[];
  zoneWard: string;
  geohash: string;
}

interface TimeSeriesIndexConfig {
  timeIndex: IndexDefinition;
  hourlyIndex: IndexDefinition;
  patternTypeIndex: IndexDefinition;
}

interface OptimizedTrafficPattern {
  timestamp: Date;
  hour: number;
  dayOfWeek: number;
  weekOfYear: number;
  zoneId: string;
  avgSpeed: number;
  congestion: number;
  reliability: number;
  seasonalVar: number;
  patternType: string;
  dataSource: string;
  quality: number;
}

interface TimeSeriesQuery {
  query: any;
  indexHint: string;
  projection: any;
  sort: any;
}

interface AggregationPipeline {
  pipeline: any[];
  indexHint: string;
}

interface ZoneIndexConfig {
  primaryZoneIndex: IndexDefinition;
  zoneTimeIndex: IndexDefinition;
  zoneHierarchyIndex: IndexDefinition;
}

interface ZonePartitionStrategy {
  highTrafficZones: string[];
  mediumTrafficZones: string[];
  lowTrafficZones: string[];
  partitionConfig: any;
}

interface QueryOptions {
  limit?: number;
  skip?: number;
  sort?: any;
}

interface OptimizedZoneQuery {
  queries: ZoneQuery[];
  timeRange?: TimeRange;
  options: QueryOptions;
  executionStrategy: string;
}

interface ZoneQuery {
  zones: string[];
  partition: string;
  indexHint: string;
  priority: string;
}

interface ZoneAggregationPipeline {
  pipeline: any[];
  indexHint: string;
}

interface PerformanceMonitoringConfig {
  queryThresholds: any;
  indexMonitoring: any;
  storageMonitoring: any;
}

interface QueryStatistics {
  averageQueryTime: number;
  totalQueries: number;
  fullTableScans: number;
}

interface IndexStatistics {
  unusedIndexes: string[];
}

interface OptimizationRecommendation {
  type: string;
  priority: string;
  description: string;
  action: string;
}