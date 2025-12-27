import { Location, Event, Route, GeographicArea, TimeRange, EventType, TrafficImpact, ConstructionPhase, EnforcementType, RiskLevel, RiskFactor, RiskFactorType } from '../models';
import { WeatherCondition, WeatherImpact, SeasonalPeriod } from './WeatherSeasonalImpactService';
import { calculateDistance, isLocationInArea } from '../utils/geoUtils';
import { isTimeInRange, parseTimeRange, formatTimeHHMM } from '../utils/dateUtils';

/**
 * Context intelligence service interface
 */
export interface ContextIntelligenceService {
  /**
   * Get active events in a location and time range
   */
  getActiveEvents(location: Location, timeRange: TimeRange): Promise<Event[]>;

  /**
   * Check construction impact on a route
   */
  checkConstructionImpact(route: Route): Promise<ConstructionImpact[]>;

  /**
   * Get weather impact for a time range
   */
  getWeatherImpact(timeRange: TimeRange): Promise<WeatherImpact>;

  /**
   * Get enforcement zones in an area
   */
  getEnforcementZones(area: GeographicArea): Promise<EnforcementZone[]>;

  /**
   * Detect events and correlate with traffic disruptions
   */
  detectAndCorrelateEvents(location: Location, timeRange: TimeRange): Promise<EventCorrelation[]>;

  /**
   * Get festival and cultural events
   */
  getFestivalEvents(timeRange: TimeRange): Promise<Event[]>;

  /**
   * Handle shobhayatra and religious processions
   */
  getShobhayatraEvents(location: Location, timeRange: TimeRange): Promise<Event[]>;

  /**
   * Identify bottlenecks and rank intersections
   */
  identifyBottlenecks(area: GeographicArea): Promise<BottleneckRanking[]>;

  /**
   * Get known problem areas with priority
   */
  getKnownProblemAreas(): Promise<ProblemArea[]>;
}

/**
 * Event correlation model
 */
export interface EventCorrelation {
  /** Primary event */
  event: Event;
  /** Correlated traffic disruption level (0-1) */
  disruptionLevel: number;
  /** Historical correlation strength */
  correlationStrength: number;
  /** Predicted traffic impact */
  predictedImpact: TrafficImpact;
  /** Related events */
  relatedEvents: Event[];
}

/**
 * Bottleneck ranking model
 */
export interface BottleneckRanking {
  /** Intersection identifier */
  intersectionId: string;
  /** Intersection name */
  name: string;
  /** Location */
  location: Location;
  /** Severity score (0-1) */
  severityScore: number;
  /** Known problem indicator */
  isKnownProblem: boolean;
  /** Peak congestion hours */
  peakHours: TimeRange[];
  /** Contributing factors */
  factors: BottleneckFactor[];
}

/**
 * Bottleneck contributing factors
 */
export interface BottleneckFactor {
  /** Factor type */
  type: BottleneckFactorType;
  /** Impact weight (0-1) */
  weight: number;
  /** Description */
  description: string;
}

/**
 * Bottleneck factor types
 */
export enum BottleneckFactorType {
  ROAD_DESIGN = 'road_design',
  TRAFFIC_VOLUME = 'traffic_volume',
  SIGNAL_TIMING = 'signal_timing',
  CONSTRUCTION = 'construction',
  MARKET_PROXIMITY = 'market_proximity',
  SCHOOL_PROXIMITY = 'school_proximity',
  ENFORCEMENT = 'enforcement'
}

/**
 * Problem area model
 */
export interface ProblemArea {
  /** Area identifier */
  id: string;
  /** Area name */
  name: string;
  /** Location */
  location: Location;
  /** Priority level (1-5, 5 being highest) */
  priority: number;
  /** Problem type */
  problemType: ProblemAreaType;
  /** Historical incident count */
  incidentCount: number;
  /** Average delay in minutes */
  averageDelay: number;
}

/**
 * Problem area types
 */
export enum ProblemAreaType {
  MAJOR_INTERSECTION = 'major_intersection',
  MARKET_AREA = 'market_area',
  SCHOOL_ZONE = 'school_zone',
  CONSTRUCTION_ZONE = 'construction_zone',
  NARROW_LANES = 'narrow_lanes'
}

