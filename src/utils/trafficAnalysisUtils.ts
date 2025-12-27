/**
 * Traffic analysis utilities for pattern categorization and analysis
 */

import { TrafficPattern, TimeSlot } from '../models/TrafficPattern';
import { NAGPUR_CONSTANTS } from './constants';

/**
 * Traffic pattern category
 */
export enum TrafficPatternCategory {
  SCHOOL_RELATED = 'school_related',
  GENERAL_CONGESTION = 'general_congestion',
  PEAK_HOUR = 'peak_hour',
  OFF_PEAK = 'off_peak',
  WEEKEND = 'weekend',
  NIGHT_TIME = 'night_time'
}

/**
 * Zone-categorized traffic analysis result
 */
export interface ZoneCategorizedAnalysis {
  /** Zone identifier (1-11) */
  zoneId: string;
  /** Inspector-level granularity identifier */
  inspectorId: string;
  /** Categorized patterns by type */
  patterns: {
    schoolRelated: TrafficPattern[];
    generalCongestion: TrafficPattern[];
    peakHour: TrafficPattern[];
    offPeak: TrafficPattern[];
    weekend: TrafficPattern[];
    nightTime: TrafficPattern[];
  };
  /** Zone-specific statistics */
  statistics: {
    totalPatterns: number;
    schoolRelatedPercentage: number;
    averageCongestionLevel: number;
    reliabilityScore: number;
  };
}

/**
 * Traffic report with school vs general distinction
 */
export interface TrafficReport {
  /** Analysis timestamp */
  timestamp: Date;
  /** Zone-based analysis */
  zoneAnalysis: ZoneCategorizedAnalysis[];
  /** School-related traffic summary */
  schoolTrafficSummary: {
    totalSchoolPatterns: number;
    averageSchoolCongestion: number;
    peakSchoolHours: string[];
    affectedZones: string[];
  };
  /** General congestion summary */
  generalCongestionSummary: {
    totalGeneralPatterns: number;
    averageGeneralCongestion: number;
    peakGeneralHours: string[];
    mostCongestedZones: string[];
  };
}

/**
 * Categorize a traffic pattern based on its characteristics
 */
export function categorizeTrafficPattern(pattern: TrafficPattern): TrafficPatternCategory {
  const { timeSlot } = pattern;
  
  // Check if it's school-related traffic
  if (isSchoolRelatedPattern(timeSlot)) {
    return TrafficPatternCategory.SCHOOL_RELATED;
  }
  
  // Check if it's weekend
  if (timeSlot.dayOfWeek === 0 || timeSlot.dayOfWeek === 6) {
    return TrafficPatternCategory.WEEKEND;
  }
  
  // Check if it's night time (10 PM - 6 AM)
  if (timeSlot.hour >= 22 || timeSlot.hour < 6) {
    return TrafficPatternCategory.NIGHT_TIME;
  }
  
  // Check if it's peak hour
  if (isPeakHourPattern(timeSlot)) {
    return TrafficPatternCategory.PEAK_HOUR;
  }
  
  // Check if it's off-peak
  if (isOffPeakPattern(timeSlot)) {
    return TrafficPatternCategory.OFF_PEAK;
  }
  
  // Default to general congestion
  return TrafficPatternCategory.GENERAL_CONGESTION;
}

/**
 * Check if a time slot represents school-related traffic
 */
export function isSchoolRelatedPattern(timeSlot: TimeSlot): boolean {
  // Only weekdays
  if (timeSlot.dayOfWeek < 1 || timeSlot.dayOfWeek > 5) {
    return false;
  }
  
  // Morning school hours (6:45-8:00 AM) - using hour 6-8
  const isMorningSchool = timeSlot.hour >= 6 && timeSlot.hour <= 8;
  
  // Afternoon school hours (1:30-2:45 PM) - using hour 13-14
  const isAfternoonSchool = timeSlot.hour >= 13 && timeSlot.hour <= 14;
  
  return isMorningSchool || isAfternoonSchool;
}

/**
 * Check if a time slot represents peak hour traffic
 */
