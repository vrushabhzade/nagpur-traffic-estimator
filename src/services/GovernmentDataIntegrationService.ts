/**
 * Government Data Source Integration Service
 * Handles integration with E-challan system, construction project feeds, and traffic enforcement data
 */

import { Location } from '../models';

/**
 * E-challan violation types
 */
export enum ViolationType {
  SPEED_LIMIT = 'speed_limit',
  HELMET = 'helmet',
  SEATBELT = 'seatbelt',
  SIGNAL_JUMP = 'signal_jump',
  WRONG_SIDE = 'wrong_side',
  NO_PARKING = 'no_parking',
  OVERLOADING = 'overloading',
  DOCUMENTS = 'documents',
  MOBILE_PHONE = 'mobile_phone',
  DRUNK_DRIVING = 'drunk_driving'
}

/**
 * E-challan violation record
 */
export interface EChallanViolation {
  /** Violation ID */
  id: string;
  /** Vehicle number */
  vehicleNumber: string;
  /** Violation type */
  violationType: ViolationType;
  /** Location of violation */
  location: Location;
  /** Date and time of violation */
  timestamp: Date;
  /** Fine amount */
  fineAmount: number;
  /** Camera/Officer ID */
  sourceId: string;
  /** Violation status */
  status: 'pending' | 'paid' | 'disputed' | 'cancelled';
  /** Additional details */
  details?: string;
}

/**
 * Construction project status
 */
export enum ConstructionStatus {
  PLANNED = 'planned',
  IN_PROGRESS = 'in_progress',
  DELAYED = 'delayed',
  COMPLETED = 'completed',
  SUSPENDED = 'suspended'
}

/**
 * Construction project information
 */
export interface ConstructionProject {
  /** Project ID */
  id: string;
  /** Project name */
  name: string;
  /** Project type (flyover, underpass, road widening, etc.) */
  type: string;
  /** Project location */
  location: Location;
  /** Current status */
  status: ConstructionStatus;
  /** Start date */
  startDate: Date;
  /** Expected completion date */
  expectedCompletionDate: Date;
  /** Actual completion date (if completed) */
  actualCompletionDate?: Date;
  /** Progress percentage (0-100) */
  progressPercentage: number;
  /** Affected roads/areas */
  affectedAreas: string[];
  /** Traffic impact description */
  trafficImpact: string;
  /** Alternative routes suggested */
  alternativeRoutes: string[];
  /** Contractor information */
  contractor: string;
  /** Budget allocated */
  budget: number;
}

/**
 * Traffic enforcement drive information
 */
export interface EnforcementDrive {
  /** Drive ID */
  id: string;
  /** Drive name/title */
  title: string;
  /** Focus area (helmet checking, speed limit, etc.) */
  focusArea: ViolationType[];
  /** Drive location */
  location: Location;
  /** Start date and time */
  startTime: Date;
  /** End date and time */
  endTime: Date;
  /** Number of officers deployed */
  officersDeployed: number;
  /** Number of violations detected */
  violationsDetected: number;
  /** Total fine amount collected */
  totalFineAmount: number;
  /** Drive status */
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  /** Additional notes */
  notes?: string;
}

/**
 * Government API configuration
 */
export interface GovernmentAPIConfig {
  /** E-challan system API endpoint */
  echallanApiEndpoint: string;
  /** Construction projects API endpoint */
  constructionApiEndpoint: string;
  /** Traffic enforcement API endpoint */
  enforcementApiEndpoint: string;
  /** API authentication token */
  authToken: string;
  /** Request timeout in milliseconds */
  requestTimeout: number;
  /** Cache timeout in milliseconds */
  cacheTimeout: number;
}

/**
 * Violation pattern analysis
 */
export interface ViolationPattern {
  /** Location of violations */
  location: Location;
  /** Violation type */
  violationType: ViolationType;
  /** Number of violations in time period */
  violationCount: number;
  /** Time period (in days) */
  timePeriod: number;
  /** Peak hours for violations */
  peakHours: number[];
  /** Average fine amount */
  averageFineAmount: number;
  /** Trend (increasing, decreasing, stable) */
  trend: 'increasing' | 'decreasing' | 'stable';
}

/**
 * Service for integrating with government data sources
 */
