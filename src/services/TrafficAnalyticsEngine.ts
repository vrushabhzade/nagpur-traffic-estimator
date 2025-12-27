import { TrafficPattern, CongestionLevel, TimeSlot, RiskFactor, RiskFactorType } from '../models/TrafficPattern';
import { Event, EventType } from '../models/Event';
import { Location } from '../models/Location';
import { Route, TimeRange } from '../models/Route';

/**
 * Traffic Analytics Engine for 145-ward segmentation and NMT data integration
 */
export class TrafficAnalyticsEngine {
  private trafficPatterns: Map<string, TrafficPattern[]> = new Map();
  private nmtData: Map<string, NMTCountData> = new Map();
  private constructionHistory: ConstructionImpactRecord[] = [];
  private wardSegments: WardSegment[] = [];

  constructor() {
    this.initializeWardSegments();
  }

  /**
   * Initialize 145 ward segments for Nagpur city
   */
  private initializeWardSegments(): void {
    // Initialize all 145 wards with their zone mappings
    for (let wardId = 1; wardId <= 145; wardId++) {
      const zoneId = this.getZoneForWard(wardId.toString());
      this.wardSegments.push({
        wardId: wardId.toString(),
        zoneId,
        name: `Ward ${wardId}`,
        trafficPatterns: [],
        nmtCounts: {
          cyclists: 0,
          pedestrians: 0,
          lastUpdated: new Date()
        }
      });
    }
  }

  /**
   * Map ward to administrative zone (1-11)
   */
  private getZoneForWard(wardId: string): string {
    const ward = parseInt(wardId);
    // Distribute 145 wards across 11 zones (approximately 13 wards per zone)
    const zoneId = Math.ceil(ward / 13);
    return Math.min(zoneId, 11).toString();
  }

  /**
   * Analyze traffic patterns by ward segmentation
   */
  public analyzeTrafficByWard(wardId: string, timeRange: TimeRange): WardTrafficAnalysis {
    const wardSegment = this.wardSegments.find(w => w.wardId === wardId);
    if (!wardSegment) {
      throw new Error(`Ward ${wardId} not found`);
    }

    const patterns = this.trafficPatterns.get(wardId) || [];
    const relevantPatterns = patterns.filter(p => 
      this.isTimeSlotInRange(p.timeSlot, timeRange)
    );

    return {
      wardId,
      zoneId: wardSegment.zoneId,
      timeRange,
      averageCongestion: this.calculateAverageCongestion(relevantPatterns),
      peakHours: this.identifyPeakHours(relevantPatterns),
      nmtActivity: wardSegment.nmtCounts,
      constructionImpacts: this.getConstructionImpactsForWard(wardId),
      reliability: this.calculateReliability(relevantPatterns)
    };
  }

  /**
   * Integrate NMT (Non-Motorized Transport) count data
   */
  public integrateNMTData(wardId: string, nmtData: NMTCountData): void {
    const wardSegment = this.wardSegments.find(w => w.wardId === wardId);
    if (wardSegment) {
      wardSegment.nmtCounts = nmtData;
      this.nmtData.set(wardId, nmtData);
    }
  }

  /**
   * Process historical data with construction impact tracking
   */
  public processHistoricalData(
    patterns: TrafficPattern[],
    constructionEvents: Event[]
  ): HistoricalAnalysis {
    // Group patterns by ward
    const wardPatterns = new Map<string, TrafficPattern[]>();
    patterns.forEach(pattern => {
      const existing = wardPatterns.get(pattern.zoneId) || [];
      existing.push(pattern);
      wardPatterns.set(pattern.zoneId, existing);
    });

    // Track construction impacts
    const constructionImpacts = constructionEvents
      .filter(event => event.type === EventType.CONSTRUCTION)
      .map(event => this.analyzeConstructionImpact(event, patterns));

    this.constructionHistory.push(...constructionImpacts);

    return {
      totalPatterns: patterns.length,
      wardCoverage: wardPatterns.size,
      constructionImpacts: constructionImpacts.length,
      timeSpan: this.calculateTimeSpan(patterns),
      qualityMetrics: this.calculateDataQuality(patterns)
    };
  }

  /**
   * Get comprehensive ward analytics
   */
  public getWardAnalytics(wardIds?: string[]): WardAnalytics[] {
    const targetWards = wardIds || this.wardSegments.map(w => w.wardId);
    
    return targetWards.map(wardId => {
      const segment = this.wardSegments.find(w => w.wardId === wardId);
      if (!segment) return null;

      const patterns = this.trafficPatterns.get(wardId) || [];
      const nmtData = this.nmtData.get(wardId);

      return {
        wardId,
        zoneId: segment.zoneId,
        name: segment.name,
        trafficSummary: {
          totalPatterns: patterns.length,
          averageCongestion: this.calculateAverageCongestion(patterns),
          peakHours: this.identifyPeakHours(patterns)
        },
        nmtSummary: nmtData ? {
          totalCyclists: nmtData.cyclists,
          totalPedestrians: nmtData.pedestrians,
          lastUpdated: nmtData.lastUpdated
        } : null,
        constructionImpacts: this.getConstructionImpactsForWard(wardId).length,
        dataQuality: this.calculateWardDataQuality(wardId)
      };
    }).filter(Boolean) as WardAnalytics[];
  }

  /**
   * Add traffic pattern data
   */
  public addTrafficPattern(wardId: string, pattern: TrafficPattern): void {
    const existing = this.trafficPatterns.get(wardId) || [];
    existing.push(pattern);
    this.trafficPatterns.set(wardId, existing);
  }