/**
 * Vehicle profile for risk assessment
 */
export interface VehicleProfile {
  /** Vehicle type */
  type: VehicleType;
  /** Has modified silencer */
  hasModifiedSilencer: boolean;
  /** Has fancy number plate */
  hasFancyNumberPlate: boolean;
  /** Has other illegal modifications */
  hasIllegalModifications: boolean;
  /** Registration number */
  registrationNumber?: string;
}

/**
 * Vehicle types
 */
export enum VehicleType {
  TWO_WHEELER = 'two_wheeler',
  THREE_WHEELER = 'three_wheeler',
  FOUR_WHEELER = 'four_wheeler',
  COMMERCIAL = 'commercial',
  HEAVY_VEHICLE = 'heavy_vehicle'
}

/**
 * Vehicle risk assessment result
 */
export interface VehicleRiskAssessment {
  /** Risk score (0-1) */
  riskScore: number;
  /** Risk level */
  riskLevel: RiskLevel;
  /** Risk factors */
  riskFactors: string[];
  /** Active enforcement zone */
  enforcementZone: EnforcementZone | null;
  /** Recommended actions */
  recommendedActions: string[];
}

/**
 * E-challan data model
 */
export interface EChallanData {
  /** Zone identifier */
  zoneId: string;
  /** Zone name */
  zoneName: string;
  /** Violation type */
  violationType: ViolationType;
  /** Number of violations */
  violationCount: number;
  /** Total fine amount */
  totalFineAmount: number;
  /** Peak violation hours */
  peakHours: TimeRange[];
  /** Location */
  location: Location;
}

/**
 * Real-time bottleneck status
 */
export interface BottleneckStatus {
  /** Intersection identifier */
  intersectionId: string;
  /** Intersection name */
  name: string;
  /** Location */
  location: Location;
  /** Current congestion level (0-1) */
  currentCongestionLevel: number;
  /** Estimated delay in minutes */
  estimatedDelay: number;
  /** Last update time */
  lastUpdated: Date;
  /** Traffic flow status */
  trafficFlow: TrafficFlow;
  /** Alternative routes */
  alternativeRoutes: string[];
}

/**
 * Traffic flow status
 */
export enum TrafficFlow {
  FREE_FLOW = 'free_flow',
  LIGHT_CONGESTION = 'light_congestion',
  MODERATE_CONGESTION = 'moderate_congestion',
  HEAVY_CONGESTION = 'heavy_congestion',
  GRIDLOCK = 'gridlock'
}

/**
 * Bottleneck prediction model
 */
export interface BottleneckPrediction {
  /** Prediction time */
  time: Date;
  /** Predicted congestion level (0-1) */
  predictedCongestionLevel: number;
  /** Estimated delay in minutes */
  estimatedDelay: number;
  /** Prediction confidence (0-1) */
  confidence: number;
}

/**
 * Bottleneck incident data
 */
export interface BottleneckIncident {
  /** Incident time */
  timestamp: Date;
  /** Incident severity (0-1) */
  severity: number;
  /** Delay caused in minutes */
  delayMinutes: number;
  /** Incident type */
  incidentType: IncidentType;
  /** Description */
  description: string;
}

/**
 * Incident types
 */
export enum IncidentType {
  ACCIDENT = 'accident',
  BREAKDOWN = 'breakdown',
  CONSTRUCTION = 'construction',
  EVENT = 'event',
  WEATHER = 'weather',
  SIGNAL_FAILURE = 'signal_failure'
}

/**
 * Construction impact model
 */
export interface ConstructionImpact {
  /** Construction project identifier */
  projectId: string;
  /** Project name */
  projectName: string;
  /** Affected location */
  location: Location;
  /** Current phase */
  currentPhase: ConstructionPhase;
  /** Expected delay in minutes */
  expectedDelay: number;
  /** Alternative routes */
  alternativeRoutes: string[];
  /** Completion date */
  expectedCompletion: Date;
}

/**
 * Enforcement zone model
 */
export interface EnforcementZone {
  /** Zone identifier */
  id: string;
  /** Zone name */
  name: string;
  /** Geographic area */
  area: GeographicArea;
  /** Enforcement type */
  enforcementType: EnforcementType;
  /** Active hours */
  activeHours: TimeRange[];
  /** Violation patterns */
  violationPatterns: ViolationPattern[];
}