export class GovernmentDataIntegrationService {
  private config: GovernmentAPIConfig;
  private echallanCache: Map<string, EChallanViolation[]>;
  private constructionCache: Map<string, ConstructionProject[]>;
  private enforcementCache: Map<string, EnforcementDrive[]>;
  private lastCacheUpdate: Map<string, Date>;

  constructor(config?: Partial<GovernmentAPIConfig>) {
    this.config = {
      echallanApiEndpoint: process.env.ECHALLAN_API_ENDPOINT || 'https://api.nagpurtraffic.gov.in/echallan',
      constructionApiEndpoint: process.env.CONSTRUCTION_API_ENDPOINT || 'https://api.nagpurtraffic.gov.in/construction',
      enforcementApiEndpoint: process.env.ENFORCEMENT_API_ENDPOINT || 'https://api.nagpurtraffic.gov.in/enforcement',
      authToken: process.env.GOVT_API_TOKEN || 'demo_token',
      requestTimeout: 10000, // 10 seconds
      cacheTimeout: 300000, // 5 minutes
      ...config
    };

    this.echallanCache = new Map();
    this.constructionCache = new Map();
    this.enforcementCache = new Map();
    this.lastCacheUpdate = new Map();
  }

  /**
   * Fetch E-challan violations for a specific area and time period
   */
  async getEChallanViolations(
    area: string,
    startDate: Date,
    endDate: Date
  ): Promise<EChallanViolation[]> {
    const cacheKey = `echallan_${area}_${startDate.toISOString()}_${endDate.toISOString()}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      return this.echallanCache.get(cacheKey) || [];
    }

    try {
      // In a real implementation, this would make an actual API call
      const violations = await this.fetchEChallanFromAPI(area, startDate, endDate);
      
      // Cache the results
      this.echallanCache.set(cacheKey, violations);
      this.lastCacheUpdate.set(cacheKey, new Date());
      
      return violations;
    } catch (error) {
      console.error('Failed to fetch E-challan data:', error);
      // Return cached data if available, otherwise empty array
      return this.echallanCache.get(cacheKey) || [];
    }
  }

  /**
   * Simulate E-challan API call (replace with actual API integration)
   */
  private async fetchEChallanFromAPI(
    area: string,
    startDate: Date,
    endDate: Date
  ): Promise<EChallanViolation[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200));

    // Generate mock E-challan data for demonstration
    const violations: EChallanViolation[] = [];
    const violationTypes = Object.values(ViolationType);
    const locations = this.getNagpurLocations();
    
    // Generate 10-50 violations for the time period
    const violationCount = 10 + Math.floor(Math.random() * 40);
    
    for (let i = 0; i < violationCount; i++) {
      const randomDate = new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
      const violationType = violationTypes[Math.floor(Math.random() * violationTypes.length)];
      const location = locations[Math.floor(Math.random() * locations.length)];
      
      violations.push({
        id: `echallan_${Date.now()}_${i}`,
        vehicleNumber: this.generateVehicleNumber(),
        violationType,
        location,
        timestamp: randomDate,
        fineAmount: this.getFineAmount(violationType),
        sourceId: `CAM_${Math.floor(Math.random() * 100).toString().padStart(3, '0')}`,
        status: Math.random() > 0.3 ? 'pending' : 'paid',
        details: `${violationType} violation detected at ${location.address}`
      });
    }

    return violations;
  }

  /**
   * Get construction project status feeds
   */
  async getConstructionProjects(status?: ConstructionStatus): Promise<ConstructionProject[]> {
    const cacheKey = `construction_${status || 'all'}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      return this.constructionCache.get(cacheKey) || [];
    }

