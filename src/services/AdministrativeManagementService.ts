import { TrafficZone } from '../models/TrafficZone';
import { 
  Ward, 
  ConstructionProject, 
  EnforcementPattern,
  ZoneUpdateRequest,
  WardMappingUpdateRequest,
  ConstructionUpdateRequest,
  EnforcementUpdateRequest,
  ConstructionPhase,
  EnforcementType
} from '../models/AdministrativeData';
import {
  FloodZone,
  MarketSchedule,
  TrafficPolicy,
  FloodZoneUpdateRequest,
  MarketScheduleUpdateRequest,
  TrafficPolicyUpdateRequest,
  MarketType,
  Season,
  PolicyType
} from '../models/SeasonalPolicyData';
import { Location } from '../models/Location';

/**
 * Administrative Management Service for zone and boundary management
 * Handles updates to eleven zones, 145 ward mappings, construction projects, enforcement patterns,
 * monsoon flood zones, market schedules, and traffic policies
 */
export class AdministrativeManagementService {
  private zones: Map<string, TrafficZone> = new Map();
  private wards: Map<string, Ward> = new Map();
  private constructionProjects: Map<string, ConstructionProject> = new Map();
  private enforcementPatterns: Map<string, EnforcementPattern> = new Map();
  private floodZones: Map<string, FloodZone> = new Map();
  private marketSchedules: Map<string, MarketSchedule> = new Map();
  private trafficPolicies: Map<string, TrafficPolicy> = new Map();

  constructor() {
    this.initializeDefaultData();
  }

  /**
   * Zone and boundary management methods
   */