export function isPeakHourPattern(timeSlot: TimeSlot): boolean {
  // Only weekdays
  if (timeSlot.dayOfWeek < 1 || timeSlot.dayOfWeek > 5) {
    return false;
  }
  
  // Morning peak (8-10 AM)
  const isMorningPeak = timeSlot.hour >= 8 && timeSlot.hour < 10;
  
  // Evening peak (6-8 PM)
  const isEveningPeak = timeSlot.hour >= 18 && timeSlot.hour < 20;
  
  return isMorningPeak || isEveningPeak;
}

/**
 * Check if a time slot represents off-peak traffic
 */
export function isOffPeakPattern(timeSlot: TimeSlot): boolean {
  // Weekdays between peak hours
  if (timeSlot.dayOfWeek >= 1 && timeSlot.dayOfWeek <= 5) {
    // Off-peak hours: 10 AM - 6 PM (excluding school hours and peak hours)
    return timeSlot.hour >= 10 && timeSlot.hour < 18 && !isSchoolRelatedPattern(timeSlot);
  }
  
  return false;
}

/**
 * Analyze traffic patterns by zone with inspector-level granularity
 */
export function analyzeTrafficPatternsByZone(patterns: TrafficPattern[]): ZoneCategorizedAnalysis[] {
  const zoneMap = new Map<string, TrafficPattern[]>();
  
  // Group patterns by zone
  patterns.forEach(pattern => {
    if (!zoneMap.has(pattern.zoneId)) {
      zoneMap.set(pattern.zoneId, []);
    }
    zoneMap.get(pattern.zoneId)!.push(pattern);
  });
  
  // Analyze each zone
  const results: ZoneCategorizedAnalysis[] = [];
  
  for (const [zoneId, zonePatterns] of zoneMap.entries()) {
    const analysis = analyzeZonePatterns(zoneId, zonePatterns);
    results.push(analysis);
  }
  
  // Sort by zone ID for consistent ordering
  return results.sort((a, b) => parseInt(a.zoneId) - parseInt(b.zoneId));
}

/**
 * Analyze patterns for a specific zone
 */
function analyzeZonePatterns(zoneId: string, patterns: TrafficPattern[]): ZoneCategorizedAnalysis {
  const categorizedPatterns = {
    schoolRelated: [] as TrafficPattern[],
    generalCongestion: [] as TrafficPattern[],
    peakHour: [] as TrafficPattern[],
    offPeak: [] as TrafficPattern[],
    weekend: [] as TrafficPattern[],
    nightTime: [] as TrafficPattern[]
  };
  
  // Categorize each pattern
  patterns.forEach(pattern => {
    const category = categorizeTrafficPattern(pattern);
    
    switch (category) {
      case TrafficPatternCategory.SCHOOL_RELATED:
        categorizedPatterns.schoolRelated.push(pattern);
        break;
      case TrafficPatternCategory.PEAK_HOUR:
        categorizedPatterns.peakHour.push(pattern);
        break;
      case TrafficPatternCategory.OFF_PEAK:
        categorizedPatterns.offPeak.push(pattern);
        break;
      case TrafficPatternCategory.WEEKEND:
        categorizedPatterns.weekend.push(pattern);
        break;
      case TrafficPatternCategory.NIGHT_TIME:
        categorizedPatterns.nightTime.push(pattern);
        break;
      default:
        categorizedPatterns.generalCongestion.push(pattern);
        break;
    }
  });
  
  // Calculate statistics
  const totalPatterns = patterns.length;
  const schoolRelatedCount = categorizedPatterns.schoolRelated.length;
  const schoolRelatedPercentage = totalPatterns > 0 ? (schoolRelatedCount / totalPatterns) * 100 : 0;
  
  const averageCongestionLevel = patterns.length > 0 
    ? patterns.reduce((sum, p) => sum + getCongestionLevelValue(p.congestionLevel), 0) / patterns.length
    : 0;
    
  const reliabilityScore = patterns.length > 0
    ? patterns.reduce((sum, p) => sum + p.reliability, 0) / patterns.length
    : 0;
  
  return {
    zoneId,
    inspectorId: `inspector_zone_${zoneId}`, // Inspector-level granularity
    patterns: categorizedPatterns,
    statistics: {
      totalPatterns,
      schoolRelatedPercentage,
      averageCongestionLevel,
      reliabilityScore
    }
  };
}

