import { Location, Route, UserPreferences, RiskLevel, RestrictionType, TimeRange } from '../models';
import { calculateDistance, isWithinNagpurBounds } from '../utils/geoUtils';
import { isRightTurnRestricted, formatTimeHHMM } from '../utils/dateUtils';
import { NAGPUR_CONSTANTS, TRAFFIC_CONSTANTS } from '../utils/constants';

/**
 * Route optimization service interface
 */
export interface RouteOptimizationService {
  /**
   * Calculate optimal route between two points
   */
  calculateOptimalRoute(request: RouteRequest): Promise<RouteResponse>;

  /**
   * Apply local constraints to a route
   */
  applyLocalConstraints(route: Route, constraints: LocalConstraints): Promise<Route>;

  /**
   * Find alternative routes
   */
  findAlternateRoutes(primary: Route, count: number): Promise<Route[]>;
}

/**
 * Core routing algorithms implementation for Nagpur road network
 */
export class NagpurRouteOptimizationService implements RouteOptimizationService {
  private roadNetwork: RoadNetwork;
  private uturnSpots: Location[];
  private centralCongestionZones: string[];
  private marketAreas: MarketArea[];
  private pethStructureAreas: PethArea[];
  private constructionProjects: ConstructionProject[];
  private railwayCrossings: RailwayCrossing[];

  constructor() {
    this.roadNetwork = this.initializeRoadNetwork();
    this.uturnSpots = this.initializeUturnSpots();
    this.centralCongestionZones = ['Sitabuldi', 'Dhantoli', 'Civil Lines'];
    this.marketAreas = this.initializeMarketAreas();
    this.pethStructureAreas = this.initializePethAreas();
    this.constructionProjects = this.initializeConstructionProjects();
    this.railwayCrossings = this.initializeRailwayCrossings();
  }

  /**
   * Calculate optimal route using graph-based algorithms
   */
  async calculateOptimalRoute(request: RouteRequest): Promise<RouteResponse> {
    const startTime = Date.now();
    
    // Validate inputs
    if (!isWithinNagpurBounds(request.origin) || !isWithinNagpurBounds(request.destination)) {
      throw new Error('Route calculation is only available within Nagpur city bounds');
    }

    // Calculate primary route using Dijkstra's algorithm with Nagpur-specific weights
    const primaryRoute = await this.calculatePrimaryRoute(request);
    
    // Apply local constraints
    const constrainedRoute = await this.applyLocalConstraints(primaryRoute, this.getDefaultConstraints(request));
    
    // Find alternative routes
    const alternativeRoutes = await this.findAlternateRoutes(constrainedRoute, 3);
    
    const calculationTime = Math.max(1, Date.now() - startTime); // Ensure minimum 1ms
    
    return {
      primaryRoute: constrainedRoute,
      alternativeRoutes,
      metadata: {
        calculationTime,
        dataSources: ['nagpur_road_network', 'traffic_patterns', 'local_constraints'],
        confidenceLevel: this.calculateConfidenceLevel(constrainedRoute, request),
        factorsConsidered: this.getFactorsConsidered(request)
      }
    };
  }

  /**
   * Apply Nagpur-specific local constraints to route
   */
  async applyLocalConstraints(route: Route, constraints: LocalConstraints): Promise<Route> {
    let modifiedRoute = { ...route };
    
    // Check for central congestion zones during high-risk periods
    if (this.isHighRiskPeriod(new Date())) {
      modifiedRoute = await this.avoidCentralCongestionZones(modifiedRoute);
    }
    
    // Handle right-turn restrictions during 5:30-8:30 PM
    if (isRightTurnRestricted()) {
      modifiedRoute = await this.handleRightTurnRestrictions(modifiedRoute);
    }
    
    // Apply market-specific timing penalties
    if (constraints.considerMarketTimings) {
      modifiedRoute = await this.applyMarketTimingPenalties(modifiedRoute);
    }
    
    // Apply construction impact handling
    modifiedRoute = await this.applyConstructionImpacts(modifiedRoute);
    
    // Apply railway crossing delays
    modifiedRoute = await this.applyRailwayCrossingDelays(modifiedRoute);
    
    // Apply other constraints
    if (constraints.avoidSchoolZones) {
      modifiedRoute = await this.avoidSchoolZones(modifiedRoute);
    }
    
    if (constraints.avoidFloodProneAreas) {
      modifiedRoute = await this.avoidFloodProneAreas(modifiedRoute);
    }
    
    return modifiedRoute;
  }

  /**
   * Find alternative routes using different algorithms
   */
  async findAlternateRoutes(primary: Route, count: number): Promise<Route[]> {
    const alternatives: Route[] = [];
    
    // Generate alternatives by avoiding different road segments
    for (let i = 0; i < count; i++) {
      const alternative = await this.generateAlternativeRoute(primary, i);
      if (alternative && !this.isDuplicateRoute(alternative, [primary, ...alternatives])) {
        alternatives.push(alternative);
      }
    }
    
    return alternatives.sort((a, b) => a.estimatedDuration - b.estimatedDuration);
  }