  // Helper methods
  private isTimeSlotInRange(timeSlot: TimeSlot, timeRange: TimeRange): boolean {
    // Simplified time range check - in real implementation would be more sophisticated
    return true;
  }

  private calculateAverageCongestion(patterns: TrafficPattern[]): number {
    if (patterns.length === 0) return 0;
    const total = patterns.reduce((sum, p) => {
      const congestionValue = this.congestionLevelToNumber(p.congestionLevel);
      return sum + congestionValue;
    }, 0);
    return total / patterns.length;
  }

  private congestionLevelToNumber(level: CongestionLevel): number {
    switch (level) {
      case CongestionLevel.FREE_FLOW: return 0.1;
      case CongestionLevel.LIGHT: return 0.3;
      case CongestionLevel.MODERATE: return 0.5;
      case CongestionLevel.HEAVY: return 0.7;
      case CongestionLevel.SEVERE: return 0.9;
      default: return 0.5;
    }
  }

  private identifyPeakHours(patterns: TrafficPattern[]): number[] {
    const hourCongestion = new Map<number, number>();
    
    patterns.forEach(pattern => {
      const hour = pattern.timeSlot.hour;
      const congestion = this.congestionLevelToNumber(pattern.congestionLevel);
      const existing = hourCongestion.get(hour) || 0;
      hourCongestion.set(hour, existing + congestion);
    });

    // Find hours with above-average congestion
    const avgCongestion = Array.from(hourCongestion.values()).reduce((a, b) => a + b, 0) / hourCongestion.size;
    return Array.from(hourCongestion.entries())
      .filter(([_, congestion]) => congestion > avgCongestion)
      .map(([hour, _]) => hour)
      .sort((a, b) => a - b);
  }

  private getConstructionImpactsForWard(wardId: string): ConstructionImpactRecord[] {
    return this.constructionHistory.filter(impact => 
      impact.affectedWards.includes(wardId)
    );
  }

  private calculateReliability(patterns: TrafficPattern[]): number {
    if (patterns.length === 0) return 0;
    return patterns.reduce((sum, p) => sum + p.reliability, 0) / patterns.length;
  }

  private analyzeConstructionImpact(event: Event, patterns: TrafficPattern[]): ConstructionImpactRecord {
    // Find patterns affected by construction timeline
    const affectedPatterns = patterns.filter(pattern => {
      // Simplified - would need proper temporal analysis
      return true;
    });

    return {
      eventId: event.id,
      startDate: event.startTime,
      endDate: event.endTime,
      location: event.location,
      affectedWards: [event.location.ward], // Simplified
      impactSeverity: event.trafficImpact.severity,
      beforeTrafficLevel: 0.5, // Would calculate from historical data
      duringTrafficLevel: 0.7, // Would calculate from event period data
      afterTrafficLevel: 0.5, // Would calculate from post-event data
      recoveryTime: 30 // Days to return to normal - would calculate
    };
  }

  private calculateTimeSpan(patterns: TrafficPattern[]): TimeSpan {
    // Simplified implementation
    return {
      startDate: new Date('2024-01-01'),
      endDate: new Date(),
      totalDays: 365
    };
  }

  private calculateDataQuality(patterns: TrafficPattern[]): DataQualityMetrics {
    return {
      completeness: patterns.length > 0 ? 0.8 : 0,
      accuracy: 0.85,
      consistency: 0.9,
      timeliness: 0.75
    };
  }

  private calculateWardDataQuality(wardId: string): number {
    const patterns = this.trafficPatterns.get(wardId) || [];
    const nmtData = this.nmtData.get(wardId);
    
    let quality = 0;
    if (patterns.length > 0) quality += 0.5;
    if (nmtData) quality += 0.3;
    if (this.getConstructionImpactsForWard(wardId).length > 0) quality += 0.2;
    
    return quality;
  }
}

// Supporting interfaces and types
export interface NMTCountData {
  cyclists: number;
  pedestrians: number;
  lastUpdated: Date;
}

export interface WardSegment {
  wardId: string;
  zoneId: string;
  name: string;
  trafficPatterns: TrafficPattern[];
  nmtCounts: NMTCountData;
}

export interface WardTrafficAnalysis {
  wardId: string;
  zoneId: string;
  timeRange: TimeRange;
  averageCongestion: number;
  peakHours: number[];
  nmtActivity: NMTCountData;
  constructionImpacts: ConstructionImpactRecord[];
  reliability: number;
}

export interface ConstructionImpactRecord {
  eventId: string;
  startDate: Date;
  endDate: Date;
  location: Location;
  affectedWards: string[];
  impactSeverity: number;
  beforeTrafficLevel: number;
  duringTrafficLevel: number;
  afterTrafficLevel: number;
  recoveryTime: number; // days
}

export interface HistoricalAnalysis {
  totalPatterns: number;
  wardCoverage: number;
  constructionImpacts: number;
  timeSpan: TimeSpan;
  qualityMetrics: DataQualityMetrics;
}

export interface TimeSpan {
  startDate: Date;
  endDate: Date;
  totalDays: number;
}

export interface DataQualityMetrics {
  completeness: number;
  accuracy: number;
  consistency: number;
  timeliness: number;
}

export interface WardAnalytics {
  wardId: string;
  zoneId: string;
  name: string;
  trafficSummary: {
    totalPatterns: number;
    averageCongestion: number;
    peakHours: number[];
  };
  nmtSummary: {
    totalCyclists: number;
    totalPedestrians: number;
    lastUpdated: Date;
  } | null;
  constructionImpacts: number;
  dataQuality: number;
}