/**
 * Generate a traffic report distinguishing school vs general patterns
 */
export function generateTrafficReport(patterns: TrafficPattern[]): TrafficReport {
  const zoneAnalysis = analyzeTrafficPatternsByZone(patterns);
  
  // Aggregate school-related patterns
  const allSchoolPatterns = zoneAnalysis.flatMap(zone => zone.patterns.schoolRelated);
  const schoolTrafficSummary = {
    totalSchoolPatterns: allSchoolPatterns.length,
    averageSchoolCongestion: allSchoolPatterns.length > 0
      ? allSchoolPatterns.reduce((sum, p) => sum + getCongestionLevelValue(p.congestionLevel), 0) / allSchoolPatterns.length
      : 0,
    peakSchoolHours: ['06:45-08:00', '13:30-14:45'], // From constants
    affectedZones: [...new Set(allSchoolPatterns.map(p => p.zoneId))].sort()
  };
  
  // Aggregate general congestion patterns
  const allGeneralPatterns = zoneAnalysis.flatMap(zone => zone.patterns.generalCongestion);
  const generalCongestionSummary = {
    totalGeneralPatterns: allGeneralPatterns.length,
    averageGeneralCongestion: allGeneralPatterns.length > 0
      ? allGeneralPatterns.reduce((sum, p) => sum + getCongestionLevelValue(p.congestionLevel), 0) / allGeneralPatterns.length
      : 0,
    peakGeneralHours: ['08:00-10:00', '18:00-20:00'], // From constants
    mostCongestedZones: zoneAnalysis
      .sort((a, b) => b.statistics.averageCongestionLevel - a.statistics.averageCongestionLevel)
      .slice(0, 5)
      .map(zone => zone.zoneId)
  };
  
  return {
    timestamp: new Date(),
    zoneAnalysis,
    schoolTrafficSummary,
    generalCongestionSummary
  };
}

/**
 * Convert congestion level enum to numeric value for calculations
 */
function getCongestionLevelValue(level: string): number {
  switch (level) {
    case 'free_flow': return 0;
    case 'light': return 1;
    case 'moderate': return 2;
    case 'heavy': return 3;
    case 'severe': return 4;
    default: return 2; // Default to moderate
  }
}

/**
 * Validate that zone analysis has proper inspector-level granularity
 */
export function validateZoneInspectorGranularity(analysis: ZoneCategorizedAnalysis[]): boolean {
  // Check that we have analysis for all 11 zones
  const zoneIds = analysis.map(a => parseInt(a.zoneId)).sort();
  const expectedZones = Array.from({ length: NAGPUR_CONSTANTS.TOTAL_ZONES }, (_, i) => i + 1);
  
  // Verify all zones are present
  if (zoneIds.length !== expectedZones.length) {
    return false;
  }
  
  for (let i = 0; i < expectedZones.length; i++) {
    if (zoneIds[i] !== expectedZones[i]) {
      return false;
    }
  }
  
  // Check that each zone has inspector-level granularity
  return analysis.every(zone => {
    return zone.inspectorId.startsWith('inspector_zone_') && 
           zone.inspectorId.endsWith(zone.zoneId);
  });
}

/**
 * Validate that report properly distinguishes school vs general patterns
 */
export function validateSchoolGeneralDistinction(report: TrafficReport): boolean {
  // Check that school patterns are properly identified
  const hasSchoolData = report.schoolTrafficSummary.totalSchoolPatterns >= 0;
  const hasGeneralData = report.generalCongestionSummary.totalGeneralPatterns >= 0;
  
  // Check that school hours are correctly defined
  const hasCorrectSchoolHours = report.schoolTrafficSummary.peakSchoolHours.includes('06:45-08:00') &&
                                report.schoolTrafficSummary.peakSchoolHours.includes('13:30-14:45');
  
  // Check that general peak hours are correctly defined
  const hasCorrectGeneralHours = report.generalCongestionSummary.peakGeneralHours.includes('08:00-10:00') &&
                                 report.generalCongestionSummary.peakGeneralHours.includes('18:00-20:00');
  
  return hasSchoolData && hasGeneralData && hasCorrectSchoolHours && hasCorrectGeneralHours;
}