/**
 * Violation pattern model
 */
export interface ViolationPattern {
  /** Violation type */
  type: ViolationType;
  /** Frequency per day */
  frequency: number;
  /** Peak hours */
  peakHours: TimeRange[];
  /** Fine amount */
  fineAmount: number;
}

/**
 * Violation types
 */
export enum ViolationType {
  SPEEDING = 'speeding',
  RED_LIGHT = 'red_light',
  WRONG_LANE = 'wrong_lane',
  NO_HELMET = 'no_helmet',
  MODIFIED_SILENCER = 'modified_silencer',
  FANCY_NUMBER_PLATE = 'fancy_number_plate'
}

/**
 * Implementation of Context Intelligence Service
 */
export class ContextIntelligenceServiceImpl implements ContextIntelligenceService {
  private eventDatabase: Event[] = [];
  private enforcementZones: EnforcementZone[] = [];
  private knownProblemAreas: ProblemArea[] = [];

  constructor() {
    this.initializeKnownProblemAreas();
    this.initializeEnforcementZones();
  }

  /**
   * Get active events in a location and time range
   */
  async getActiveEvents(location: Location, timeRange: TimeRange): Promise<Event[]> {
    const currentTime = new Date();
    
    return this.eventDatabase.filter(event => {
      // Check if event is within time range
      const eventActive = event.startTime <= currentTime && event.endTime >= currentTime;
      
      // Check if event is within impact radius of location
      const distance = calculateDistance(
        location.latitude, location.longitude,
        event.location.latitude, event.location.longitude
      );
      
      const withinRadius = distance <= event.impactRadius;
      
      return eventActive && withinRadius;
    });
  }

  /**
   * Detect events and correlate with traffic disruptions
   */
  async detectAndCorrelateEvents(location: Location, timeRange: TimeRange): Promise<EventCorrelation[]> {
    const activeEvents = await this.getActiveEvents(location, timeRange);
    const correlations: EventCorrelation[] = [];

    for (const event of activeEvents) {
      const correlation = await this.correlateEventWithTraffic(event, location);
      correlations.push(correlation);
    }

    // Sort by disruption level (highest first)
    return correlations.sort((a, b) => b.disruptionLevel - a.disruptionLevel);
  }

  /**
   * Get festival and cultural events
   */
  async getFestivalEvents(timeRange: TimeRange): Promise<Event[]> {
    return this.eventDatabase.filter(event => 
      event.type === EventType.FESTIVAL &&
      this.isEventInTimeRange(event, timeRange)
    );
  }

  /**
   * Handle shobhayatra and religious processions
   */
  async getShobhayatraEvents(location: Location, timeRange: TimeRange): Promise<Event[]> {
    const shobhayatraEvents = this.eventDatabase.filter(event => 
      event.type === EventType.SHOBHAYATRA &&
      this.isEventInTimeRange(event, timeRange)
    );

    // Filter by proximity to location
    return shobhayatraEvents.filter(event => {
      const distance = calculateDistance(
        location.latitude, location.longitude,
        event.location.latitude, event.location.longitude
      );
      return distance <= event.impactRadius;
    });
  }

  /**
   * Identify bottlenecks and rank intersections
   */
  async identifyBottlenecks(area: GeographicArea): Promise<BottleneckRanking[]> {
    const bottlenecks: BottleneckRanking[] = [];
    
    // Get known problem areas within the geographic area
    const problemAreas = this.knownProblemAreas.filter(problem => 
      isLocationInArea(problem.location, area)
    );

    for (const problem of problemAreas) {
      const ranking = await this.calculateBottleneckRanking(problem, area);
      bottlenecks.push(ranking);
    }

    // Add real-time detected bottlenecks
    const realTimeBottlenecks = await this.detectRealTimeBottlenecks(area);
    bottlenecks.push(...realTimeBottlenecks);

    // Sort by severity score (highest first)
    return bottlenecks.sort((a, b) => b.severityScore - a.severityScore);
  }

  /**
   * Get known problem areas with priority
   */
  async getKnownProblemAreas(): Promise<ProblemArea[]> {
    return [...this.knownProblemAreas].sort((a, b) => b.priority - a.priority);
  }

