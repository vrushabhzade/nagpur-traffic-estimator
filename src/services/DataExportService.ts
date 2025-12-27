import { TrafficAnalyticsEngine, WardAnalytics, NMTCountData, ConstructionImpactRecord } from './TrafficAnalyticsEngine';
import { Event, EventType } from '../models/Event';
import { TrafficPattern } from '../models/TrafficPattern';
import { Location } from '../models/Location';

/**
 * Data Export Service for structured data export and API endpoints
 */
export class DataExportService {
  private analyticsEngine: TrafficAnalyticsEngine;

  constructor(analyticsEngine: TrafficAnalyticsEngine) {
    this.analyticsEngine = analyticsEngine;
  }

  /**
   * Export traffic patterns segmented by wards
   */
  public exportWardSegmentedData(format: ExportFormat = ExportFormat.JSON): ExportResult {
    const wardAnalytics = this.analyticsEngine.getWardAnalytics();
    
    const segmentedData: WardSegmentedExport = {
      metadata: {
        exportDate: new Date(),
        totalWards: 145,
        dataWards: wardAnalytics.length,
        format,
        version: '1.0'
      },
      wards: wardAnalytics.map(ward => ({
        wardId: ward.wardId,
        zoneId: ward.zoneId,
        name: ward.name,
        trafficMetrics: {
          totalPatterns: ward.trafficSummary.totalPatterns,
          averageCongestion: ward.trafficSummary.averageCongestion,
          peakHours: ward.trafficSummary.peakHours,
          dataQuality: ward.dataQuality
        },
        nmtData: ward.nmtSummary ? {
          cyclists: ward.nmtSummary.totalCyclists,
          pedestrians: ward.nmtSummary.totalPedestrians,
          lastUpdated: ward.nmtSummary.lastUpdated
        } : null,
        constructionImpacts: ward.constructionImpacts
      }))
    };

    return {
      success: true,
      data: this.formatExportData(segmentedData, format),
      filename: `nagpur_ward_data_${new Date().toISOString().split('T')[0]}.${format.toLowerCase()}`,
      size: JSON.stringify(segmentedData).length
    };
  }

  /**
   * Create event correlation report for cultural events and traffic disruptions
   */
  public generateEventCorrelationReport(
    events: Event[],
    timeRange: { startDate: Date; endDate: Date }
  ): EventCorrelationReport {
    const culturalEvents = events.filter(event => 
      event.type === EventType.FESTIVAL || 
      event.type === EventType.SHOBHAYATRA
    );

    const trafficDisruptions = events.filter(event =>
      event.type === EventType.CONSTRUCTION ||
      event.type === EventType.ENFORCEMENT
    );

    const correlations = this.analyzeEventCorrelations(culturalEvents, trafficDisruptions);

    return {
      reportId: `correlation_${Date.now()}`,
      timeRange,
      summary: {
        totalEvents: events.length,
        culturalEvents: culturalEvents.length,
        trafficDisruptions: trafficDisruptions.length,
        correlatedPairs: correlations.length
      },
      culturalEvents: culturalEvents.map(event => ({
        id: event.id,
        type: event.type,
        name: this.getEventName(event),
        date: event.startTime,
        location: event.location,
        impactRadius: event.impactRadius,
        trafficImpact: {
          severity: event.trafficImpact.severity,
          expectedDelay: event.trafficImpact.expectedDelay,
          affectedRoutes: event.trafficImpact.affectedRoutes.length
        }
      })),
      trafficDisruptions: trafficDisruptions.map(event => ({
        id: event.id,
        type: event.type,
        location: event.location,
        duration: {
          start: event.startTime,
          end: event.endTime,
          durationDays: Math.ceil((event.endTime.getTime() - event.startTime.getTime()) / (1000 * 60 * 60 * 24))
        },
        severity: event.trafficImpact.severity
      })),
      correlations: correlations
    };
  }

  /**
   * Get API endpoint data for external system integration
   */
  public getAPIEndpointData(endpoint: APIEndpoint, parameters: APIParameters = {}): APIResponse {
    switch (endpoint) {
      case APIEndpoint.WARD_ANALYTICS:
        return this.getWardAnalyticsAPI(parameters);
      
      case APIEndpoint.TRAFFIC_PATTERNS:
        return this.getTrafficPatternsAPI(parameters);
      
      case APIEndpoint.NMT_DATA:
        return this.getNMTDataAPI(parameters);
      
      case APIEndpoint.EVENT_CORRELATION:
        return this.getEventCorrelationAPI(parameters);
      
      case APIEndpoint.CONSTRUCTION_IMPACTS:
        return this.getConstructionImpactsAPI(parameters);
      
      default:
        return {
          success: false,
          error: 'Unknown endpoint',
          data: null,
          timestamp: new Date()
        };
    }
  }