    try {
      const projects = await this.fetchConstructionFromAPI(status);
      
      // Cache the results
      this.constructionCache.set(cacheKey, projects);
      this.lastCacheUpdate.set(cacheKey, new Date());
      
      return projects;
    } catch (error) {
      console.error('Failed to fetch construction data:', error);
      return this.constructionCache.get(cacheKey) || [];
    }
  }

  /**
   * Simulate construction API call (replace with actual API integration)
   */
  private async fetchConstructionFromAPI(status?: ConstructionStatus): Promise<ConstructionProject[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 150));

    // Generate mock construction project data
    const projects: ConstructionProject[] = [
      {
        id: 'proj_001',
        name: 'Ajni Square Flyover',
        type: 'flyover',
        location: {
          latitude: 21.1458,
          longitude: 79.0882,
          address: 'Ajni Square, Nagpur',
          ward: '45',
          zone: '8',
          landmarks: ['Ajni Square', 'Railway Station']
        },
        status: ConstructionStatus.IN_PROGRESS,
        startDate: new Date('2023-06-01'),
        expectedCompletionDate: new Date('2024-12-31'),
        progressPercentage: 65,
        affectedAreas: ['Ajni Square', 'Railway Station Road', 'Central Avenue'],
        trafficImpact: 'Heavy traffic congestion during peak hours, alternate routes recommended',
        alternativeRoutes: ['Via Medical Square', 'Via Variety Square'],
        contractor: 'Nagpur Infrastructure Ltd.',
        budget: 50000000
      },
      {
        id: 'proj_002',
        name: 'Medical Square Underpass',
        type: 'underpass',
        location: {
          latitude: 21.1520,
          longitude: 79.0850,
          address: 'Medical Square, Nagpur',
          ward: '52',
          zone: '5',
          landmarks: ['Medical Square', 'Government Medical College']
        },
        status: ConstructionStatus.PLANNED,
        startDate: new Date('2024-03-01'),
        expectedCompletionDate: new Date('2025-08-31'),
        progressPercentage: 0,
        affectedAreas: ['Medical Square', 'Civil Lines', 'Seminary Hills Road'],
        trafficImpact: 'Major traffic disruption expected, diversions will be in place',
        alternativeRoutes: ['Via Seminary Hills', 'Via Civil Lines'],
        contractor: 'Maharashtra Road Development Corporation',
        budget: 75000000
      },
      {
        id: 'proj_003',
        name: 'Variety Square Road Widening',
        type: 'road_widening',
        location: {
          latitude: 21.1400,
          longitude: 79.0900,
          address: 'Variety Square, Nagpur',
          ward: '42',
          zone: '4',
          landmarks: ['Variety Square', 'Residency Road']
        },
        status: ConstructionStatus.DELAYED,
        startDate: new Date('2023-01-15'),
        expectedCompletionDate: new Date('2024-06-30'),
        progressPercentage: 40,
        affectedAreas: ['Variety Square', 'Residency Road', 'Dharampeth'],
        trafficImpact: 'Lane restrictions causing moderate delays',
        alternativeRoutes: ['Via Dharampeth', 'Via Sitabuldi'],
        contractor: 'City Infrastructure Works',
        budget: 25000000
      }
    ];

    // Filter by status if specified
    if (status) {
      return projects.filter(project => project.status === status);
    }

    return projects;
  }

  /**
   * Get traffic enforcement drive data
   */
  async getEnforcementDrives(
    startDate: Date,
    endDate: Date,
    location?: Location
  ): Promise<EnforcementDrive[]> {
    const cacheKey = `enforcement_${startDate.toISOString()}_${endDate.toISOString()}_${location?.address || 'all'}`;
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      return this.enforcementCache.get(cacheKey) || [];
    }

    try {
      const drives = await this.fetchEnforcementFromAPI(startDate, endDate, location);
      
      // Cache the results
      this.enforcementCache.set(cacheKey, drives);
      this.lastCacheUpdate.set(cacheKey, new Date());
      
      return drives;
    } catch (error) {
      console.error('Failed to fetch enforcement data:', error);
      return this.enforcementCache.get(cacheKey) || [];
    }
  }

  /**
   * Simulate enforcement API call (replace with actual API integration)
   */
  private async fetchEnforcementFromAPI(
    startDate: Date,
    endDate: Date,
    location?: Location
  ): Promise<EnforcementDrive[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));

    // Generate mock enforcement drive data
    const drives: EnforcementDrive[] = [];
    const locations = this.getNagpurLocations();
    const focusAreas = [
      [ViolationType.HELMET],
      [ViolationType.SPEED_LIMIT],
      [ViolationType.SEATBELT, ViolationType.DOCUMENTS],
      [ViolationType.SIGNAL_JUMP, ViolationType.WRONG_SIDE],
      [ViolationType.MOBILE_PHONE, ViolationType.DRUNK_DRIVING]
    ];

    // Generate 3-8 enforcement drives for the time period
    const driveCount = 3 + Math.floor(Math.random() * 5);
    
    for (let i = 0; i < driveCount; i++) {
      const driveLocation = location || locations[Math.floor(Math.random() * locations.length)];
      const focusArea = focusAreas[Math.floor(Math.random() * focusAreas.length)];
      const startTime = new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
      const endTime = new Date(startTime.getTime() + (2 + Math.random() * 4) * 60 * 60 * 1000); // 2-6 hours
      
      const violationsDetected = Math.floor(Math.random() * 100) + 10;
      const avgFine = focusArea.reduce((sum, type) => sum + this.getFineAmount(type), 0) / focusArea.length;
      
      drives.push({
        id: `drive_${Date.now()}_${i}`,
        title: `${focusArea.map(f => f.replace('_', ' ')).join(' & ')} checking drive`,
        focusArea,
        location: driveLocation,
        startTime,
        endTime,
        officersDeployed: Math.floor(Math.random() * 10) + 5,
        violationsDetected,
        totalFineAmount: violationsDetected * avgFine,
        status: endTime < new Date() ? 'completed' : 'active',
        notes: `Enforcement drive at ${driveLocation.address} focusing on ${focusArea.join(', ')}`
      });
    }

    return drives;
  }

  /**
   * Analyze violation patterns for traffic behavior insights
   */
  async analyzeViolationPatterns(
    area: string,
    timePeriodDays: number = 30
  ): Promise<ViolationPattern[]> {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - timePeriodDays * 24 * 60 * 60 * 1000);
    
    const violations = await this.getEChallanViolations(area, startDate, endDate);
    
    // Group violations by location and type
    const patternMap = new Map<string, {
      location: Location;
      violationType: ViolationType;
      violations: EChallanViolation[];
    }>();

    for (const violation of violations) {
      const key = `${violation.location.address}_${violation.violationType}`;
      if (!patternMap.has(key)) {
        patternMap.set(key, {
          location: violation.location,
          violationType: violation.violationType,
          violations: []
        });
      }
      patternMap.get(key)!.violations.push(violation);
    }

    // Analyze patterns
    const patterns: ViolationPattern[] = [];
    
    for (const [key, data] of patternMap.entries()) {
      const violationCount = data.violations.length;
      
      // Calculate peak hours
      const hourCounts = new Array(24).fill(0);
      let totalFineAmount = 0;
      
      for (const violation of data.violations) {
        const hour = violation.timestamp.getHours();
        hourCounts[hour]++;
        totalFineAmount += violation.fineAmount;
      }
      
      const peakHours = hourCounts
        .map((count, hour) => ({ hour, count }))
        .filter(item => item.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)
        .map(item => item.hour);

      // Calculate trend (simplified)
      const firstHalf = data.violations.filter(v => 
        v.timestamp.getTime() < startDate.getTime() + (timePeriodDays * 24 * 60 * 60 * 1000) / 2
      ).length;
      const secondHalf = violationCount - firstHalf;
      
      let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
      if (secondHalf > firstHalf * 1.2) {
        trend = 'increasing';
      } else if (secondHalf < firstHalf * 0.8) {
        trend = 'decreasing';
      }

      patterns.push({
        location: data.location,
        violationType: data.violationType,
        violationCount,
        timePeriod: timePeriodDays,
        peakHours,
        averageFineAmount: totalFineAmount / violationCount,
        trend
      });
    }

    return patterns.sort((a, b) => b.violationCount - a.violationCount);
  }

  /**
   * Get construction project impact on traffic
   */
  async getConstructionTrafficImpact(projectId: string): Promise<{
    project: ConstructionProject;
    estimatedDelayMinutes: number;
    affectedRoutes: string[];
    alternativeRoutes: string[];
    impactLevel: 'low' | 'medium' | 'high' | 'severe';
  } | null> {
    const projects = await this.getConstructionProjects();
    const project = projects.find(p => p.id === projectId);
    
    if (!project) {
      return null;
    }

    // Calculate impact based on project type and progress
    let estimatedDelayMinutes = 0;
    let impactLevel: 'low' | 'medium' | 'high' | 'severe' = 'low';

    switch (project.type) {
      case 'flyover':
        estimatedDelayMinutes = 15 + (project.progressPercentage / 100) * 20;
        impactLevel = project.progressPercentage > 50 ? 'high' : 'medium';
        break;
      case 'underpass':
        estimatedDelayMinutes = 20 + (project.progressPercentage / 100) * 25;
        impactLevel = project.progressPercentage > 30 ? 'severe' : 'high';
        break;
      case 'road_widening':
        estimatedDelayMinutes = 5 + (project.progressPercentage / 100) * 15;
        impactLevel = project.progressPercentage > 70 ? 'medium' : 'low';
        break;
      default:
        estimatedDelayMinutes = 10;
        impactLevel = 'medium';
    }

    return {
      project,
      estimatedDelayMinutes,
      affectedRoutes: project.affectedAreas,
      alternativeRoutes: project.alternativeRoutes,
      impactLevel
    };
  }

  /**
   * Check if cache is valid
   */
  private isCacheValid(cacheKey: string): boolean {
    const lastUpdate = this.lastCacheUpdate.get(cacheKey);
    if (!lastUpdate) {
      return false;
    }
    
    return Date.now() - lastUpdate.getTime() < this.config.cacheTimeout;
  }

  /**
   * Get common Nagpur locations for mock data
   */
  private getNagpurLocations(): Location[] {
    return [
      {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Ajni Square, Nagpur',
        ward: '45',
        zone: '8',
        landmarks: ['Ajni Square']
      },
      {
        latitude: 21.1520,
        longitude: 79.0850,
        address: 'Medical Square, Nagpur',
        ward: '52',
        zone: '5',
        landmarks: ['Medical Square']
      },
      {
        latitude: 21.1400,
        longitude: 79.0900,
        address: 'Variety Square, Nagpur',
        ward: '42',
        zone: '4',
        landmarks: ['Variety Square']
      },
      {
        latitude: 21.1350,
        longitude: 79.0750,
        address: 'Dharampeth Square, Nagpur',
        ward: '38',
        zone: '3',
        landmarks: ['Dharampeth']
      },
      {
        latitude: 21.1500,
        longitude: 79.0800,
        address: 'Sitabuldi, Nagpur',
        ward: '40',
        zone: '4',
        landmarks: ['Sitabuldi']
      }
    ];
  }

  /**
   * Generate random vehicle number for mock data
   */
  private generateVehicleNumber(): string {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    
    // Format: MH31AB1234
    return `MH31${letters[Math.floor(Math.random() * letters.length)]}${letters[Math.floor(Math.random() * letters.length)]}${numbers[Math.floor(Math.random() * numbers.length)]}${numbers[Math.floor(Math.random() * numbers.length)]}${numbers[Math.floor(Math.random() * numbers.length)]}${numbers[Math.floor(Math.random() * numbers.length)]}`;
  }

  /**
   * Get fine amount for violation type
   */
  private getFineAmount(violationType: ViolationType): number {
    const fineAmounts: Record<ViolationType, number> = {
      [ViolationType.SPEED_LIMIT]: 1000,
      [ViolationType.HELMET]: 500,
      [ViolationType.SEATBELT]: 500,
      [ViolationType.SIGNAL_JUMP]: 1000,
      [ViolationType.WRONG_SIDE]: 1000,
      [ViolationType.NO_PARKING]: 200,
      [ViolationType.OVERLOADING]: 2000,
      [ViolationType.DOCUMENTS]: 500,
      [ViolationType.MOBILE_PHONE]: 1000,
      [ViolationType.DRUNK_DRIVING]: 5000
    };

    return fineAmounts[violationType] || 500;
  }

  /**
   * Clear all caches
   */
  clearCache(): void {
    this.echallanCache.clear();
    this.constructionCache.clear();
    this.enforcementCache.clear();
    this.lastCacheUpdate.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    echallanEntries: number;
    constructionEntries: number;
    enforcementEntries: number;
    totalCacheSize: number;
  } {
    return {
      echallanEntries: this.echallanCache.size,
      constructionEntries: this.constructionCache.size,
      enforcementEntries: this.enforcementCache.size,
      totalCacheSize: this.echallanCache.size + this.constructionCache.size + this.enforcementCache.size
    };
  }
}