  /**
   * Get enforcement zones by type
   */
  async getEnforcementZonesByType(enforcementType: EnforcementType): Promise<EnforcementZone[]> {
    return this.enforcementZones.filter(zone => zone.enforcementType === enforcementType);
  }

  /**
   * Check if location is in an active enforcement zone
   */
  async isLocationInEnforcementZone(location: Location, currentTime: Date = new Date()): Promise<EnforcementZone | null> {
    const currentTimeStr = formatTimeHHMM(currentTime);
    const currentDay = currentTime.getDay();

    for (const zone of this.enforcementZones) {
      // Check if location is within zone area
      if (isLocationInArea(location, zone.area)) {
        // Check if current time is within active hours
        const isActive = zone.activeHours.some(timeRange => 
          timeRange.daysOfWeek.includes(currentDay) &&
          isTimeInRange(currentTimeStr, timeRange.startTime, timeRange.endTime)
        );

        if (isActive) {
          return zone;
        }
      }
    }

    return null;
  }

  /**
   * Get violation patterns for a location
   */
  async getViolationPatterns(location: Location): Promise<ViolationPattern[]> {
    const enforcementZone = await this.isLocationInEnforcementZone(location);
    return enforcementZone ? enforcementZone.violationPatterns : [];
  }

  /**
   * Assess modified vehicle profile risk
   */
  async assessVehicleProfileRisk(location: Location, vehicleProfile: VehicleProfile): Promise<VehicleRiskAssessment> {
    const enforcementZone = await this.isLocationInEnforcementZone(location);
    let riskScore = 0;
    const riskFactors: string[] = [];

    if (vehicleProfile.hasModifiedSilencer) {
      riskScore += 0.4;
      riskFactors.push('Modified silencer detected');
    }

    if (vehicleProfile.hasFancyNumberPlate) {
      riskScore += 0.3;
      riskFactors.push('Fancy number plate detected');
    }

    if (vehicleProfile.hasIllegalModifications) {
      riskScore += 0.5;
      riskFactors.push('Illegal vehicle modifications detected');
    }

    // Increase risk if in enforcement zone
    if (enforcementZone) {
      riskScore += 0.2;
      riskFactors.push(`In active enforcement zone: ${enforcementZone.name}`);
    }

    // Cap risk score at 1.0
    riskScore = Math.min(riskScore, 1.0);

    return {
      riskScore,
      riskLevel: this.calculateRiskLevel(riskScore),
      riskFactors,
      enforcementZone,
      recommendedActions: this.getRecommendedActions(riskScore, vehicleProfile)
    };
  }

  /**
   * Get E-challan violation data for analysis
   */
  async getEChallanData(area: GeographicArea, timeRange: TimeRange): Promise<EChallanData[]> {
    // This would integrate with actual E-challan system
    // For now, return sample data based on enforcement zones
    const echallanData: EChallanData[] = [];

    for (const zone of this.enforcementZones) {
      if (zone.enforcementType === EnforcementType.E_CHALLAN && 
          this.isAreaOverlapping(zone.area, area)) {
        
        for (const pattern of zone.violationPatterns) {
          echallanData.push({
            zoneId: zone.id,
            zoneName: zone.name,
            violationType: pattern.type,
            violationCount: pattern.frequency * 30, // Monthly count
            totalFineAmount: pattern.frequency * 30 * pattern.fineAmount,
            peakHours: pattern.peakHours,
            location: zone.area.center
          });
        }
      }
    }

    return echallanData;
  }

  /**
   * Update enforcement zone data
   */
  async updateEnforcementZone(zoneId: string, updates: Partial<EnforcementZone>): Promise<boolean> {
    const zoneIndex = this.enforcementZones.findIndex(zone => zone.id === zoneId);
    
    if (zoneIndex === -1) {
      return false;
    }

    this.enforcementZones[zoneIndex] = {
      ...this.enforcementZones[zoneIndex],
      ...updates
    };

    return true;
  }

