import { describe, it, expect, beforeEach } from 'vitest';
import { AdministrativeManagementService } from './AdministrativeManagementService';
import { 
  ZoneUpdateRequest, 
  WardMappingUpdateRequest, 
  ConstructionUpdateRequest,
  EnforcementUpdateRequest,
  ConstructionPhase 
} from '../models/AdministrativeData';
import { 
  FloodZoneUpdateRequest, 
  MarketScheduleUpdateRequest, 
  TrafficPolicyUpdateRequest,
  MarketType,
  PolicyType 
} from '../models/SeasonalPolicyData';

describe('AdministrativeManagementService', () => {
  let service: AdministrativeManagementService;

  beforeEach(() => {
    service = new AdministrativeManagementService();
  });

  describe('Zone and boundary management', () => {
    it('should update zone information successfully', async () => {
      const request: ZoneUpdateRequest = {
        zoneId: '1',
        updates: {
          inspector: 'New Inspector 1',
          characteristics: {
            baseCongestionLevel: 0.6,
            peakHourMultiplier: 1.8,
            schoolZoneDensity: 0.4,
            hasMarketAreas: true,
            constructionActivity: 0.3,
            enforcementLevel: 0.5
          }
        },
        reason: 'Inspector transfer',
        updatedBy: 'admin1'
      };

      const result = await service.updateZone(request);
      expect(result).toBe(true);

      const zones = service.getAllZones();
      const updatedZone = zones.find(z => z.id === '1');
      expect(updatedZone?.inspector).toBe('New Inspector 1');
      expect(updatedZone?.characteristics.baseCongestionLevel).toBe(0.6);
    });

    it('should update ward mapping successfully', async () => {
      const request: WardMappingUpdateRequest = {
        wardId: '1',
        newZoneId: '2',
        updates: {
          name: 'Updated Ward 1'
        },
        reason: 'Administrative restructuring',
        updatedBy: 'admin1'
      };

      const result = await service.updateWardMapping(request);
      expect(result).toBe(true);

      const wards = service.getAllWards();
      const updatedWard = wards.find(w => w.id === '1');
      expect(updatedWard?.zoneId).toBe('2');
      expect(updatedWard?.name).toBe('Updated Ward 1');
    });

    it('should get wards by zone', () => {
      const wardsInZone1 = service.getWardsByZone('1');
      expect(wardsInZone1.length).toBeGreaterThan(0);
      wardsInZone1.forEach(ward => {
        expect(ward.zoneId).toBe('1');
      });
    });
  });

  describe('Construction project management', () => {
    it('should update construction project status', async () => {
      const projects = service.getAllConstructionProjects();
      const firstProject = projects[0];

      const request: ConstructionUpdateRequest = {
        projectId: firstProject.id,
        updates: {
          currentPhase: ConstructionPhase.FINISHING,
          trafficImpact: 0.3
        },
        reason: 'Phase completion',
        updatedBy: 'project_manager'
      };

      const result = await service.updateConstructionProject(request);
      expect(result).toBe(true);

      const updatedProjects = service.getAllConstructionProjects();
      const updatedProject = updatedProjects.find(p => p.id === firstProject.id);
      expect(updatedProject?.currentPhase).toBe(ConstructionPhase.FINISHING);
      expect(updatedProject?.trafficImpact).toBe(0.3);
    });

    it('should get active construction projects', () => {
      const activeProjects = service.getActiveConstructionProjects();
      expect(activeProjects.length).toBeGreaterThan(0);
      activeProjects.forEach(project => {
        expect(project.currentPhase).not.toBe(ConstructionPhase.COMPLETED);
      });
    });
  });

  describe('Seasonal and policy management', () => {
    it('should update flood zone mappings', async () => {
      const floodZones = service.getAllFloodZones();
      const firstZone = floodZones[0];

      const request: FloodZoneUpdateRequest = {
        zoneId: firstZone.id,
        updates: {
          riskLevel: 0.8,
          drainageCapacity: 1500
        },
        reason: 'Updated risk assessment',
        updatedBy: 'flood_manager'
      };

      const result = await service.updateFloodZone(request);
      expect(result).toBe(true);

      const updatedZones = service.getAllFloodZones();
      const updatedZone = updatedZones.find(z => z.id === firstZone.id);
      expect(updatedZone?.riskLevel).toBe(0.8);
      expect(updatedZone?.drainageCapacity).toBe(1500);
    });

    it('should update market schedules', async () => {
      const markets = service.getAllMarketSchedules();
      const firstMarket = markets[0];

      const request: MarketScheduleUpdateRequest = {
        marketId: firstMarket.id,
        updates: {
          peakTrafficMultiplier: 2.5
        },
        reason: 'Traffic pattern analysis update',
        updatedBy: 'traffic_analyst'
      };

      const result = await service.updateMarketSchedule(request);
      expect(result).toBe(true);

      const updatedMarkets = service.getAllMarketSchedules();
      const updatedMarket = updatedMarkets.find(m => m.id === firstMarket.id);
      expect(updatedMarket?.peakTrafficMultiplier).toBe(2.5);
    });

    it('should update traffic policies', async () => {
      const policies = service.getAllTrafficPolicies();
      const firstPolicy = policies[0];

      const request: TrafficPolicyUpdateRequest = {
        policyId: firstPolicy.id,
        updates: {
          affectedZones: ['1', '2', '3', '4']
        },
        reason: 'Extended policy coverage',
        updatedBy: 'policy_admin'
      };

      const result = await service.updateTrafficPolicy(request);
      expect(result).toBe(true);

      const updatedPolicies = service.getAllTrafficPolicies();
      const updatedPolicy = updatedPolicies.find(p => p.id === firstPolicy.id);
      expect(updatedPolicy?.affectedZones).toEqual(['1', '2', '3', '4']);
    });

    it('should get current season correctly', () => {
      // Test summer (March-June)
      const summerDate = new Date('2024-05-15');
      expect(service.getCurrentSeason(summerDate)).toBe('summer');

      // Test monsoon (July-September)
      const monsoonDate = new Date('2024-08-15');
      expect(service.getCurrentSeason(monsoonDate)).toBe('monsoon');

      // Test post-monsoon (October-November)
      const postMonsoonDate = new Date('2024-10-15');
      expect(service.getCurrentSeason(postMonsoonDate)).toBe('post_monsoon');

      // Test winter (December-February)
      const winterDate = new Date('2024-01-15');
      expect(service.getCurrentSeason(winterDate)).toBe('winter');
    });

    it('should get active traffic policies', () => {
      const activePolicies = service.getActiveTrafficPolicies();
      expect(activePolicies.length).toBeGreaterThan(0);
      
      const now = new Date();
      activePolicies.forEach(policy => {
        expect(policy.effectiveFrom.getTime()).toBeLessThanOrEqual(now.getTime());
        if (policy.effectiveTo) {
          expect(policy.effectiveTo.getTime()).toBeGreaterThanOrEqual(now.getTime());
        }
      });
    });
  });

  describe('Data retrieval methods', () => {
    it('should get flood zones by risk level', () => {
      const highRiskZones = service.getFloodZonesByRiskLevel(0.5);
      highRiskZones.forEach(zone => {
        expect(zone.riskLevel).toBeGreaterThanOrEqual(0.5);
      });
    });

    it('should get market schedules by type', () => {
      const cottonMarkets = service.getMarketSchedulesByType(MarketType.COTTON);
      cottonMarkets.forEach(market => {
        expect(market.type).toBe(MarketType.COTTON);
      });
    });

    it('should get traffic policies by type', () => {
      const speedLimitPolicies = service.getTrafficPoliciesByType(PolicyType.SPEED_LIMIT);
      speedLimitPolicies.forEach(policy => {
        expect(policy.type).toBe(PolicyType.SPEED_LIMIT);
      });
    });

    it('should get traffic policies by zone', () => {
      const zone1Policies = service.getTrafficPoliciesByZone('1');
      zone1Policies.forEach(policy => {
        expect(policy.affectedZones).toContain('1');
      });
    });
  });

  describe('Validation', () => {
    it('should reject invalid zone updates', async () => {
      const request: ZoneUpdateRequest = {
        zoneId: '15', // Invalid zone ID
        updates: {},
        reason: 'Test',
        updatedBy: 'admin'
      };

      const result = await service.updateZone(request);
      expect(result).toBe(false);
    });

    it('should reject invalid ward updates', async () => {
      const request: WardMappingUpdateRequest = {
        wardId: '200', // Invalid ward ID
        updates: {},
        reason: 'Test',
        updatedBy: 'admin'
      };

      const result = await service.updateWardMapping(request);
      expect(result).toBe(false);
    });

    it('should reject invalid flood zone risk levels', async () => {
      const floodZones = service.getAllFloodZones();
      const firstZone = floodZones[0];

      const request: FloodZoneUpdateRequest = {
        zoneId: firstZone.id,
        updates: {
          riskLevel: 1.5 // Invalid risk level > 1
        },
        reason: 'Test',
        updatedBy: 'admin'
      };

      const result = await service.updateFloodZone(request);
      expect(result).toBe(false);
    });
  });
});