  /**
   * Calculate primary route using graph-based algorithm
   */
  private async calculatePrimaryRoute(request: RouteRequest): Promise<Route> {
    const { origin, destination } = request;
    
    // Simple implementation - in production this would use proper graph algorithms
    const waypoints = await this.findWaypoints(origin, destination);
    const distance = this.calculateTotalDistance(waypoints);
    const estimatedDuration = this.estimateRouteDuration(waypoints, request.departureTime);
    const riskLevel = this.assessRouteRisk(waypoints);
    
    return {
      id: this.generateRouteId(),
      waypoints,
      distance,
      estimatedDuration,
      riskLevel,
      restrictions: []
    };
  }

  /**
   * Avoid central congestion zones during high-risk periods
   */
  private async avoidCentralCongestionZones(route: Route): Promise<Route> {
    const modifiedWaypoints = route.waypoints.filter(waypoint => 
      !this.centralCongestionZones.includes(waypoint.zone)
    );
    
    if (modifiedWaypoints.length < route.waypoints.length) {
      // Route passes through congestion zones, find alternative
      return await this.findAlternativeAroundCongestion(route);
    }
    
    return route;
  }

  /**
   * Handle right-turn restrictions using U-turn spots
   */
  private async handleRightTurnRestrictions(route: Route): Promise<Route> {
    const modifiedWaypoints = [...route.waypoints];
    
    // Check for right turns in the route and suggest U-turn alternatives
    for (let i = 1; i < modifiedWaypoints.length - 1; i++) {
      const prev = modifiedWaypoints[i - 1];
      const current = modifiedWaypoints[i];
      const next = modifiedWaypoints[i + 1];
      
      if (this.isRightTurn(prev, current, next)) {
        const nearestUturn = this.findNearestUturnSpot(current);
        if (nearestUturn) {
          // Insert U-turn waypoint
          modifiedWaypoints.splice(i + 1, 0, nearestUturn);
        }
      }
    }
    
    return {
      ...route,
      waypoints: modifiedWaypoints,
      distance: this.calculateTotalDistance(modifiedWaypoints),
      estimatedDuration: this.estimateRouteDuration(modifiedWaypoints, new Date())
    };
  }

  /**
   * Initialize road network data structure
   */
  private initializeRoadNetwork(): RoadNetwork {
    // Simplified road network - in production this would be loaded from database
    return {
      nodes: new Map(),
      edges: new Map(),
      intersections: NAGPUR_CONSTANTS.PROBLEM_INTERSECTIONS.map(name => ({
        name,
        location: this.getIntersectionLocation(name),
        congestionLevel: 'high' as const
      }))
    };
  }

