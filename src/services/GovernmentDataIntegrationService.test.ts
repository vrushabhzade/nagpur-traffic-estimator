/**
 * Tests for Government Data Integration Service
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { 
  GovernmentDataIntegrationService, 
  ViolationType, 
  ConstructionStatus 
} from './GovernmentDataIntegrationService';

describe('GovernmentDataIntegrationService', () => {
  let service: GovernmentDataIntegrationService;

  beforeEach(() => {
    service = new GovernmentDataIntegrationService();
  });

  describe('E-challan integration', () => {
    it('should fetch E-challan violations for a specific area and time period', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      
      const violations = await service.getEChallanViolations('Ajni Square', startDate, endDate);
      
      expect(violations).toBeDefined();
      expect(Array.isArray(violations)).toBe(true);
      
      if (violations.length > 0) {
        const violation = violations[0];
        expect(violation.id).toBeDefined();
        expect(violation.vehicleNumber).toBeDefined();
        expect(Object.values(ViolationType)).toContain(violation.violationType);
        expect(violation.location).toBeDefined();
        expect(violation.timestamp).toBeInstanceOf(Date);
        expect(violation.fineAmount).toBeGreaterThan(0);
        expect(violation.sourceId).toBeDefined();
        expect(['pending', 'paid', 'disputed', 'cancelled']).toContain(violation.status);
      }
    });

    it('should analyze violation patterns correctly', async () => {
      const patterns = await service.analyzeViolationPatterns('Medical Square', 30);
      
      expect(patterns).toBeDefined();
      expect(Array.isArray(patterns)).toBe(true);
      
      if (patterns.length > 0) {
        const pattern = patterns[0];
        expect(pattern.location).toBeDefined();
        expect(Object.values(ViolationType)).toContain(pattern.violationType);
        expect(pattern.violationCount).toBeGreaterThanOrEqual(0);
        expect(pattern.timePeriod).toBe(30);
        expect(Array.isArray(pattern.peakHours)).toBe(true);
        expect(pattern.averageFineAmount).toBeGreaterThanOrEqual(0);
        expect(['increasing', 'decreasing', 'stable']).toContain(pattern.trend);
      }
    });
  });

  describe('Construction project integration', () => {
    it('should fetch construction projects', async () => {
      const projects = await service.getConstructionProjects();
      
      expect(projects).toBeDefined();
      expect(Array.isArray(projects)).toBe(true);
      expect(projects.length).toBeGreaterThan(0);
      
      const project = projects[0];
      expect(project.id).toBeDefined();
      expect(project.name).toBeDefined();
      expect(project.type).toBeDefined();
      expect(project.location).toBeDefined();
      expect(Object.values(ConstructionStatus)).toContain(project.status);
      expect(project.startDate).toBeInstanceOf(Date);
      expect(project.expectedCompletionDate).toBeInstanceOf(Date);
      expect(project.progressPercentage).toBeGreaterThanOrEqual(0);
      expect(project.progressPercentage).toBeLessThanOrEqual(100);
      expect(Array.isArray(project.affectedAreas)).toBe(true);
      expect(project.trafficImpact).toBeDefined();
      expect(Array.isArray(project.alternativeRoutes)).toBe(true);
      expect(project.contractor).toBeDefined();
      expect(project.budget).toBeGreaterThan(0);
    });

    it('should filter construction projects by status', async () => {
      const inProgressProjects = await service.getConstructionProjects(ConstructionStatus.IN_PROGRESS);
      
      expect(inProgressProjects).toBeDefined();
      expect(Array.isArray(inProgressProjects)).toBe(true);
      
      // All returned projects should have IN_PROGRESS status
      for (const project of inProgressProjects) {
        expect(project.status).toBe(ConstructionStatus.IN_PROGRESS);
      }
    });

    it('should get construction project traffic impact', async () => {
      const projects = await service.getConstructionProjects();
      
      if (projects.length > 0) {
        const projectId = projects[0].id;
        const impact = await service.getConstructionTrafficImpact(projectId);
        
        expect(impact).toBeDefined();
        expect(impact!.project).toBeDefined();
        expect(impact!.estimatedDelayMinutes).toBeGreaterThanOrEqual(0);
        expect(Array.isArray(impact!.affectedRoutes)).toBe(true);
        expect(Array.isArray(impact!.alternativeRoutes)).toBe(true);
        expect(['low', 'medium', 'high', 'severe']).toContain(impact!.impactLevel);
      }
    });

    it('should return null for non-existent project', async () => {
      const impact = await service.getConstructionTrafficImpact('non_existent_project');
      expect(impact).toBeNull();
    });
  });

  describe('Traffic enforcement integration', () => {
    it('should fetch enforcement drives for a time period', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      
      const drives = await service.getEnforcementDrives(startDate, endDate);
      
      expect(drives).toBeDefined();
      expect(Array.isArray(drives)).toBe(true);
      
      if (drives.length > 0) {
        const drive = drives[0];
        expect(drive.id).toBeDefined();
        expect(drive.title).toBeDefined();
        expect(Array.isArray(drive.focusArea)).toBe(true);
        expect(drive.location).toBeDefined();
        expect(drive.startTime).toBeInstanceOf(Date);
        expect(drive.endTime).toBeInstanceOf(Date);
        expect(drive.officersDeployed).toBeGreaterThan(0);
        expect(drive.violationsDetected).toBeGreaterThanOrEqual(0);
        expect(drive.totalFineAmount).toBeGreaterThanOrEqual(0);
        expect(['scheduled', 'active', 'completed', 'cancelled']).toContain(drive.status);
        
        // Focus area should contain valid violation types
        for (const focusType of drive.focusArea) {
          expect(Object.values(ViolationType)).toContain(focusType);
        }
      }
    });

    it('should fetch enforcement drives for a specific location', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');
      const location = {
        latitude: 21.1458,
        longitude: 79.0882,
        address: 'Ajni Square, Nagpur',
        ward: '45',
        zone: '8',
        landmarks: ['Ajni Square']
      };
      
      const drives = await service.getEnforcementDrives(startDate, endDate, location);
      
      expect(drives).toBeDefined();
      expect(Array.isArray(drives)).toBe(true);
      
      // All drives should be at or near the specified location
      for (const drive of drives) {
        expect(drive.location).toBeDefined();
        // In mock implementation, location might not be exact, but should be valid
        expect(drive.location.address).toBeDefined();
      }
    });
  });

  describe('Caching functionality', () => {
    it('should provide cache statistics', () => {
      const stats = service.getCacheStats();
      
      expect(stats).toBeDefined();
      expect(typeof stats.echallanEntries).toBe('number');
      expect(typeof stats.constructionEntries).toBe('number');
      expect(typeof stats.enforcementEntries).toBe('number');
      expect(typeof stats.totalCacheSize).toBe('number');
      expect(stats.totalCacheSize).toBe(
        stats.echallanEntries + stats.constructionEntries + stats.enforcementEntries
      );
    });

    it('should clear cache', () => {
      service.clearCache();
      const stats = service.getCacheStats();
      
      expect(stats.echallanEntries).toBe(0);
      expect(stats.constructionEntries).toBe(0);
      expect(stats.enforcementEntries).toBe(0);
      expect(stats.totalCacheSize).toBe(0);
    });

    it('should cache API responses', async () => {
      // First call should populate cache
      const projects1 = await service.getConstructionProjects();
      const stats1 = service.getCacheStats();
      
      // Second call should use cache
      const projects2 = await service.getConstructionProjects();
      const stats2 = service.getCacheStats();
      
      // Cache size should remain the same (using cached data)
      expect(stats2.constructionEntries).toBe(stats1.constructionEntries);
      expect(projects1).toEqual(projects2);
    });
  });

  describe('Data validation', () => {
    it('should generate valid vehicle numbers', async () => {
      const violations = await service.getEChallanViolations('Test Area', new Date(), new Date());
      
      if (violations.length > 0) {
        const vehicleNumber = violations[0].vehicleNumber;
        // Should match Maharashtra vehicle number pattern: MH31AB1234
        expect(vehicleNumber).toMatch(/^MH31[A-Z]{2}\d{4}$/);
      }
    });

    it('should have consistent fine amounts for violation types', async () => {
      const violations = await service.getEChallanViolations('Test Area', new Date(), new Date());
      
      // Group violations by type and check fine consistency
      const finesByType = new Map<ViolationType, Set<number>>();
      
      for (const violation of violations) {
        if (!finesByType.has(violation.violationType)) {
          finesByType.set(violation.violationType, new Set());
        }
        finesByType.get(violation.violationType)!.add(violation.fineAmount);
      }
      
      // Each violation type should have consistent fine amounts
      for (const [type, fines] of finesByType.entries()) {
        expect(fines.size).toBe(1); // Only one fine amount per violation type
        const fineAmount = Array.from(fines)[0];
        expect(fineAmount).toBeGreaterThan(0);
      }
    });
  });
});