  /**
   * Update zone information
   * Requirements: 7.1 - Allow modification of the eleven administrative zones
   */
  async updateZone(request: ZoneUpdateRequest): Promise<boolean> {
    try {
      const existingZone = this.zones.get(request.zoneId);
      if (!existingZone) {
        throw new Error(`Zone ${request.zoneId} not found`);
      }

      // Validate zone updates
      this.validateZoneUpdate(request);

      // Apply updates
      const updatedZone: TrafficZone = {
        ...existingZone,
        ...request.updates
      };

      this.zones.set(request.zoneId, updatedZone);

      // Log the update
      console.log(`Zone ${request.zoneId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update zone:', error);
      return false;
    }
  }

  /**
   * Update ward mappings
   * Requirements: 7.1 - Allow modification of 145 ward mappings
   */
  async updateWardMapping(request: WardMappingUpdateRequest): Promise<boolean> {
    try {
      const existingWard = this.wards.get(request.wardId);
      if (!existingWard) {
        throw new Error(`Ward ${request.wardId} not found`);
      }

      // Validate ward update
      this.validateWardUpdate(request);

      // Apply updates (excluding zoneId which is handled separately)
      const { zoneId: _, ...updatesWithoutZoneId } = request.updates;
      const updatedWard: Ward = {
        ...existingWard,
        ...updatesWithoutZoneId,
        lastUpdated: new Date()
      };

      // If zone is changing, update zone assignment
      if (request.newZoneId && request.newZoneId !== existingWard.zoneId) {
        updatedWard.zoneId = request.newZoneId;
        
        // Update zone ward lists
        this.updateZoneWardLists(existingWard.zoneId, request.newZoneId, request.wardId);
      } else {
        // Keep existing zone if no change requested
        updatedWard.zoneId = existingWard.zoneId;
      }

      this.wards.set(request.wardId, updatedWard);

      console.log(`Ward ${request.wardId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update ward mapping:', error);
      return false;
    }
  }

  /**
   * Get all zones
   */
  getAllZones(): TrafficZone[] {
    return Array.from(this.zones.values());
  }

  /**
   * Get all wards
   */
  getAllWards(): Ward[] {
    return Array.from(this.wards.values());
  }

  /**
   * Get wards by zone
   */
  getWardsByZone(zoneId: string): Ward[] {
    return Array.from(this.wards.values()).filter(ward => ward.zoneId === zoneId);
  }

  /**
   * Construction project management methods
   */

  /**
   * Update construction project status
   * Requirements: 7.2 - Enable updates to the eight flyover/underpass project statuses
   */
  async updateConstructionProject(request: ConstructionUpdateRequest): Promise<boolean> {
    try {
      const existingProject = this.constructionProjects.get(request.projectId);
      if (!existingProject) {
        throw new Error(`Construction project ${request.projectId} not found`);
      }

      // Validate construction update
      this.validateConstructionUpdate(request);

      // Apply updates
      const updatedProject: ConstructionProject = {
        ...existingProject,
        ...request.updates,
        lastUpdated: new Date()
      };

      this.constructionProjects.set(request.projectId, updatedProject);

      console.log(`Construction project ${request.projectId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update construction project:', error);
      return false;
    }
  }

  /**
   * Get all construction projects
   */
  getAllConstructionProjects(): ConstructionProject[] {
    return Array.from(this.constructionProjects.values());
  }

  /**
   * Get active construction projects
   */
  getActiveConstructionProjects(): ConstructionProject[] {
    return Array.from(this.constructionProjects.values())
      .filter(project => project.currentPhase !== ConstructionPhase.COMPLETED);
  }

  /**
   * Get construction projects by zone
   */
  getConstructionProjectsByZone(zoneId: string): ConstructionProject[] {
    return Array.from(this.constructionProjects.values())
      .filter(project => project.location.zone === zoneId);
  }

  /**
   * Enforcement pattern management methods
   */

  /**
   * Update enforcement patterns
   * Requirements: 7.3 - Allow integration of updated E-challan system data and violation hotspots
   */
  async updateEnforcementPattern(request: EnforcementUpdateRequest): Promise<boolean> {
    try {
      const existingPattern = this.enforcementPatterns.get(request.patternId);
      if (!existingPattern) {
        throw new Error(`Enforcement pattern ${request.patternId} not found`);
      }

      // Validate enforcement update
      this.validateEnforcementUpdate(request);

      // Apply updates
      const updatedPattern: EnforcementPattern = {
        ...existingPattern,
        ...request.updates,
        lastUpdated: new Date()
      };

      this.enforcementPatterns.set(request.patternId, updatedPattern);

      console.log(`Enforcement pattern ${request.patternId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update enforcement pattern:', error);
      return false;
    }
  }

  /**
   * Get all enforcement patterns
   */
  getAllEnforcementPatterns(): EnforcementPattern[] {
    return Array.from(this.enforcementPatterns.values());
  }

  /**
   * Get enforcement patterns by zone
   */
  getEnforcementPatternsByZone(zoneId: string): EnforcementPattern[] {
    return Array.from(this.enforcementPatterns.values())
      .filter(pattern => pattern.zoneId === zoneId);
  }

  /**
   * Get enforcement patterns by type
   */
  getEnforcementPatternsByType(type: EnforcementType): EnforcementPattern[] {
    return Array.from(this.enforcementPatterns.values())
      .filter(pattern => pattern.type === type);
  }

  /**
   * Seasonal and policy management methods
   */

  /**
   * Update monsoon flood zone mappings
   * Requirements: 7.4 - Support updates to monsoon flood zone mappings
   */
  async updateFloodZone(request: FloodZoneUpdateRequest): Promise<boolean> {
    try {
      const existingZone = this.floodZones.get(request.zoneId);
      if (!existingZone) {
        throw new Error(`Flood zone ${request.zoneId} not found`);
      }

      // Validate flood zone update
      this.validateFloodZoneUpdate(request);

      // Apply updates
      const updatedZone: FloodZone = {
        ...existingZone,
        ...request.updates,
        lastUpdated: new Date()
      };

      this.floodZones.set(request.zoneId, updatedZone);

      console.log(`Flood zone ${request.zoneId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update flood zone:', error);
      return false;
    }
  }

  /**
   * Update market timing schedules
   * Requirements: 7.4 - Add market timing schedule management
   */
  async updateMarketSchedule(request: MarketScheduleUpdateRequest): Promise<boolean> {
    try {
      const existingSchedule = this.marketSchedules.get(request.marketId);
      if (!existingSchedule) {
        throw new Error(`Market schedule ${request.marketId} not found`);
      }

      // Validate market schedule update
      this.validateMarketScheduleUpdate(request);

      // Apply updates
      const updatedSchedule: MarketSchedule = {
        ...existingSchedule,
        ...request.updates,
        lastUpdated: new Date()
      };

      this.marketSchedules.set(request.marketId, updatedSchedule);

      console.log(`Market schedule ${request.marketId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update market schedule:', error);
      return false;
    }
  }

  /**
   * Update traffic policies
   * Requirements: 7.5 - Accommodate updates to peak hour restrictions and signal timing changes
   */
  async updateTrafficPolicy(request: TrafficPolicyUpdateRequest): Promise<boolean> {
    try {
      const existingPolicy = this.trafficPolicies.get(request.policyId);
      if (!existingPolicy) {
        throw new Error(`Traffic policy ${request.policyId} not found`);
      }

      // Validate traffic policy update
      this.validateTrafficPolicyUpdate(request);

      // Apply updates
      const updatedPolicy: TrafficPolicy = {
        ...existingPolicy,
        ...request.updates,
        lastUpdated: new Date()
      };

      this.trafficPolicies.set(request.policyId, updatedPolicy);

      console.log(`Traffic policy ${request.policyId} updated by ${request.updatedBy}: ${request.reason}`);
      
      return true;
    } catch (error) {
      console.error('Failed to update traffic policy:', error);
      return false;
    }
  }

  /**
   * Get all flood zones
   */
  getAllFloodZones(): FloodZone[] {
    return Array.from(this.floodZones.values());
  }

  /**
   * Get flood zones by risk level
   */
  getFloodZonesByRiskLevel(minRiskLevel: number): FloodZone[] {
    return Array.from(this.floodZones.values())
      .filter(zone => zone.riskLevel >= minRiskLevel);
  }

  /**
   * Get all market schedules
   */
  getAllMarketSchedules(): MarketSchedule[] {
    return Array.from(this.marketSchedules.values());
  }

  /**
   * Get market schedules by type
   */
  getMarketSchedulesByType(type: MarketType): MarketSchedule[] {
    return Array.from(this.marketSchedules.values())
      .filter(schedule => schedule.type === type);
  }

  /**
   * Get all traffic policies
   */
  getAllTrafficPolicies(): TrafficPolicy[] {
    return Array.from(this.trafficPolicies.values());
  }

  /**
   * Get active traffic policies
   */
  getActiveTrafficPolicies(): TrafficPolicy[] {
    const now = new Date();
    return Array.from(this.trafficPolicies.values())
      .filter(policy => 
        policy.effectiveFrom <= now && 
        (!policy.effectiveTo || policy.effectiveTo >= now)
      );
  }

  /**
   * Get traffic policies by type
   */
  getTrafficPoliciesByType(type: PolicyType): TrafficPolicy[] {
    return Array.from(this.trafficPolicies.values())
      .filter(policy => policy.type === type);
  }

  /**
   * Get traffic policies affecting a zone
   */
  getTrafficPoliciesByZone(zoneId: string): TrafficPolicy[] {
    return Array.from(this.trafficPolicies.values())
      .filter(policy => policy.affectedZones.includes(zoneId));
  }

  /**
   * Get current season based on date
   */
  getCurrentSeason(date: Date = new Date()): Season {
    const month = date.getMonth() + 1; // getMonth() returns 0-11
    
    if (month >= 3 && month <= 6) {
      return Season.SUMMER;
    } else if (month >= 7 && month <= 9) {
      return Season.MONSOON;
    } else if (month >= 10 && month <= 11) {
      return Season.POST_MONSOON;
    } else {
      return Season.WINTER;
    }
  }

  /**
   * Private validation methods
   */

  private validateZoneUpdate(request: ZoneUpdateRequest): void {
    if (!request.zoneId || !request.updatedBy || !request.reason) {
      throw new Error('Zone update request missing required fields');
    }

    // Validate zone ID is within valid range (1-11)
    const zoneNum = parseInt(request.zoneId);
    if (isNaN(zoneNum) || zoneNum < 1 || zoneNum > 11) {
      throw new Error('Zone ID must be between 1 and 11');
    }

    // Validate updates don't contain invalid data
    if (request.updates.wards) {
      request.updates.wards.forEach(wardId => {
        const wardNum = parseInt(wardId);
        if (isNaN(wardNum) || wardNum < 1 || wardNum > 145) {
          throw new Error(`Invalid ward ID: ${wardId}. Must be between 1 and 145`);
        }
      });
    }
  }

  private validateWardUpdate(request: WardMappingUpdateRequest): void {
    if (!request.wardId || !request.updatedBy || !request.reason) {
      throw new Error('Ward update request missing required fields');
    }

    // Validate ward ID is within valid range (1-145)
    const wardNum = parseInt(request.wardId);
    if (isNaN(wardNum) || wardNum < 1 || wardNum > 145) {
      throw new Error('Ward ID must be between 1 and 145');
    }

    // Validate new zone ID if provided
    if (request.newZoneId) {
      const zoneNum = parseInt(request.newZoneId);
      if (isNaN(zoneNum) || zoneNum < 1 || zoneNum > 11) {
        throw new Error('Zone ID must be between 1 and 11');
      }
    }
  }

  private validateConstructionUpdate(request: ConstructionUpdateRequest): void {
    if (!request.projectId || !request.updatedBy || !request.reason) {
      throw new Error('Construction update request missing required fields');
    }

    // Validate traffic impact is within valid range
    if (request.updates.trafficImpact !== undefined) {
      if (request.updates.trafficImpact < 0 || request.updates.trafficImpact > 1) {
        throw new Error('Traffic impact must be between 0 and 1');
      }
    }
  }

  private validateEnforcementUpdate(request: EnforcementUpdateRequest): void {
    if (!request.patternId || !request.updatedBy || !request.reason) {
      throw new Error('Enforcement update request missing required fields');
    }

    // Validate zone ID if provided
    if (request.updates.zoneId) {
      const zoneNum = parseInt(request.updates.zoneId);
      if (isNaN(zoneNum) || zoneNum < 1 || zoneNum > 11) {
        throw new Error('Zone ID must be between 1 and 11');
      }
    }
  }

  private validateFloodZoneUpdate(request: FloodZoneUpdateRequest): void {
    if (!request.zoneId || !request.updatedBy || !request.reason) {
      throw new Error('Flood zone update request missing required fields');
    }

    // Validate risk level is within valid range
    if (request.updates.riskLevel !== undefined) {
      if (request.updates.riskLevel < 0 || request.updates.riskLevel > 1) {
        throw new Error('Risk level must be between 0 and 1');
      }
    }

    // Validate drainage capacity is positive
    if (request.updates.drainageCapacity !== undefined) {
      if (request.updates.drainageCapacity < 0) {
        throw new Error('Drainage capacity must be positive');
      }
    }
  }

  private validateMarketScheduleUpdate(request: MarketScheduleUpdateRequest): void {
    if (!request.marketId || !request.updatedBy || !request.reason) {
      throw new Error('Market schedule update request missing required fields');
    }

    // Validate peak traffic multiplier is reasonable
    if (request.updates.peakTrafficMultiplier !== undefined) {
      if (request.updates.peakTrafficMultiplier < 1 || request.updates.peakTrafficMultiplier > 5) {
        throw new Error('Peak traffic multiplier must be between 1 and 5');
      }
    }

    // Validate time slots format
    if (request.updates.operatingHours) {
      request.updates.operatingHours.forEach(slot => {
        if (!this.isValidTimeFormat(slot.startTime) || !this.isValidTimeFormat(slot.endTime)) {
          throw new Error('Invalid time format. Use HH:MM format');
        }
      });
    }
  }

  private validateTrafficPolicyUpdate(request: TrafficPolicyUpdateRequest): void {
    if (!request.policyId || !request.updatedBy || !request.reason) {
      throw new Error('Traffic policy update request missing required fields');
    }

    // Validate affected zones
    if (request.updates.affectedZones) {
      request.updates.affectedZones.forEach(zoneId => {
        const zoneNum = parseInt(zoneId);
        if (isNaN(zoneNum) || zoneNum < 1 || zoneNum > 11) {
          throw new Error(`Invalid zone ID: ${zoneId}. Must be between 1 and 11`);
        }
      });
    }

    // Validate effective dates
    if (request.updates.effectiveFrom && request.updates.effectiveTo) {
      if (request.updates.effectiveFrom >= request.updates.effectiveTo) {
        throw new Error('Effective from date must be before effective to date');
      }
    }
  }

  private isValidTimeFormat(time: string): boolean {
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(time);
  }

  private updateZoneWardLists(oldZoneId: string, newZoneId: string, wardId: string): void {
    // Remove ward from old zone
    const oldZone = this.zones.get(oldZoneId);
    if (oldZone) {
      oldZone.wards = oldZone.wards.filter(id => id !== wardId);
      this.zones.set(oldZoneId, oldZone);
    }

    // Add ward to new zone
    const newZone = this.zones.get(newZoneId);
    if (newZone) {
      if (!newZone.wards.includes(wardId)) {
        newZone.wards.push(wardId);
        this.zones.set(newZoneId, newZone);
      }
    }
  }

  /**
   * Initialize default data for Nagpur's administrative structure
   */
  private initializeDefaultData(): void {
    // Initialize sample zones (would be loaded from database in real implementation)
    for (let i = 1; i <= 11; i++) {
      const zone: TrafficZone = {
        id: i.toString(),
        name: `Zone ${i}`,
        inspector: `Inspector ${i}`,
        wards: [],
        boundaries: { coordinates: [] },
        characteristics: {
          baseCongestionLevel: 0.5,
          peakHourMultiplier: 1.5,
          schoolZoneDensity: 0.3,
          hasMarketAreas: i <= 5, // First 5 zones have markets
          constructionActivity: 0.2,
          enforcementLevel: 0.4
        }
      };
      this.zones.set(i.toString(), zone);
    }

    // Initialize sample wards (would be loaded from database in real implementation)
    for (let i = 1; i <= 145; i++) {
      const zoneId = Math.ceil(i / 13).toString(); // Distribute wards across zones
      const ward: Ward = {
        id: i.toString(),
        name: `Ward ${i}`,
        zoneId: zoneId,
        boundaries: { coordinates: [] },
        populationDensity: 1000 + (i * 10),
        lastUpdated: new Date()
      };
      this.wards.set(i.toString(), ward);
      
      // Add ward to zone
      const zone = this.zones.get(zoneId);
      if (zone) {
        zone.wards.push(i.toString());
      }
    }

    // Initialize sample construction projects (8 flyover/underpass projects)
    const constructionProjects = [
      'Ajni Square Flyover',
      'Medical Square Underpass', 
      'Variety Square Flyover',
      'Kasturchand Park Underpass',
      'Telephone Exchange Square Flyover',
      'Mankapur Ring Road Flyover',
      'Kamptee Road Underpass',
      'Wardha Road Flyover'
    ];

    constructionProjects.forEach((name, index) => {
      const project: ConstructionProject = {
        id: `CONST_${index + 1}`,
        name: name,
        type: index % 2 === 0 ? 'flyover' as any : 'underpass' as any,
        location: {
          latitude: 21.1458 + (index * 0.01),
          longitude: 79.0882 + (index * 0.01),
          address: `${name} Location`,
          ward: (index + 1).toString(),
          zone: Math.ceil((index + 1) / 2).toString(),
          landmarks: [name]
        },
        currentPhase: 'structure' as any,
        expectedCompletion: new Date(Date.now() + (365 * 24 * 60 * 60 * 1000)), // 1 year from now
        trafficImpact: 0.6 + (index * 0.05),
        affectedRoutes: [`Route_${index + 1}A`, `Route_${index + 1}B`],
        lastUpdated: new Date()
      };
      this.constructionProjects.set(project.id, project);
    });

    // Initialize flood zones
    const floodProneAreas = [
      'Nag River Basin',
      'Pili River Area', 
      'Ambazari Lake Vicinity',
      'Gorewada Area',
      'Mankapur Low-lying Areas'
    ];

    floodProneAreas.forEach((name, index) => {
      const floodZone: FloodZone = {
        id: `FLOOD_${index + 1}`,
        name: name,
        boundaries: { coordinates: [] },
        riskLevel: 0.3 + (index * 0.15),
        historicalFloods: [
          {
            date: new Date('2023-07-15'),
            waterLevel: 50 + (index * 10),
            duration: 4 + index,
            trafficImpact: 0.4 + (index * 0.1)
          }
        ],
        drainageCapacity: 1000 + (index * 200),
        lastUpdated: new Date()
      };
      this.floodZones.set(floodZone.id, floodZone);
    });

    // Initialize market schedules
    const markets = [
      { name: 'Cotton Market', type: MarketType.COTTON },
      { name: 'Vegetable Market', type: MarketType.VEGETABLE },
      { name: 'Wholesale Grain Market', type: MarketType.GRAIN },
      { name: 'Cloth Market Sitabuldi', type: MarketType.CLOTH }
    ];

    markets.forEach((market, index) => {
      const schedule: MarketSchedule = {
        id: `MARKET_${index + 1}`,
        name: market.name,
        location: {
          latitude: 21.1458 + (index * 0.005),
          longitude: 79.0882 + (index * 0.005),
          address: `${market.name} Location`,
          ward: (index + 10).toString(),
          zone: Math.ceil((index + 1) / 2).toString(),
          landmarks: [market.name]
        },
        type: market.type,
        operatingHours: [
          {
            startTime: '06:00',
            endTime: '18:00',
            daysOfWeek: [1, 2, 3, 4, 5, 6] // Monday to Saturday
          }
        ],
        peakHours: [
          {
            startTime: '08:00',
            endTime: '11:00',
            daysOfWeek: [1, 2, 3, 4, 5, 6]
          },
          {
            startTime: '15:00',
            endTime: '17:00',
            daysOfWeek: [1, 2, 3, 4, 5, 6]
          }
        ],
        seasonalVariations: [
          {
            season: Season.MONSOON,
            trafficMultiplier: 1.3,
            notes: 'Increased congestion due to weather'
          },
          {
            season: Season.WINTER,
            trafficMultiplier: 0.9,
            notes: 'Reduced traffic in pleasant weather'
          }
        ],
        peakTrafficMultiplier: 2.0,
        lastUpdated: new Date()
      };
      this.marketSchedules.set(schedule.id, schedule);
    });

    // Initialize traffic policies
    const policies = [
      {
        name: 'Peak Hour Heavy Vehicle Restriction',
        type: PolicyType.PEAK_HOUR_RESTRICTION,
        zones: ['1', '2', '3']
      },
      {
        name: 'Blinker Mode Signal Timing',
        type: PolicyType.SIGNAL_TIMING,
        zones: ['1', '2', '3', '4', '5']
      },
      {
        name: 'School Zone Speed Limit',
        type: PolicyType.SPEED_LIMIT,
        zones: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
      }
    ];

    policies.forEach((policy, index) => {
      const trafficPolicy: TrafficPolicy = {
        id: `POLICY_${index + 1}`,
        name: policy.name,
        type: policy.type,
        affectedZones: policy.zones,
        rules: [
          {
            id: `RULE_${index + 1}_1`,
            description: `${policy.name} - Primary Rule`,
            applicableTimeSlots: [
              {
                startTime: '08:00',
                endTime: '10:00',
                daysOfWeek: [1, 2, 3, 4, 5]
              },
              {
                startTime: '18:00',
                endTime: '20:00',
                daysOfWeek: [1, 2, 3, 4, 5]
              }
            ],
            applicableDays: [1, 2, 3, 4, 5],
            parameters: {
              speedLimit: policy.type === PolicyType.SPEED_LIMIT ? 30 : undefined,
              fineAmount: 500 + (index * 100)
            }
          }
        ],
        effectiveFrom: new Date('2024-01-01'),
        lastUpdated: new Date()
      };
      this.trafficPolicies.set(trafficPolicy.id, trafficPolicy);
    });
  }
}