  /**
   * Export comprehensive dataset with all available data
   */
  public exportComprehensiveDataset(): ComprehensiveExport {
    const wardAnalytics = this.analyticsEngine.getWardAnalytics();
    
    return {
      metadata: {
        exportDate: new Date(),
        version: '1.0',
        description: 'Comprehensive Nagpur Traffic Dataset',
        coverage: {
          totalWards: 145,
          dataWards: wardAnalytics.length,
          zones: 11
        }
      },
      wardData: wardAnalytics,
      zoneAggregation: this.aggregateByZones(wardAnalytics),
      citywideSummary: this.generateCitywideSummary(wardAnalytics),
      dataQuality: this.assessOverallDataQuality(wardAnalytics)
    };
  }

  // Private helper methods
  private formatExportData(data: any, format: ExportFormat): string {
    switch (format) {
      case ExportFormat.JSON:
        return JSON.stringify(data, null, 2);
      
      case ExportFormat.CSV:
        return this.convertToCSV(data);
      
      case ExportFormat.XML:
        return this.convertToXML(data);
      
      default:
        return JSON.stringify(data);
    }
  }

  private convertToCSV(data: WardSegmentedExport): string {
    const headers = [
      'wardId', 'zoneId', 'name', 'totalPatterns', 'averageCongestion', 
      'peakHours', 'cyclists', 'pedestrians', 'constructionImpacts', 'dataQuality'
    ];
    
    const rows = data.wards.map(ward => [
      ward.wardId,
      ward.zoneId,
      ward.name,
      ward.trafficMetrics.totalPatterns,
      ward.trafficMetrics.averageCongestion.toFixed(3),
      ward.trafficMetrics.peakHours.join(';'),
      ward.nmtData?.cyclists || 0,
      ward.nmtData?.pedestrians || 0,
      ward.constructionImpacts,
      ward.trafficMetrics.dataQuality.toFixed(3)
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  }

  private convertToXML(data: WardSegmentedExport): string {
    // Simplified XML conversion
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<nagpur_traffic_data>\n';
    xml += `  <metadata>\n`;
    xml += `    <export_date>${data.metadata.exportDate.toISOString()}</export_date>\n`;
    xml += `    <total_wards>${data.metadata.totalWards}</total_wards>\n`;
    xml += `  </metadata>\n`;
    xml += `  <wards>\n`;
    
    data.wards.forEach(ward => {
      xml += `    <ward id="${ward.wardId}" zone="${ward.zoneId}">\n`;
      xml += `      <name>${ward.name}</name>\n`;
      xml += `      <traffic_patterns>${ward.trafficMetrics.totalPatterns}</traffic_patterns>\n`;
      xml += `      <avg_congestion>${ward.trafficMetrics.averageCongestion}</avg_congestion>\n`;
      xml += `    </ward>\n`;
    });
    
    xml += `  </wards>\n</nagpur_traffic_data>`;
    return xml;
  }

  private analyzeEventCorrelations(culturalEvents: Event[], trafficDisruptions: Event[]): CulturalEventCorrelation[] {
    const correlations: CulturalEventCorrelation[] = [];
    
    culturalEvents.forEach(cultural => {
      trafficDisruptions.forEach(disruption => {
        const correlation = this.calculateEventCorrelation(cultural, disruption);
        if (correlation.strength > 0.3) { // Threshold for meaningful correlation
          correlations.push(correlation);
        }
      });
    });
    
    return correlations;
  }

  private calculateEventCorrelation(cultural: Event, disruption: Event): CulturalEventCorrelation {
    // Calculate temporal proximity
    const timeDiff = Math.abs(cultural.startTime.getTime() - disruption.startTime.getTime());
    const daysDiff = timeDiff / (1000 * 60 * 60 * 24);
    
    // Calculate spatial proximity
    const distance = this.calculateDistance(cultural.location, disruption.location);
    
    // Calculate correlation strength
    let strength = 0;
    let type: CorrelationType = CorrelationType.NONE;
    let description = '';
    
    if (daysDiff <= 7 && distance <= 5) {
      strength = 0.8;
      type = CorrelationType.TEMPORAL_SPATIAL;
      description = 'High correlation: events occur within same week and 5km radius';
    } else if (daysDiff <= 30 && distance <= 2) {
      strength = 0.6;
      type = CorrelationType.SPATIAL;
      description = 'Medium correlation: events in same area within month';
    } else if (daysDiff <= 3) {
      strength = 0.5;
      type = CorrelationType.TEMPORAL;
      description = 'Medium correlation: events occur within 3 days';
    }
    
    return {
      culturalEvent: cultural,
      disruptionEvent: disruption,
      type,
      strength,
      description
    };
  }

  private calculateDistance(loc1: Location, loc2: Location): number {
    // Simplified distance calculation (Haversine formula would be more accurate)
    const latDiff = loc1.latitude - loc2.latitude;
    const lonDiff = loc1.longitude - loc2.longitude;
    return Math.sqrt(latDiff * latDiff + lonDiff * lonDiff) * 111; // Rough km conversion
  }

  private getEventName(event: Event): string {
    // Generate event name based on type and location
    const typeNames = {
      [EventType.SCHOOL]: 'School Event',
      [EventType.FESTIVAL]: 'Festival',
      [EventType.SHOBHAYATRA]: 'Shobhayatra',
      [EventType.CONSTRUCTION]: 'Construction',
      [EventType.ENFORCEMENT]: 'Enforcement Drive',
      [EventType.MARKET]: 'Market Event',
      [EventType.WEATHER]: 'Weather Event'
    };
    
    return `${typeNames[event.type]} at ${event.location.address}`;
  }

  // API endpoint implementations
  private getWardAnalyticsAPI(params: APIParameters): APIResponse {
    const wardIds = params.wardIds as string[] || undefined;
    let analytics = this.analyticsEngine.getWardAnalytics(wardIds);
    
    // Apply pagination parameters
    const offset = params.offset || 0;
    const limit = params.limit;
    const total = analytics.length;
    
    // Apply offset and limit if provided
    if (offset > 0) {
      analytics = analytics.slice(offset);
    }
    
    if (limit && limit > 0) {
      analytics = analytics.slice(0, limit);
    }
    
    return {
      success: true,
      data: analytics,
      timestamp: new Date(),
      pagination: {
        total: total,
        page: Math.floor(offset / (limit || total)) + 1,
        limit: limit || total
      }
    };
  }

  private getTrafficPatternsAPI(params: APIParameters): APIResponse {
    // Implementation would fetch traffic patterns based on parameters
    return {
      success: true,
      data: [],
      timestamp: new Date()
    };
  }

  private getNMTDataAPI(params: APIParameters): APIResponse {
    // Implementation would fetch NMT data based on parameters
    return {
      success: true,
      data: [],
      timestamp: new Date()
    };
  }

  private getEventCorrelationAPI(params: APIParameters): APIResponse {
    // Implementation would fetch event correlations based on parameters
    return {
      success: true,
      data: [],
      timestamp: new Date()
    };
  }

  private getConstructionImpactsAPI(params: APIParameters): APIResponse {
    // Implementation would fetch construction impacts based on parameters
    return {
      success: true,
      data: [],
      timestamp: new Date()
    };
  }

  private aggregateByZones(wardAnalytics: WardAnalytics[]): ZoneAggregation[] {
    const zoneMap = new Map<string, WardAnalytics[]>();
    
    wardAnalytics.forEach(ward => {
      const existing = zoneMap.get(ward.zoneId) || [];
      existing.push(ward);
      zoneMap.set(ward.zoneId, existing);
    });
    
    return Array.from(zoneMap.entries()).map(([zoneId, wards]) => ({
      zoneId,
      wardCount: wards.length,
      totalPatterns: wards.reduce((sum, w) => sum + w.trafficSummary.totalPatterns, 0),
      averageCongestion: wards.reduce((sum, w) => sum + w.trafficSummary.averageCongestion, 0) / wards.length,
      totalNMT: wards.reduce((sum, w) => {
        return sum + (w.nmtSummary ? w.nmtSummary.totalCyclists + w.nmtSummary.totalPedestrians : 0);
      }, 0),
      dataQuality: wards.reduce((sum, w) => sum + w.dataQuality, 0) / wards.length
    }));
  }

  private generateCitywideSummary(wardAnalytics: WardAnalytics[]): CitywideSummary {
    return {
      totalWards: wardAnalytics.length,
      totalTrafficPatterns: wardAnalytics.reduce((sum, w) => sum + w.trafficSummary.totalPatterns, 0),
      cityAverageCongestion: wardAnalytics.reduce((sum, w) => sum + w.trafficSummary.averageCongestion, 0) / wardAnalytics.length,
      totalNMTCount: wardAnalytics.reduce((sum, w) => {
        return sum + (w.nmtSummary ? w.nmtSummary.totalCyclists + w.nmtSummary.totalPedestrians : 0);
      }, 0),
      overallDataQuality: wardAnalytics.reduce((sum, w) => sum + w.dataQuality, 0) / wardAnalytics.length
    };
  }

  private assessOverallDataQuality(wardAnalytics: WardAnalytics[]): OverallDataQuality {
    const wardsWithData = wardAnalytics.filter(w => w.trafficSummary.totalPatterns > 0);
    const wardsWithNMT = wardAnalytics.filter(w => w.nmtSummary !== null);
    
    return {
      completeness: wardsWithData.length / 145, // Out of 145 total wards
      nmtCoverage: wardsWithNMT.length / 145,
      averageQuality: wardAnalytics.reduce((sum, w) => sum + w.dataQuality, 0) / wardAnalytics.length,
      recommendations: this.generateDataQualityRecommendations(wardAnalytics)
    };
  }

  private generateDataQualityRecommendations(wardAnalytics: WardAnalytics[]): string[] {
    const recommendations: string[] = [];
    
    const lowQualityWards = wardAnalytics.filter(w => w.dataQuality < 0.5);
    if (lowQualityWards.length > 0) {
      recommendations.push(`Improve data collection for ${lowQualityWards.length} wards with low quality scores`);
    }
    
    const noNMTWards = wardAnalytics.filter(w => w.nmtSummary === null);
    if (noNMTWards.length > 0) {
      recommendations.push(`Add NMT data collection for ${noNMTWards.length} wards missing cyclist/pedestrian counts`);
    }
    
    return recommendations;
  }
}

// Supporting types and interfaces
export enum ExportFormat {
  JSON = 'JSON',
  CSV = 'CSV',
  XML = 'XML'
}

export enum APIEndpoint {
  WARD_ANALYTICS = 'ward_analytics',
  TRAFFIC_PATTERNS = 'traffic_patterns',
  NMT_DATA = 'nmt_data',
  EVENT_CORRELATION = 'event_correlation',
  CONSTRUCTION_IMPACTS = 'construction_impacts'
}

export enum CorrelationType {
  NONE = 'none',
  TEMPORAL = 'temporal',
  SPATIAL = 'spatial',
  TEMPORAL_SPATIAL = 'temporal_spatial'
}

export interface ExportResult {
  success: boolean;
  data: string;
  filename: string;
  size: number;
}

export interface WardSegmentedExport {
  metadata: {
    exportDate: Date;
    totalWards: number;
    dataWards: number;
    format: ExportFormat;
    version: string;
  };
  wards: {
    wardId: string;
    zoneId: string;
    name: string;
    trafficMetrics: {
      totalPatterns: number;
      averageCongestion: number;
      peakHours: number[];
      dataQuality: number;
    };
    nmtData: {
      cyclists: number;
      pedestrians: number;
      lastUpdated: Date;
    } | null;
    constructionImpacts: number;
  }[];
}

export interface EventCorrelationReport {
  reportId: string;
  timeRange: { startDate: Date; endDate: Date };
  summary: {
    totalEvents: number;
    culturalEvents: number;
    trafficDisruptions: number;
    correlatedPairs: number;
  };
  culturalEvents: any[];
  trafficDisruptions: any[];
  correlations: CulturalEventCorrelation[];
}

export interface CulturalEventCorrelation {
  culturalEvent: Event;
  disruptionEvent: Event;
  type: CorrelationType;
  strength: number;
  description: string;
}

export interface APIParameters {
  wardIds?: string[];
  zoneIds?: string[];
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
  [key: string]: any;
}

export interface APIResponse {
  success: boolean;
  data: any;
  timestamp: Date;
  error?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
  };
}

export interface ComprehensiveExport {
  metadata: {
    exportDate: Date;
    version: string;
    description: string;
    coverage: {
      totalWards: number;
      dataWards: number;
      zones: number;
    };
  };
  wardData: WardAnalytics[];
  zoneAggregation: ZoneAggregation[];
  citywideSummary: CitywideSummary;
  dataQuality: OverallDataQuality;
}

export interface ZoneAggregation {
  zoneId: string;
  wardCount: number;
  totalPatterns: number;
  averageCongestion: number;
  totalNMT: number;
  dataQuality: number;
}

export interface CitywideSummary {
  totalWards: number;
  totalTrafficPatterns: number;
  cityAverageCongestion: number;
  totalNMTCount: number;
  overallDataQuality: number;
}

export interface OverallDataQuality {
  completeness: number;
  nmtCoverage: number;
  averageQuality: number;
  recommendations: string[];
}