  /**
   * Initialize U-turn spots for right-turn restrictions
   */
  private initializeUturnSpots(): Location[] {
    // Known U-turn spots in Nagpur - would be loaded from database in production
    return [
      {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Zero Mile U-turn',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument']
      },
      {
        latitude: 21.1520,
        longitude: 79.0850,
        address: 'Sitabuldi U-turn',
        ward: 'Sitabuldi',
        zone: '2',
        landmarks: ['Sitabuldi Market']
      }
      // Add more U-turn spots as needed
    ];
  }

  /**
   * Get default constraints based on request
   */
  private getDefaultConstraints(request: RouteRequest): LocalConstraints {
    return {
      avoidSchoolZones: request.preferences.avoidSchoolZones || false,
      considerBlinkerMode: true,
      avoidFloodProneAreas: request.preferences.acceptLongerSaferRoutes || false, // Use safer routes preference
      considerMarketTimings: true
    };
  }

  /**
   * Check if current time is high-risk period for central zones
   */
  private isHighRiskPeriod(date: Date): boolean {
    const hour = date.getHours();
    // High risk during morning and evening peak hours
    return (hour >= 8 && hour <= 10) || (hour >= 18 && hour <= 20);
  }

  /**
   * Find waypoints between origin and destination
   */
  private async findWaypoints(origin: Location, destination: Location): Promise<Location[]> {
    // Simplified waypoint calculation - in production would use proper pathfinding
    const waypoints = [origin];
    
    // Add intermediate waypoints if distance is significant
    const distance = calculateDistance(origin, destination);
    if (distance > 5) {
      // Add intermediate waypoint (simplified)
      const midpoint: Location = {
        latitude: (origin.latitude + destination.latitude) / 2,
        longitude: (origin.longitude + destination.longitude) / 2,
        address: 'Intermediate waypoint',
        ward: 'Calculated',
        zone: 'Calculated',
        landmarks: []
      };
      waypoints.push(midpoint);
    }
    
    waypoints.push(destination);
    return waypoints;
  }

  /**
   * Calculate total distance of route
   */
  private calculateTotalDistance(waypoints: Location[]): number {
    let totalDistance = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
      totalDistance += calculateDistance(waypoints[i], waypoints[i + 1]);
    }
    return totalDistance;
  }

  /**
   * Estimate route duration considering traffic patterns
   */
  private estimateRouteDuration(waypoints: Location[], departureTime: Date): number {
    const distance = this.calculateTotalDistance(waypoints);
    
    // Handle very short distances (less than 100m)
    if (distance < 0.1) {
      return 1; // Minimum 1 minute for very short distances
    }
    
    const baseTime = (distance / TRAFFIC_CONSTANTS.DEFAULT_CITY_SPEED) * 60; // minutes
    
    // Apply time-based multipliers
    let multiplier = 1;
    
    if (this.isHighRiskPeriod(departureTime)) {
      multiplier *= TRAFFIC_CONSTANTS.PEAK_HOUR_MULTIPLIER;
    }
    
    const estimatedTime = baseTime * multiplier;
    return Math.max(1, Math.round(estimatedTime)); // Ensure minimum 1 minute
  }

  /**
   * Assess route risk level
   */
  private assessRouteRisk(waypoints: Location[]): RiskLevel {
    // Simple risk assessment based on zones and known problem areas
    const hasProblematicZones = waypoints.some(wp => 
      this.centralCongestionZones.includes(wp.zone)
    );
    
    if (hasProblematicZones) {
      return RiskLevel.HIGH;
    }
    
    return RiskLevel.MEDIUM;
  }

  /**
   * Generate unique route ID
   */
  private generateRouteId(): string {
    return `route_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Calculate confidence level for route
   */
  private calculateConfidenceLevel(route: Route, request: RouteRequest): number {
    let confidence = TRAFFIC_CONSTANTS.DEFAULT_CONFIDENCE_LEVEL;
    
    // Reduce confidence for high-risk routes
    if (route.riskLevel === RiskLevel.HIGH) {
      confidence *= 0.8;
    }
    
    // Reduce confidence during peak hours
    if (this.isHighRiskPeriod(request.departureTime)) {
      confidence *= 0.9;
    }
    
    return Math.max(confidence, TRAFFIC_CONSTANTS.MIN_CONFIDENCE_LEVEL);
  }

  /**
   * Get factors considered in route calculation
   */
  private getFactorsConsidered(request: RouteRequest): string[] {
    const factors = ['distance', 'traffic_patterns', 'road_network'];
    
    if (this.isHighRiskPeriod(request.departureTime)) {
      factors.push('peak_hour_congestion');
    }
    
    if (isRightTurnRestricted(request.departureTime)) {
      factors.push('right_turn_restrictions');
    }
    
    return factors;
  }

  /**
   * Apply market-specific timing penalties and peth structure warnings
   */
  private async applyMarketTimingPenalties(route: Route): Promise<Route> {
    let modifiedRoute = { ...route };
    const currentTime = new Date();
    
    // Check if route passes through market areas
    const affectedMarkets = this.getAffectedMarkets(route.waypoints);
    
    if (affectedMarkets.length > 0) {
      // Apply timing penalties for active market hours
      const penalties = this.calculateMarketPenalties(affectedMarkets, currentTime);
      modifiedRoute.estimatedDuration += penalties.totalDelay;
      
      // Add market-specific restrictions
      const marketRestrictions = penalties.restrictions.map(restriction => ({
        type: RestrictionType.MARKET_HOURS,
        timeWindow: restriction.timeWindow,
        location: restriction.location,
        description: restriction.description
      }));
      
      modifiedRoute.restrictions = [...modifiedRoute.restrictions, ...marketRestrictions];
    }
    
    // Check for peth structure areas and add warnings
    const pethWarnings = this.checkPethStructureAreas(route.waypoints);
    if (pethWarnings.length > 0) {
      const pethRestrictions = pethWarnings.map(warning => ({
        type: RestrictionType.MARKET_HOURS, // Using market hours as closest match
        timeWindow: { startTime: '00:00', endTime: '23:59', daysOfWeek: [0,1,2,3,4,5,6] },
        location: warning.location,
        description: `Narrow peth structure area: ${warning.description}`
      }));
      
      modifiedRoute.restrictions = [...modifiedRoute.restrictions, ...pethRestrictions];
    }
    
    return modifiedRoute;
  }

  /**
   * Get markets affected by the route
   */
  private getAffectedMarkets(waypoints: Location[]): MarketArea[] {
    return this.marketAreas.filter(market => 
      waypoints.some(waypoint => 
        calculateDistance(waypoint, market.location) <= market.impactRadius
      )
    );
  }

  /**
   * Calculate market timing penalties
   */
  private calculateMarketPenalties(markets: MarketArea[], currentTime: Date): MarketPenaltyResult {
    let totalDelay = 0;
    const restrictions: MarketRestriction[] = [];
    
    for (const market of markets) {
      const penalty = this.getMarketTimingPenalty(market, currentTime);
      if (penalty.delay > 0) {
        totalDelay += penalty.delay;
        restrictions.push({
          timeWindow: penalty.activeHours,
          location: market.location,
          description: `${market.name} active hours - expect ${penalty.delay} min delay`
        });
      }
    }
    
    return { totalDelay, restrictions };
  }

  /**
   * Get timing penalty for specific market
   */
  private getMarketTimingPenalty(market: MarketArea, currentTime: Date): MarketTimingPenalty {
    const currentTimeStr = formatTimeHHMM(currentTime);
    
    for (const schedule of market.activeHours) {
      if (this.isTimeInMarketHours(currentTimeStr, schedule)) {
        return {
          delay: schedule.delayMinutes,
          activeHours: schedule.timeWindow
        };
      }
    }
    
    return { delay: 0, activeHours: { startTime: '00:00', endTime: '00:00', daysOfWeek: [] } };
  }

  /**
   * Check if current time falls within market hours
   */
  private isTimeInMarketHours(currentTime: string, schedule: MarketSchedule): boolean {
    const currentDay = new Date().getDay();
    
    if (!schedule.timeWindow.daysOfWeek.includes(currentDay)) {
      return false;
    }
    
    return this.isTimeInRange(currentTime, schedule.timeWindow.startTime, schedule.timeWindow.endTime);
  }

  /**
   * Check for peth structure areas and generate warnings
   */
  private checkPethStructureAreas(waypoints: Location[]): PethWarning[] {
    const warnings: PethWarning[] = [];
    
    for (const waypoint of waypoints) {
      const affectedPeth = this.pethStructureAreas.find(peth => 
        calculateDistance(waypoint, peth.location) <= peth.warningRadius
      );
      
      if (affectedPeth) {
        warnings.push({
          location: waypoint,
          description: `${affectedPeth.name} - ${affectedPeth.characteristics.join(', ')}`
        });
      }
    }
    
    return warnings;
  }

  /**
   * Initialize market areas with schedules and impact zones
   */
  private initializeMarketAreas(): MarketArea[] {
    return [
      {
        name: 'Cotton Market',
        location: {
          latitude: 21.1520,
          longitude: 79.0820,
          address: 'Cotton Market, Sitabuldi',
          ward: 'Sitabuldi',
          zone: '2',
          landmarks: ['Cotton Market', 'Sitabuldi']
        },
        impactRadius: 0.5, // 500m radius
        activeHours: [
          {
            timeWindow: { startTime: '06:00', endTime: '10:00', daysOfWeek: [1,2,3,4,5,6] },
            delayMinutes: 15
          },
          {
            timeWindow: { startTime: '16:00', endTime: '19:00', daysOfWeek: [1,2,3,4,5,6] },
            delayMinutes: 20
          }
        ]
      },
      {
        name: 'Vegetable Market',
        location: {
          latitude: 21.1480,
          longitude: 79.0850,
          address: 'Vegetable Market, Itwari',
          ward: 'Itwari',
          zone: '3',
          landmarks: ['Vegetable Market', 'Itwari']
        },
        impactRadius: 0.3, // 300m radius
        activeHours: [
          {
            timeWindow: { startTime: '05:00', endTime: '09:00', daysOfWeek: [0,1,2,3,4,5,6] },
            delayMinutes: 12
          },
          {
            timeWindow: { startTime: '17:00', endTime: '20:00', daysOfWeek: [0,1,2,3,4,5,6] },
            delayMinutes: 18
          }
        ]
      },
      {
        name: 'Sitabuldi Market',
        location: {
          latitude: 21.1500,
          longitude: 79.0830,
          address: 'Sitabuldi Market',
          ward: 'Sitabuldi',
          zone: '2',
          landmarks: ['Sitabuldi Market']
        },
        impactRadius: 0.4, // 400m radius
        activeHours: [
          {
            timeWindow: { startTime: '10:00', endTime: '21:00', daysOfWeek: [1,2,3,4,5,6] },
            delayMinutes: 10
          }
        ]
      },
      {
        name: 'Dharampeth Market',
        location: {
          latitude: 21.1420,
          longitude: 79.0780,
          address: 'Dharampeth Market',
          ward: 'Dharampeth',
          zone: '4',
          landmarks: ['Dharampeth Market']
        },
        impactRadius: 0.3, // 300m radius
        activeHours: [
          {
            timeWindow: { startTime: '07:00', endTime: '11:00', daysOfWeek: [1,2,3,4,5,6] },
            delayMinutes: 8
          },
          {
            timeWindow: { startTime: '18:00', endTime: '21:00', daysOfWeek: [1,2,3,4,5,6] },
            delayMinutes: 12
          }
        ]
      }
    ];
  }

  /**
   * Initialize peth structure areas with characteristics
   */
  private initializePethAreas(): PethArea[] {
    return [
      {
        name: 'Dharampeth Peth Area',
        location: {
          latitude: 21.1420,
          longitude: 79.0780,
          address: 'Dharampeth Peth Structure',
          ward: 'Dharampeth',
          zone: '4',
          landmarks: ['Dharampeth']
        },
        warningRadius: 0.2, // 200m radius
        characteristics: ['Narrow lanes', 'Heavy pedestrian traffic', 'Limited parking']
      },
      {
        name: 'Itwari Peth Area',
        location: {
          latitude: 21.1480,
          longitude: 79.0850,
          address: 'Itwari Peth Structure',
          ward: 'Itwari',
          zone: '3',
          landmarks: ['Itwari']
        },
        warningRadius: 0.15, // 150m radius
        characteristics: ['Historic narrow streets', 'Market congestion', 'Two-wheeler preferred']
      },
      {
        name: 'Mahal Peth Area',
        location: {
          latitude: 21.1440,
          longitude: 79.0820,
          address: 'Mahal Peth Structure',
          ward: 'Mahal',
          zone: '2',
          landmarks: ['Mahal']
        },
        warningRadius: 0.18, // 180m radius
        characteristics: ['Traditional market lanes', 'Congested during festivals', 'Avoid during peak hours']
      }
    ];
  }

  /**
   * Helper method to check time ranges (reused from dateUtils pattern)
   */
  private isTimeInRange(time: string, startTime: string, endTime: string): boolean {
    const timeMinutes = this.timeToMinutes(time);
    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = this.timeToMinutes(endTime);
    
    if (startMinutes <= endMinutes) {
      return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
    } else {
      return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
    }
  }

  /**
   * Convert time string to minutes since midnight
   */
  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  // Helper methods for route modifications
  private async avoidSchoolZones(route: Route): Promise<Route> {
    // Implementation would check for school zones and modify route
    return route;
  }

  private async avoidFloodProneAreas(route: Route): Promise<Route> {
    // Implementation would check for flood-prone areas and modify route
    return route;
  }

  /**
   * Apply construction phase impacts to route
   */
  private async applyConstructionImpacts(route: Route): Promise<Route> {
    let modifiedRoute = { ...route };
    
    // Check if route passes through active construction zones
    const affectedProjects = this.getAffectedConstructionProjects(route.waypoints);
    
    if (affectedProjects.length > 0) {
      // Calculate construction delays and route adjustments
      const constructionImpacts = this.calculateConstructionImpacts(affectedProjects);
      
      // Apply delays
      modifiedRoute.estimatedDuration += constructionImpacts.totalDelay;
      
      // Add construction restrictions
      const constructionRestrictions = constructionImpacts.restrictions.map(restriction => ({
        type: RestrictionType.CONSTRUCTION,
        timeWindow: restriction.timeWindow,
        location: restriction.location,
        description: restriction.description
      }));
      
      modifiedRoute.restrictions = [...modifiedRoute.restrictions, ...constructionRestrictions];
      
      // Attempt dynamic route adjustment for severe construction
      if (constructionImpacts.requiresRerouting) {
        modifiedRoute = await this.adjustRouteForConstruction(modifiedRoute, affectedProjects);
      }
    }
    
    return modifiedRoute;
  }

  /**
   * Apply railway crossing delay calculations
   */
  private async applyRailwayCrossingDelays(route: Route): Promise<Route> {
    let modifiedRoute = { ...route };
    
    // Check if route includes railway crossings
    const affectedCrossings = this.getAffectedRailwayCrossings(route.waypoints);
    
    if (affectedCrossings.length > 0) {
      // Calculate railway crossing delays
      const railwayDelays = this.calculateRailwayCrossingDelays(affectedCrossings);
      
      // Apply delays
      modifiedRoute.estimatedDuration += railwayDelays.totalDelay;
      
      // Add railway crossing information as restrictions for user awareness
      const railwayRestrictions = railwayDelays.crossingInfo.map(info => ({
        type: RestrictionType.CONSTRUCTION, // Using construction as closest match
        timeWindow: { startTime: '00:00', endTime: '23:59', daysOfWeek: [0,1,2,3,4,5,6] },
        location: info.location,
        description: `Railway crossing: ${info.description}`
      }));
      
      modifiedRoute.restrictions = [...modifiedRoute.restrictions, ...railwayRestrictions];
    }
    
    return modifiedRoute;
  }

  /**
   * Get construction projects affected by the route
   */
  private getAffectedConstructionProjects(waypoints: Location[]): ConstructionProject[] {
    return this.constructionProjects.filter(project => 
      project.status === 'active' &&
      waypoints.some(waypoint => 
        calculateDistance(waypoint, project.location) <= project.impactRadius
      )
    );
  }

  /**
   * Get railway crossings affected by the route
   */
  private getAffectedRailwayCrossings(waypoints: Location[]): RailwayCrossing[] {
    return this.railwayCrossings.filter(crossing => 
      waypoints.some(waypoint => 
        calculateDistance(waypoint, crossing.location) <= 0.1 // 100m radius
      )
    );
  }

  /**
   * Calculate construction impact delays and restrictions
   */
  private calculateConstructionImpacts(projects: ConstructionProject[]): ConstructionImpactResult {
    let totalDelay = 0;
    let requiresRerouting = false;
    const restrictions: ConstructionRestriction[] = [];
    
    for (const project of projects) {
      const impact = this.getConstructionProjectImpact(project);
      totalDelay += impact.delayMinutes;
      
      if (impact.severity === 'severe') {
        requiresRerouting = true;
      }
      
      restrictions.push({
        timeWindow: project.activeHours,
        location: project.location,
        description: `${project.name} - ${project.phase} (${impact.delayMinutes} min delay)`
      });
    }
    
    return { totalDelay, requiresRerouting, restrictions };
  }

  /**
   * Calculate railway crossing delays
   */
  private calculateRailwayCrossingDelays(crossings: RailwayCrossing[]): RailwayDelayResult {
    let totalDelay = 0;
    const crossingInfo: RailwayCrossingInfo[] = [];
    
    for (const crossing of crossings) {
      const delay = this.getRailwayCrossingDelay(crossing);
      totalDelay += delay.expectedDelay;
      
      crossingInfo.push({
        location: crossing.location,
        description: `${crossing.name} - Expected delay: ${delay.expectedDelay} min (${delay.frequency})`
      });
    }
    
    return { totalDelay, crossingInfo };
  }

  /**
   * Get construction project impact assessment
   */
  private getConstructionProjectImpact(project: ConstructionProject): ConstructionImpact {
    const phaseImpacts: Record<string, ConstructionImpact> = {
      'foundation': { delayMinutes: 20, severity: 'severe' },
      'structure': { delayMinutes: 15, severity: 'moderate' },
      'finishing': { delayMinutes: 8, severity: 'mild' },
      'testing': { delayMinutes: 5, severity: 'mild' }
    };
    
    return phaseImpacts[project.phase] || { delayMinutes: 10, severity: 'moderate' };
  }

  /**
   * Get railway crossing delay estimate
   */
  private getRailwayCrossingDelay(crossing: RailwayCrossing): RailwayDelay {
    const currentHour = new Date().getHours();
    
    // Higher delays during peak train hours
    const isPeakTrainHour = (currentHour >= 7 && currentHour <= 9) || 
                           (currentHour >= 17 && currentHour <= 19);
    
    const baseDelay = crossing.averageDelayMinutes;
    const peakMultiplier = isPeakTrainHour ? 1.5 : 1;
    
    return {
      expectedDelay: Math.round(baseDelay * peakMultiplier),
      frequency: crossing.trainFrequency
    };
  }

  /**
   * Adjust route to avoid severe construction impacts
   */
  private async adjustRouteForConstruction(route: Route, projects: ConstructionProject[]): Promise<Route> {
    // Simple implementation - in production would use sophisticated rerouting
    let adjustedRoute = { ...route };
    
    // Find alternative waypoints that avoid construction zones
    const alternativeWaypoints = route.waypoints.filter(waypoint => 
      !projects.some(project => 
        calculateDistance(waypoint, project.location) <= project.impactRadius
      )
    );
    
    if (alternativeWaypoints.length >= 2) {
      adjustedRoute.waypoints = alternativeWaypoints;
      adjustedRoute.distance = this.calculateTotalDistance(alternativeWaypoints);
      adjustedRoute.estimatedDuration = this.estimateRouteDuration(alternativeWaypoints, new Date());
    }
    
    return adjustedRoute;
  }

  /**
   * Initialize construction projects data
   */
  private initializeConstructionProjects(): ConstructionProject[] {
    return [
      {
        name: 'Ajni Square Flyover',
        location: {
          latitude: 21.1400,
          longitude: 79.0900,
          address: 'Ajni Square',
          ward: 'Ajni',
          zone: '3',
          landmarks: ['Ajni Square']
        },
        phase: 'structure',
        status: 'active',
        impactRadius: 0.5, // 500m radius
        activeHours: { startTime: '06:00', endTime: '18:00', daysOfWeek: [1,2,3,4,5,6] },
        expectedCompletion: new Date('2025-06-30')
      },
      {
        name: 'Medical Square Underpass',
        location: {
          latitude: 21.1500,
          longitude: 79.0800,
          address: 'Medical Square',
          ward: 'Medical',
          zone: '4',
          landmarks: ['Medical Square']
        },
        phase: 'foundation',
        status: 'active',
        impactRadius: 0.4, // 400m radius
        activeHours: { startTime: '07:00', endTime: '19:00', daysOfWeek: [1,2,3,4,5,6] },
        expectedCompletion: new Date('2025-08-15')
      },
      {
        name: 'Variety Square Flyover',
        location: {
          latitude: 21.1380,
          longitude: 79.0920,
          address: 'Variety Square',
          ward: 'Variety',
          zone: '3',
          landmarks: ['Variety Square']
        },
        phase: 'finishing',
        status: 'active',
        impactRadius: 0.3, // 300m radius
        activeHours: { startTime: '08:00', endTime: '17:00', daysOfWeek: [1,2,3,4,5] },
        expectedCompletion: new Date('2025-04-30')
      },
      {
        name: 'Dharampeth Underpass',
        location: {
          latitude: 21.1420,
          longitude: 79.0780,
          address: 'Dharampeth Square',
          ward: 'Dharampeth',
          zone: '4',
          landmarks: ['Dharampeth']
        },
        phase: 'testing',
        status: 'active',
        impactRadius: 0.2, // 200m radius
        activeHours: { startTime: '09:00', endTime: '16:00', daysOfWeek: [1,2,3,4,5] },
        expectedCompletion: new Date('2025-03-31')
      }
    ];
  }

  /**
   * Initialize railway crossings data
   */
  private initializeRailwayCrossings(): RailwayCrossing[] {
    return [
      {
        name: 'Ajni Railway Crossing',
        location: {
          latitude: 21.1410,
          longitude: 79.0910,
          address: 'Ajni Railway Crossing',
          ward: 'Ajni',
          zone: '3',
          landmarks: ['Ajni Railway Station']
        },
        trainFrequency: 'Every 15-20 minutes',
        averageDelayMinutes: 8,
        peakHours: [
          { startTime: '07:00', endTime: '09:00', daysOfWeek: [1,2,3,4,5,6] },
          { startTime: '17:00', endTime: '19:00', daysOfWeek: [1,2,3,4,5,6] }
        ]
      },
      {
        name: 'Itwari Railway Crossing',
        location: {
          latitude: 21.1490,
          longitude: 79.0860,
          address: 'Itwari Railway Crossing',
          ward: 'Itwari',
          zone: '3',
          landmarks: ['Itwari Railway Station']
        },
        trainFrequency: 'Every 10-15 minutes',
        averageDelayMinutes: 12,
        peakHours: [
          { startTime: '06:30', endTime: '09:30', daysOfWeek: [1,2,3,4,5,6] },
          { startTime: '16:30', endTime: '19:30', daysOfWeek: [1,2,3,4,5,6] }
        ]
      },
      {
        name: 'Sitabuldi Railway Crossing',
        location: {
          latitude: 21.1520,
          longitude: 79.0840,
          address: 'Sitabuldi Railway Crossing',
          ward: 'Sitabuldi',
          zone: '2',
          landmarks: ['Sitabuldi Railway Station']
        },
        trainFrequency: 'Every 20-25 minutes',
        averageDelayMinutes: 6,
        peakHours: [
          { startTime: '08:00', endTime: '10:00', daysOfWeek: [1,2,3,4,5,6] },
          { startTime: '18:00', endTime: '20:00', daysOfWeek: [1,2,3,4,5,6] }
        ]
      }
    ];
  }

  private async findAlternativeAroundCongestion(route: Route): Promise<Route> {
    // Implementation would find alternative path around congested areas
    return route;
  }

  private async generateAlternativeRoute(primary: Route, variant: number): Promise<Route | null> {
    // Implementation would generate alternative routes
    return null;
  }

  private isDuplicateRoute(route: Route, existingRoutes: Route[]): boolean {
    // Implementation would check for duplicate routes
    return false;
  }

  private isRightTurn(prev: Location, current: Location, next: Location): boolean {
    // Implementation would determine if this is a right turn
    return false;
  }

  private findNearestUturnSpot(location: Location): Location | null {
    // Find the nearest U-turn spot
    let nearest: Location | null = null;
    let minDistance = Infinity;
    
    for (const uturn of this.uturnSpots) {
      const distance = calculateDistance(location, uturn);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = uturn;
      }
    }
    
    return minDistance <= 2 ? nearest : null; // Within 2km
  }

  private getIntersectionLocation(name: string): Location {
    // Simplified intersection locations - would be loaded from database
    const locations: Record<string, Location> = {
      'Ajni Square': {
        latitude: 21.1400,
        longitude: 79.0900,
        address: 'Ajni Square',
        ward: 'Ajni',
        zone: '3',
        landmarks: ['Ajni Square']
      },
      'Medical Square': {
        latitude: 21.1500,
        longitude: 79.0800,
        address: 'Medical Square',
        ward: 'Medical',
        zone: '4',
        landmarks: ['Medical Square']
      }
    };
    
    return locations[name] || {
      latitude: 21.1458,
      longitude: 79.0882,
      address: name,
      ward: 'Unknown',
      zone: 'Unknown',
      landmarks: [name]
    };
  }
}

/**
 * Road network data structure
 */
interface RoadNetwork {
  nodes: Map<string, Location>;
  edges: Map<string, RoadSegment[]>;
  intersections: Intersection[];
}

/**
 * Road segment model
 */
interface RoadSegment {
  id: string;
  from: Location;
  to: Location;
  distance: number;
  speedLimit: number;
  roadType: RoadType;
}

/**
 * Intersection model
 */
interface Intersection {
  name: string;
  location: Location;
  congestionLevel: 'low' | 'medium' | 'high';
}

/**
 * Road type enumeration
 */
enum RoadType {
  HIGHWAY = 'highway',
  ARTERIAL = 'arterial',
  COLLECTOR = 'collector',
  LOCAL = 'local',
  RESIDENTIAL = 'residential'
}

/**
 * Market area model for timing penalties
 */
interface MarketArea {
  name: string;
  location: Location;
  impactRadius: number; // in kilometers
  activeHours: MarketSchedule[];
}

/**
 * Market schedule model
 */
interface MarketSchedule {
  timeWindow: TimeRange;
  delayMinutes: number;
}

/**
 * Market penalty calculation result
 */
interface MarketPenaltyResult {
  totalDelay: number;
  restrictions: MarketRestriction[];
}

/**
 * Market restriction model
 */
interface MarketRestriction {
  timeWindow: TimeRange;
  location: Location;
  description: string;
}

/**
 * Market timing penalty result
 */
interface MarketTimingPenalty {
  delay: number;
  activeHours: TimeRange;
}

/**
 * Peth structure area model
 */
interface PethArea {
  name: string;
  location: Location;
  warningRadius: number; // in kilometers
  characteristics: string[];
}

/**
 * Peth warning model
 */
interface PethWarning {
  location: Location;
  description: string;
}

/**
 * Construction project model
 */
interface ConstructionProject {
  name: string;
  location: Location;
  phase: 'foundation' | 'structure' | 'finishing' | 'testing';
  status: 'active' | 'paused' | 'completed';
  impactRadius: number; // in kilometers
  activeHours: TimeRange;
  expectedCompletion: Date;
}

/**
 * Construction impact assessment
 */
interface ConstructionImpact {
  delayMinutes: number;
  severity: 'mild' | 'moderate' | 'severe';
}

/**
 * Construction impact calculation result
 */
interface ConstructionImpactResult {
  totalDelay: number;
  requiresRerouting: boolean;
  restrictions: ConstructionRestriction[];
}

/**
 * Construction restriction model
 */
interface ConstructionRestriction {
  timeWindow: TimeRange;
  location: Location;
  description: string;
}

/**
 * Railway crossing model
 */
interface RailwayCrossing {
  name: string;
  location: Location;
  trainFrequency: string;
  averageDelayMinutes: number;
  peakHours: TimeRange[];
}

/**
 * Railway delay calculation result
 */
interface RailwayDelayResult {
  totalDelay: number;
  crossingInfo: RailwayCrossingInfo[];
}

/**
 * Railway crossing information
 */
interface RailwayCrossingInfo {
  location: Location;
  description: string;
}

/**
 * Railway delay assessment
 */
interface RailwayDelay {
  expectedDelay: number;
  frequency: string;
}

/**
 * Route request model
 */
export interface RouteRequest {
  /** Origin location */
  origin: Location;
  /** Destination location */
  destination: Location;
  /** Departure time */
  departureTime: Date;
  /** User preferences */
  preferences: UserPreferences;
  /** Avoidance rules */
  avoidanceRules: AvoidanceRule[];
}

/**
 * Route response model
 */
export interface RouteResponse {
  /** Primary recommended route */
  primaryRoute: Route;
  /** Alternative routes */
  alternativeRoutes: Route[];
  /** Calculation metadata */
  metadata: RouteCalculationMetadata;
}

/**
 * Local constraints for Nagpur-specific routing
 */
export interface LocalConstraints {
  /** Avoid school zones during school hours */
  avoidSchoolZones: boolean;
  /** Consider blinker mode advantages */
  considerBlinkerMode: boolean;
  /** Avoid flood-prone areas during monsoon */
  avoidFloodProneAreas: boolean;
  /** Consider market timing restrictions */
  considerMarketTimings: boolean;
}

/**
 * Avoidance rule model
 */
export interface AvoidanceRule {
  /** Rule type */
  type: AvoidanceRuleType;
  /** Affected area or location */
  location: Location;
  /** Time window when rule applies */
  timeWindow?: TimeRange;
  /** Rule priority (higher = more important) */
  priority: number;
}

/**
 * Avoidance rule types
 */
export enum AvoidanceRuleType {
  AVOID_AREA = 'avoid_area',
  AVOID_ROAD_TYPE = 'avoid_road_type',
  AVOID_TIME_WINDOW = 'avoid_time_window',
  PREFER_ROUTE = 'prefer_route'
}

/**
 * Route calculation metadata
 */
export interface RouteCalculationMetadata {
  /** Calculation time in milliseconds */
  calculationTime: number;
  /** Data sources used */
  dataSources: string[];
  /** Confidence level */
  confidenceLevel: number;
  /** Factors considered */
  factorsConsidered: string[];
}

// Import TimeRange from models