  /**
   * Get real-time bottleneck status
   */
  async getRealTimeBottleneckStatus(intersectionId: string): Promise<BottleneckStatus | null> {
    const problemArea = this.knownProblemAreas.find(area => area.id === intersectionId);
    
    if (!problemArea) {
      return null;
    }

    // Simulate real-time data - in production this would come from traffic sensors
    const currentTime = new Date();
    const currentHour = currentTime.getHours();
    
    let congestionLevel = 0.3; // Base level
    
    // Increase congestion during peak hours
    if ((currentHour >= 8 && currentHour <= 10) || (currentHour >= 18 && currentHour <= 20)) {
      congestionLevel += 0.4;
    }
    
    // Add randomness to simulate real conditions
    congestionLevel += Math.random() * 0.2;
    congestionLevel = Math.min(congestionLevel, 1.0);

    return {
      intersectionId,
      name: problemArea.name,
      location: problemArea.location,
      currentCongestionLevel: congestionLevel,
      estimatedDelay: Math.round(congestionLevel * problemArea.averageDelay),
      lastUpdated: currentTime,
      trafficFlow: this.calculateTrafficFlow(congestionLevel),
      alternativeRoutes: this.getAlternativeRoutes(problemArea)
    };
  }

  /**
   * Rank all intersections by current severity
   */
  async rankIntersectionsBySeverity(area?: GeographicArea): Promise<BottleneckRanking[]> {
    let problemAreas = this.knownProblemAreas;
    
    if (area) {
      problemAreas = problemAreas.filter(problem => 
        isLocationInArea(problem.location, area)
      );
    }

    const rankings: BottleneckRanking[] = [];
    
    for (const problem of problemAreas) {
      const ranking = await this.calculateBottleneckRanking(problem, area || {
        id: 'default',
        name: 'Default Area',
        boundary: { coordinates: [] },
        center: problem.location
      });
      
      // Get real-time status to adjust severity
      const realTimeStatus = await this.getRealTimeBottleneckStatus(problem.id);
      if (realTimeStatus) {
        ranking.severityScore = Math.min(
          ranking.severityScore + (realTimeStatus.currentCongestionLevel * 0.3),
          1.0
        );
      }
      
      rankings.push(ranking);
    }

    return rankings.sort((a, b) => b.severityScore - a.severityScore);
  }

  /**
   * Get bottleneck predictions for next few hours
   */
  async getBottleneckPredictions(intersectionId: string, hoursAhead: number = 4): Promise<BottleneckPrediction[]> {
    const problemArea = this.knownProblemAreas.find(area => area.id === intersectionId);
    
    if (!problemArea) {
      return [];
    }

    const predictions: BottleneckPrediction[] = [];
    const currentTime = new Date();
    
    for (let i = 1; i <= hoursAhead; i++) {
      const futureTime = new Date(currentTime.getTime() + (i * 60 * 60 * 1000));
      const hour = futureTime.getHours();
      
      let predictedCongestion = 0.2; // Base level
      
      // Predict based on historical patterns
      if ((hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 20)) {
        predictedCongestion = 0.8;
      } else if ((hour >= 11 && hour <= 13) || (hour >= 15 && hour <= 17)) {
        predictedCongestion = 0.5;
      }
      
      // Adjust for problem area priority
      predictedCongestion *= (problemArea.priority / 5.0);
      
      predictions.push({
        time: futureTime,
        predictedCongestionLevel: Math.min(predictedCongestion, 1.0),
        estimatedDelay: Math.round(predictedCongestion * problemArea.averageDelay),
        confidence: 0.75 - (i * 0.1) // Confidence decreases with time
      });
    }

    return predictions;
  }

  /**
   * Add new bottleneck to monitoring
   */
  async addBottleneckMonitoring(location: Location, name: string, problemType: ProblemAreaType): Promise<string> {
    const newId = `bottleneck-${Date.now()}`;
    
    const newProblemArea: ProblemArea = {
      id: newId,
      name,
      location,
      priority: 3, // Default priority
      problemType,
      incidentCount: 0,
      averageDelay: 5 // Default delay
    };

    this.knownProblemAreas.push(newProblemArea);
    return newId;
  }

  /**
   * Update bottleneck data based on real incidents
   */
  async updateBottleneckData(intersectionId: string, incidentData: BottleneckIncident): Promise<boolean> {
    const problemArea = this.knownProblemAreas.find(area => area.id === intersectionId);
    
    if (!problemArea) {
      return false;
    }

    // Update incident count
    problemArea.incidentCount += 1;
    
    // Update average delay (weighted average)
    const weight = 0.1; // How much new data affects the average
    problemArea.averageDelay = (problemArea.averageDelay * (1 - weight)) + 
                               (incidentData.delayMinutes * weight);
    
    // Adjust priority based on incident severity
    if (incidentData.severity >= 0.8 && problemArea.priority < 5) {
      problemArea.priority = Math.min(problemArea.priority + 1, 5);
    }

    return true;
  }

  /**
   * Check construction impact on a route
   */
  async checkConstructionImpact(route: Route): Promise<ConstructionImpact[]> {
    const constructionEvents = this.eventDatabase.filter(event => 
      event.type === EventType.CONSTRUCTION
    );

    const impacts: ConstructionImpact[] = [];

    for (const event of constructionEvents) {
      // Check if any waypoint is affected by construction
      for (const waypoint of route.waypoints) {
        const distance = calculateDistance(
          waypoint.latitude, waypoint.longitude,
          event.location.latitude, event.location.longitude
        );

        if (distance <= event.impactRadius) {
          const impact: ConstructionImpact = {
            projectId: event.id,
            projectName: `Construction at ${event.location.address}`,
            location: event.location,
            currentPhase: ConstructionPhase.STRUCTURE, // Default phase
            expectedDelay: event.trafficImpact.expectedDelay,
            alternativeRoutes: event.trafficImpact.alternatives,
            expectedCompletion: event.endTime
          };
          impacts.push(impact);
          break; // Only add once per construction event
        }
      }
    }

    return impacts;
  }

  /**
   * Get weather impact for a time range
   */
  async getWeatherImpact(timeRange: TimeRange): Promise<WeatherImpact> {
    // This would typically integrate with weather APIs
    // For now, return a default implementation
    return {
      condition: WeatherCondition.CLEAR,
      season: SeasonalPeriod.WINTER,
      trafficMultiplier: 1.0,
      floodProneIntersections: [],
      riskFactors: [],
      routeAdjustments: []
    };
  }

  /**
   * Get enforcement zones in an area
   */
  async getEnforcementZones(area: GeographicArea): Promise<EnforcementZone[]> {
    return this.enforcementZones.filter(zone => 
      this.isAreaOverlapping(zone.area, area)
    );
  }

  // Private helper methods

  private async correlateEventWithTraffic(event: Event, location: Location): Promise<EventCorrelation> {
    // Calculate disruption level based on event type and proximity
    let disruptionLevel = event.trafficImpact.severity;
    
    // Adjust based on event type
    switch (event.type) {
      case EventType.SHOBHAYATRA:
        disruptionLevel *= 1.5; // Shobhayatra causes significant disruption
        break;
      case EventType.FESTIVAL:
        disruptionLevel *= 1.2; // Festivals cause moderate disruption
        break;
      case EventType.CONSTRUCTION:
        disruptionLevel *= 0.8; // Construction is predictable
        break;
    }

    // Calculate correlation strength based on historical data
    const correlationStrength = this.calculateHistoricalCorrelation(event.type);

    // Find related events
    const relatedEvents = await this.findRelatedEvents(event);

    return {
      event,
      disruptionLevel: Math.min(disruptionLevel, 1.0),
      correlationStrength,
      predictedImpact: event.trafficImpact,
      relatedEvents
    };
  }

  private calculateHistoricalCorrelation(eventType: EventType): number {
    // Historical correlation strengths based on Nagpur traffic patterns
    const correlations = {
      [EventType.SHOBHAYATRA]: 0.9,
      [EventType.FESTIVAL]: 0.8,
      [EventType.CONSTRUCTION]: 0.7,
      [EventType.MARKET]: 0.6,
      [EventType.SCHOOL]: 0.5,
      [EventType.ENFORCEMENT]: 0.4,
      [EventType.WEATHER]: 0.8
    };

    return correlations[eventType] || 0.5;
  }

  private async findRelatedEvents(event: Event): Promise<Event[]> {
    const relatedEvents: Event[] = [];
    
    // Find events of the same type within 5km radius
    for (const otherEvent of this.eventDatabase) {
      if (otherEvent.id !== event.id && otherEvent.type === event.type) {
        const distance = calculateDistance(
          event.location.latitude, event.location.longitude,
          otherEvent.location.latitude, otherEvent.location.longitude
        );
        
        if (distance <= 5.0) { // 5km radius
          relatedEvents.push(otherEvent);
        }
      }
    }

    return relatedEvents;
  }

  private async calculateBottleneckRanking(problem: ProblemArea, area: GeographicArea): Promise<BottleneckRanking> {
    const factors: BottleneckFactor[] = [];
    let severityScore = problem.priority / 5.0; // Normalize priority to 0-1

    // Add factors based on problem type
    switch (problem.problemType) {
      case ProblemAreaType.MAJOR_INTERSECTION:
        factors.push({
          type: BottleneckFactorType.ROAD_DESIGN,
          weight: 0.4,
          description: 'Major intersection with complex traffic patterns'
        });
        factors.push({
          type: BottleneckFactorType.TRAFFIC_VOLUME,
          weight: 0.6,
          description: 'High traffic volume convergence point'
        });
        break;
      case ProblemAreaType.MARKET_AREA:
        factors.push({
          type: BottleneckFactorType.MARKET_PROXIMITY,
          weight: 0.7,
          description: 'Market area with irregular traffic patterns'
        });
        break;
      case ProblemAreaType.NARROW_LANES:
        factors.push({
          type: BottleneckFactorType.ROAD_DESIGN,
          weight: 0.8,
          description: 'Narrow lanes restricting traffic flow'
        });
        break;
    }

    // Adjust severity based on historical incident count
    severityScore += (problem.incidentCount / 100.0) * 0.2;
    severityScore = Math.min(severityScore, 1.0);

    return {
      intersectionId: problem.id,
      name: problem.name,
      location: problem.location,
      severityScore,
      isKnownProblem: true,
      peakHours: [
        { startTime: '08:00', endTime: '10:00', daysOfWeek: [1, 2, 3, 4, 5] },
        { startTime: '18:00', endTime: '20:00', daysOfWeek: [1, 2, 3, 4, 5] }
      ],
      factors
    };
  }

  private async detectRealTimeBottlenecks(area: GeographicArea): Promise<BottleneckRanking[]> {
    // This would integrate with real-time traffic data
    // For now, return empty array
    return [];
  }

  private isEventInTimeRange(event: Event, timeRange: TimeRange): boolean {
    const now = new Date();
    const startTime = parseTimeRange(timeRange.startTime);
    const endTime = parseTimeRange(timeRange.endTime);
    
    return event.startTime >= startTime && event.endTime <= endTime;
  }

  private isAreaOverlapping(area1: GeographicArea, area2: GeographicArea): boolean {
    // Simple overlap check - in real implementation would use proper geometric intersection
    const distance = calculateDistance(
      area1.center.latitude, area1.center.longitude,
      area2.center.latitude, area2.center.longitude
    );
    
    return distance <= 2.0; // 2km overlap threshold
  }

  private initializeKnownProblemAreas(): void {
    // Initialize with Nagpur's known problem areas
    this.knownProblemAreas = [
      {
        id: 'ajni-square',
        name: 'Ajni Square',
        location: {
          latitude: 21.1458,
          longitude: 79.0882,
          address: 'Ajni Square, Nagpur',
          ward: '45',
          zone: '3',
          landmarks: ['Ajni Railway Station', 'Ajni Market']
        },
        priority: 5,
        problemType: ProblemAreaType.MAJOR_INTERSECTION,
        incidentCount: 150,
        averageDelay: 8
      },
      {
        id: 'medical-square',
        name: 'Medical Square',
        location: {
          latitude: 21.1591,
          longitude: 79.0926,
          address: 'Medical Square, Nagpur',
          ward: '32',
          zone: '2',
          landmarks: ['Government Medical College', 'Mayo Hospital']
        },
        priority: 5,
        problemType: ProblemAreaType.MAJOR_INTERSECTION,
        incidentCount: 120,
        averageDelay: 7
      },
      {
        id: 'sitabuldi-main',
        name: 'Sitabuldi Main Road',
        location: {
          latitude: 21.1498,
          longitude: 79.0806,
          address: 'Sitabuldi Main Road, Nagpur',
          ward: '28',
          zone: '1',
          landmarks: ['Sitabuldi Fort', 'Central Mall']
        },
        priority: 4,
        problemType: ProblemAreaType.MAJOR_INTERSECTION,
        incidentCount: 100,
        averageDelay: 6
      }
    ];
  }

  private initializeEnforcementZones(): void {
    // Initialize with sample enforcement zones
    this.enforcementZones = [
      {
        id: 'central-nagpur-echallan',
        name: 'Central Nagpur E-Challan Zone',
        area: {
          id: 'central-zone',
          name: 'Central Nagpur',
          boundary: {
            coordinates: [[21.1400, 79.0700], [21.1600, 79.0700], [21.1600, 79.0900], [21.1400, 79.0900]]
          },
          center: {
            latitude: 21.1500,
            longitude: 79.0800,
            address: 'Central Nagpur',
            ward: '30',
            zone: '1',
            landmarks: ['Zero Mile Stone']
          }
        },
        enforcementType: EnforcementType.E_CHALLAN,
        activeHours: [
          { startTime: '06:00', endTime: '22:00', daysOfWeek: [1, 2, 3, 4, 5, 6, 0] }
        ],
        violationPatterns: [
          {
            type: ViolationType.SPEEDING,
            frequency: 25,
            peakHours: [
              { startTime: '08:00', endTime: '10:00', daysOfWeek: [1, 2, 3, 4, 5] },
              { startTime: '18:00', endTime: '20:00', daysOfWeek: [1, 2, 3, 4, 5] }
            ],
            fineAmount: 1000
          },
          {
            type: ViolationType.RED_LIGHT,
            frequency: 15,
            peakHours: [
              { startTime: '19:00', endTime: '21:00', daysOfWeek: [1, 2, 3, 4, 5, 6, 0] }
            ],
            fineAmount: 1000
          }
        ]
      }
    ];
  }

  private calculateRiskLevel(riskScore: number): RiskLevel {
    if (riskScore >= 0.8) return RiskLevel.CRITICAL;
    if (riskScore >= 0.6) return RiskLevel.HIGH;
    if (riskScore >= 0.3) return RiskLevel.MEDIUM;
    return RiskLevel.LOW;
  }

  private getRecommendedActions(riskScore: number, vehicleProfile: VehicleProfile): string[] {
    const actions: string[] = [];

    if (vehicleProfile.hasModifiedSilencer) {
      actions.push('Remove modified silencer to comply with noise regulations');
    }

    if (vehicleProfile.hasFancyNumberPlate) {
      actions.push('Replace fancy number plate with standard format');
    }

    if (vehicleProfile.hasIllegalModifications) {
      actions.push('Remove illegal vehicle modifications');
    }

    if (riskScore >= 0.6) {
      actions.push('Avoid high-enforcement zones during peak hours');
      actions.push('Ensure all vehicle documents are up to date');
    }

    if (actions.length === 0) {
      actions.push('Continue following traffic rules');
    }

    return actions;
  }

  private calculateTrafficFlow(congestionLevel: number): TrafficFlow {
    if (congestionLevel >= 0.9) return TrafficFlow.GRIDLOCK;
    if (congestionLevel >= 0.7) return TrafficFlow.HEAVY_CONGESTION;
    if (congestionLevel >= 0.5) return TrafficFlow.MODERATE_CONGESTION;
    if (congestionLevel >= 0.3) return TrafficFlow.LIGHT_CONGESTION;
    return TrafficFlow.FREE_FLOW;
  }

  private getAlternativeRoutes(problemArea: ProblemArea): string[] {
    // Generate alternative routes based on problem area location and type
    const alternatives: string[] = [];
    
    switch (problemArea.problemType) {
      case ProblemAreaType.MAJOR_INTERSECTION:
        alternatives.push('Use parallel roads to bypass intersection');
        alternatives.push('Take ring road route if available');
        break;
      case ProblemAreaType.MARKET_AREA:
        alternatives.push('Avoid market hours (6-10 AM, 5-8 PM)');
        alternatives.push('Use outer roads around market area');
        break;
      case ProblemAreaType.NARROW_LANES:
        alternatives.push('Use main roads instead of narrow lanes');
        alternatives.push('Plan route through wider streets');
        break;
      default:
        alternatives.push('Consider alternate timing');
        alternatives.push('Use public transportation if available');
    }
    
    return alternatives;
  }
}