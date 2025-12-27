/**
 * Safety Alert Service for Nagpur
 * Addresses: Road safety concerns, Navigation safety
 */

import { Location } from '../models/Location';
import { NAGPUR_CONSTANTS } from '../utils/constants';

export interface SafetyAlert {
  id: string;
  location: Location;
  type: 'accident' | 'construction' | 'flooding' | 'poor_visibility' | 'road_damage' | 'crime_area' | 'school_zone' | 'hospital_zone';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  timeReported: Date;
  estimatedDuration: number; // in minutes
  affectedLanes: number;
  alternativeRoute?: string;
  reportedBy: 'traffic_police' | 'user' | 'system' | 'emergency_services';
  isActive: boolean;
}

export interface SafetyZone {
  id: string;
  location: Location;
  type: 'school' | 'hospital' | 'elderly_care' | 'playground' | 'religious';
  name: string;
  activeHours: string[];
  speedLimit: number;
  specialInstructions: string[];
  riskLevel: 'low' | 'medium' | 'high';
}

export interface SafetyRecommendation {
  userType: 'commuter' | 'tourist' | 'delivery' | 'elderly' | 'student';
  location: Location;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  recommendations: string[];
  alertsNearby: SafetyAlert[];
  safetyScore: number; // 1-10 scale
}

export class SafetyAlertService {
  private activeAlerts: Map<string, SafetyAlert> = new Map();
  private safetyZones: Map<string, SafetyZone> = new Map();
  private emergencyContacts: Map<string, string> = new Map();

  constructor() {
    this.initializeSafetyZones();
    this.initializeEmergencyContacts();
    this.startRealTimeMonitoring();
  }

  /**
   * Get active safety alerts for area
   */
  async getActiveAlerts(area?: string): Promise<SafetyAlert[]> {
    let alerts = Array.from(this.activeAlerts.values()).filter(alert => alert.isActive);
    
    if (area) {
      alerts = alerts.filter(alert => alert.location.zone === area);
    }
    
    return alerts.sort((a, b) => {
      const severityOrder = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  }

  /**
   * Get safety recommendations for specific user and location
   */
  async getSafetyRecommendations(
    userType: 'commuter' | 'tourist' | 'delivery' | 'elderly' | 'student',
    location: Location,
    timeOfDay?: 'morning' | 'afternoon' | 'evening' | 'night'
  ): Promise<SafetyRecommendation> {
    const currentTime = timeOfDay || this.getCurrentTimeOfDay();
    const nearbyAlerts = await this.getAlertsNearLocation(location, 2000);
    const nearbyZones = this.getSafetyZonesNear(location, 1000);
    
    const recommendations = this.generateUserSpecificRecommendations(
      userType, 
      location, 
      currentTime, 
      nearbyAlerts, 
      nearbyZones
    );
    
    const safetyScore = this.calculateSafetyScore(location, nearbyAlerts, nearbyZones);
    
    return {
      userType,
      location,
      timeOfDay: currentTime,
      recommendations,
      alertsNearby: nearbyAlerts,
      safetyScore
    };
  }

  /**
   * Get route safety analysis
   */
  async getRouteSafetyAnalysis(
    origin: Location,
    destination: Location,
    userType: 'commuter' | 'tourist' | 'delivery' | 'elderly' | 'student'
  ): Promise<{
    overallSafetyScore: number;
    riskAreas: SafetyAlert[];
    safetyZones: SafetyZone[];
    recommendations: string[];
    emergencyContacts: { type: string; number: string }[];
    safestTimeToTravel: string[];
  }> {
    const routeAlerts = await this.getAlertsOnRoute(origin, destination);
    const routeZones = this.getSafetyZonesOnRoute(origin, destination);
    
    const overallSafetyScore = this.calculateRouteSafetyScore(routeAlerts, routeZones);
    const recommendations = this.generateRouteSafetyRecommendations(
      routeAlerts, 
      routeZones, 
      userType
    );
    
    return {
      overallSafetyScore,
      riskAreas: routeAlerts,
      safetyZones: routeZones,
      recommendations,
      emergencyContacts: this.getRelevantEmergencyContacts(routeAlerts),
      safestTimeToTravel: this.getSafestTravelTimes(routeAlerts, routeZones)
    };
  }

  /**
   * Report safety incident
   */
  async reportSafetyIncident(
    location: Location,
    type: SafetyAlert['type'],
    description: string,
    severity: SafetyAlert['severity'],
    reportedBy: SafetyAlert['reportedBy'] = 'user'
  ): Promise<{ alertId: string; message: string }> {
    const alertId = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const alert: SafetyAlert = {
      id: alertId,
      location,
      type,
      severity,
      title: this.generateAlertTitle(type, severity),
      description,
      timeReported: new Date(),
      estimatedDuration: this.estimateAlertDuration(type, severity),
      affectedLanes: this.estimateAffectedLanes(type),
      reportedBy,
      isActive: true
    };
    
    this.activeAlerts.set(alertId, alert);
    
    // Auto-notify relevant authorities for critical alerts
    if (severity === 'critical') {
      await this.notifyEmergencyServices(alert);
    }
    
    return {
      alertId,
      message: `Safety alert reported successfully. Alert ID: ${alertId}`
    };
  }

  /**
   * Get school zone safety information
   */
  async getSchoolZoneSafety(): Promise<{
    activeZones: SafetyZone[];
    currentAlerts: SafetyAlert[];
    recommendations: string[];
    peakHours: string[];
  }> {
    const schoolZones = Array.from(this.safetyZones.values())
      .filter(zone => zone.type === 'school');
    
    const schoolAlerts = Array.from(this.activeAlerts.values())
      .filter(alert => alert.type === 'school_zone' && alert.isActive);
    
    const currentHour = new Date().getHours();
    const isSchoolTime = (currentHour >= 7 && currentHour <= 8) || 
                        (currentHour >= 13 && currentHour <= 15);
    
    const recommendations = [
      '🚸 Reduce speed to 20 km/h in school zones',
      '👀 Watch for children crossing roads',
      '🚗 Avoid honking near schools',
      '⏰ Extra caution during school hours (7-8 AM, 1:30-3 PM)'
    ];
    
    if (isSchoolTime) {
      recommendations.unshift('🚨 SCHOOL HOURS ACTIVE - Exercise extreme caution');
    }
    
    return {
      activeZones: schoolZones,
      currentAlerts: schoolAlerts,
      recommendations,
      peakHours: ['7:00-8:00 AM', '1:30-3:00 PM']
    };
  }

  /**
   * Get weather-related safety alerts
   */
  async getWeatherSafetyAlerts(): Promise<{
    currentConditions: string;
    alerts: SafetyAlert[];
    drivingRecommendations: string[];
    floodProneAreas: Location[];
  }> {
    const weatherAlerts = Array.from(this.activeAlerts.values())
      .filter(alert => alert.type === 'flooding' || alert.type === 'poor_visibility');
    
    // Simulate weather conditions (in real implementation, integrate with weather API)
    const currentConditions = this.getCurrentWeatherConditions();
    
    const drivingRecommendations = this.getWeatherDrivingRecommendations(currentConditions);
    const floodProneAreas = this.getFloodProneAreas();
    
    return {
      currentConditions,
      alerts: weatherAlerts,
      drivingRecommendations,
      floodProneAreas
    };
  }

  private initializeSafetyZones(): void {
    const zonesData: Partial<SafetyZone>[] = [
      {
        id: 'school_zone_1',
        location: { latitude: 21.1400, longitude: 79.0850, address: 'Dharampeth School Area', zone: 'Dharampeth', ward: 'Dharampeth', landmarks: ['Primary School'] },
        type: 'school',
        name: 'Dharampeth Primary School Zone',
        activeHours: ['7:00-8:00 AM', '1:30-3:00 PM'],
        speedLimit: 20,
        specialInstructions: ['No honking', 'Watch for children', 'School crossing ahead'],
        riskLevel: 'high'
      },
      {
        id: 'hospital_zone_1',
        location: { latitude: 21.1619, longitude: 79.0865, address: 'Medical Square', zone: 'Dharampeth', ward: 'Medical', landmarks: ['Medical College'] },
        type: 'hospital',
        name: 'Medical College Hospital Zone',
        activeHours: ['24/7'],
        speedLimit: 30,
        specialInstructions: ['No honking', 'Emergency vehicle priority', 'Patient crossing'],
        riskLevel: 'medium'
      },
      {
        id: 'religious_zone_1',
        location: { latitude: 21.1500, longitude: 79.0900, address: 'Temple Area', zone: 'Sitabuldi', ward: 'Temple', landmarks: ['Ancient Temple'] },
        type: 'religious',
        name: 'Temple Complex Area',
        activeHours: ['5:00-9:00 AM', '6:00-9:00 PM'],
        speedLimit: 25,
        specialInstructions: ['Heavy pedestrian traffic', 'Festival congestion possible'],
        riskLevel: 'medium'
      }
    ];

    zonesData.forEach((data, index) => {
      const zone: SafetyZone = {
        id: data.id || `zone_${index}`,
        location: data.location!,
        type: data.type || 'school',
        name: data.name || 'Safety Zone',
        activeHours: data.activeHours || ['24/7'],
        speedLimit: data.speedLimit || 30,
        specialInstructions: data.specialInstructions || [],
        riskLevel: data.riskLevel || 'medium'
      };
      this.safetyZones.set(zone.id, zone);
    });
  }

  private initializeEmergencyContacts(): void {
    this.emergencyContacts.set('police', '100');
    this.emergencyContacts.set('fire', '101');
    this.emergencyContacts.set('ambulance', '108');
    this.emergencyContacts.set('traffic_police', '103');
    this.emergencyContacts.set('disaster_management', '1077');
    this.emergencyContacts.set('women_helpline', '1091');
    this.emergencyContacts.set('child_helpline', '1098');
  }

  private startRealTimeMonitoring(): void {
    // Simulate real-time safety monitoring
    setInterval(() => {
      this.updateAlertStatus();
      this.generateAutomaticAlerts();
    }, 300000); // Update every 5 minutes
  }

  private updateAlertStatus(): void {
    const now = new Date();
    
    this.activeAlerts.forEach((alert, id) => {
      const timeSinceReport = now.getTime() - alert.timeReported.getTime();
      const durationMs = alert.estimatedDuration * 60000;
      
      if (timeSinceReport > durationMs) {
        alert.isActive = false;
      }
    });
  }

  private generateAutomaticAlerts(): void {
    // Simulate automatic alert generation based on conditions
    const currentHour = new Date().getHours();
    
    // Generate school zone alerts during school hours
    if ((currentHour >= 7 && currentHour <= 8) || (currentHour >= 13 && currentHour <= 15)) {
      this.safetyZones.forEach(zone => {
        if (zone.type === 'school' && !this.hasActiveAlertForZone(zone.id)) {
          const alertId = `auto_school_${zone.id}_${Date.now()}`;
          this.activeAlerts.set(alertId, {
            id: alertId,
            location: zone.location,
            type: 'school_zone',
            severity: 'medium',
            title: 'School Zone Active',
            description: `School hours active at ${zone.name}. Reduce speed and watch for children.`,
            timeReported: new Date(),
            estimatedDuration: 120,
            affectedLanes: 0,
            reportedBy: 'system',
            isActive: true
          });
        }
      });
    }
  }

  private hasActiveAlertForZone(zoneId: string): boolean {
    return Array.from(this.activeAlerts.values()).some(alert => 
      alert.isActive && alert.location === this.safetyZones.get(zoneId)?.location
    );
  }

  private async getAlertsNearLocation(location: Location, radius: number): Promise<SafetyAlert[]> {
    return Array.from(this.activeAlerts.values()).filter(alert => {
      if (!alert.isActive) return false;
      const distance = this.calculateDistance(location, alert.location);
      return distance <= radius;
    });
  }

  private getSafetyZonesNear(location: Location, radius: number): SafetyZone[] {
    return Array.from(this.safetyZones.values()).filter(zone => {
      const distance = this.calculateDistance(location, zone.location);
      return distance <= radius;
    });
  }

  private async getAlertsOnRoute(origin: Location, destination: Location): Promise<SafetyAlert[]> {
    // Simplified: get alerts within route corridor
    return Array.from(this.activeAlerts.values()).filter(alert => {
      if (!alert.isActive) return false;
      
      const distanceFromOrigin = this.calculateDistance(origin, alert.location);
      const distanceFromDestination = this.calculateDistance(destination, alert.location);
      const directDistance = this.calculateDistance(origin, destination);
      
      return (distanceFromOrigin + distanceFromDestination) <= (directDistance + 1000);
    });
  }

  private getSafetyZonesOnRoute(origin: Location, destination: Location): SafetyZone[] {
    return Array.from(this.safetyZones.values()).filter(zone => {
      const distanceFromOrigin = this.calculateDistance(origin, zone.location);
      const distanceFromDestination = this.calculateDistance(destination, zone.location);
      const directDistance = this.calculateDistance(origin, destination);
      
      return (distanceFromOrigin + distanceFromDestination) <= (directDistance + 1000);
    });
  }

  private calculateDistance(from: Location, to: Location): number {
    const R = 6371000;
    const lat1 = from.latitude * Math.PI / 180;
    const lat2 = to.latitude * Math.PI / 180;
    const deltaLat = (to.latitude - from.latitude) * Math.PI / 180;
    const deltaLng = (to.longitude - from.longitude) * Math.PI / 180;

    const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  private generateUserSpecificRecommendations(
    userType: string,
    location: Location,
    timeOfDay: string,
    alerts: SafetyAlert[],
    zones: SafetyZone[]
  ): string[] {
    const recommendations = [];
    
    // Base safety recommendations
    recommendations.push('🚗 Follow traffic rules and speed limits');
    recommendations.push('📱 Keep emergency contacts handy');
    
    // User-specific recommendations
    switch (userType) {
      case 'elderly':
        recommendations.push('👴 Use well-lit roads, especially at night');
        recommendations.push('🚶‍♂️ Take frequent breaks during long journeys');
        recommendations.push('📞 Inform family about your route and timing');
        break;
        
      case 'student':
        recommendations.push('🎒 Wear bright colors for visibility');
        recommendations.push('👥 Travel in groups when possible');
        recommendations.push('📱 Share location with parents/guardians');
        break;
        
      case 'tourist':
        recommendations.push('🗺️ Use GPS navigation and avoid unfamiliar shortcuts');
        recommendations.push('💰 Keep valuables secure');
        recommendations.push('📞 Save local emergency numbers');
        break;
        
      case 'delivery':
        recommendations.push('📦 Secure cargo properly');
        recommendations.push('⏰ Plan routes to avoid peak congestion');
        recommendations.push('🛵 Use protective gear if on two-wheeler');
        break;
    }
    
    // Time-specific recommendations
    if (timeOfDay === 'night') {
      recommendations.push('🌙 Use headlights and be extra cautious');
      recommendations.push('🚗 Avoid isolated areas');
    }
    
    // Alert-specific recommendations
    if (alerts.some(a => a.type === 'flooding')) {
      recommendations.push('🌊 Avoid flooded roads - turn around, don\'t drown');
    }
    
    if (alerts.some(a => a.type === 'construction')) {
      recommendations.push('🚧 Reduce speed in construction zones');
    }
    
    // Zone-specific recommendations
    if (zones.some(z => z.type === 'school')) {
      recommendations.push('🚸 Extra caution in school zones');
    }
    
    return recommendations;
  }

  private calculateSafetyScore(location: Location, alerts: SafetyAlert[], zones: SafetyZone[]): number {
    let score = 10; // Start with perfect score
    
    // Deduct points for nearby alerts
    alerts.forEach(alert => {
      switch (alert.severity) {
        case 'critical': score -= 4; break;
        case 'high': score -= 3; break;
        case 'medium': score -= 2; break;
        case 'low': score -= 1; break;
      }
    });
    
    // Deduct points for high-risk zones
    zones.forEach(zone => {
      if (zone.riskLevel === 'high') score -= 1;
    });
    
    return Math.max(1, Math.min(10, score));
  }

  private calculateRouteSafetyScore(alerts: SafetyAlert[], zones: SafetyZone[]): number {
    let score = 10;
    
    alerts.forEach(alert => {
      switch (alert.severity) {
        case 'critical': score -= 3; break;
        case 'high': score -= 2; break;
        case 'medium': score -= 1; break;
        case 'low': score -= 0.5; break;
      }
    });
    
    zones.forEach(zone => {
      if (zone.riskLevel === 'high') score -= 0.5;
    });
    
    return Math.max(1, Math.min(10, score));
  }

  private generateRouteSafetyRecommendations(
    alerts: SafetyAlert[],
    zones: SafetyZone[],
    userType: string
  ): string[] {
    const recommendations = [];
    
    if (alerts.length > 0) {
      recommendations.push(`⚠️ ${alerts.length} safety alert(s) on your route`);
    }
    
    if (zones.length > 0) {
      recommendations.push(`🛡️ ${zones.length} safety zone(s) on your route`);
    }
    
    const criticalAlerts = alerts.filter(a => a.severity === 'critical');
    if (criticalAlerts.length > 0) {
      recommendations.push('🚨 CRITICAL: Consider alternative route');
    }
    
    const schoolZones = zones.filter(z => z.type === 'school');
    if (schoolZones.length > 0) {
      recommendations.push('🚸 School zones ahead - reduce speed');
    }
    
    return recommendations;
  }

  private getRelevantEmergencyContacts(alerts: SafetyAlert[]): { type: string; number: string }[] {
    const contacts = [
      { type: 'Police', number: this.emergencyContacts.get('police')! },
      { type: 'Traffic Police', number: this.emergencyContacts.get('traffic_police')! }
    ];
    
    if (alerts.some(a => a.type === 'accident')) {
      contacts.push({ type: 'Ambulance', number: this.emergencyContacts.get('ambulance')! });
    }
    
    if (alerts.some(a => a.type === 'flooding')) {
      contacts.push({ type: 'Disaster Management', number: this.emergencyContacts.get('disaster_management')! });
    }
    
    return contacts;
  }

  private getSafestTravelTimes(alerts: SafetyAlert[], zones: SafetyZone[]): string[] {
    const safeTimes = ['10:00 AM - 12:00 PM', '2:00 PM - 4:00 PM'];
    
    // Avoid school zone active hours
    const schoolZones = zones.filter(z => z.type === 'school');
    if (schoolZones.length > 0) {
      return safeTimes.filter(time => 
        !time.includes('7:00') && !time.includes('8:00') && 
        !time.includes('1:') && !time.includes('2:') && !time.includes('3:')
      );
    }
    
    return safeTimes;
  }

  private getCurrentTimeOfDay(): 'morning' | 'afternoon' | 'evening' | 'night' {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }

  private generateAlertTitle(type: SafetyAlert['type'], severity: SafetyAlert['severity']): string {
    const titles = {
      'accident': 'Traffic Accident',
      'construction': 'Road Construction',
      'flooding': 'Road Flooding',
      'poor_visibility': 'Poor Visibility',
      'road_damage': 'Road Damage',
      'crime_area': 'Safety Concern',
      'school_zone': 'School Zone Alert',
      'hospital_zone': 'Hospital Zone Alert'
    };
    
    const severityPrefix = severity === 'critical' ? 'CRITICAL: ' : 
                          severity === 'high' ? 'HIGH: ' : '';
    
    return severityPrefix + titles[type];
  }

  private estimateAlertDuration(type: SafetyAlert['type'], severity: SafetyAlert['severity']): number {
    const baseDurations = {
      'accident': 60,
      'construction': 480,
      'flooding': 180,
      'poor_visibility': 120,
      'road_damage': 240,
      'crime_area': 60,
      'school_zone': 120,
      'hospital_zone': 30
    };
    
    const multiplier = severity === 'critical' ? 2 : severity === 'high' ? 1.5 : 1;
    return baseDurations[type] * multiplier;
  }

  private estimateAffectedLanes(type: SafetyAlert['type']): number {
    const laneImpact = {
      'accident': 2,
      'construction': 1,
      'flooding': 3,
      'poor_visibility': 0,
      'road_damage': 1,
      'crime_area': 0,
      'school_zone': 0,
      'hospital_zone': 0
    };
    
    return laneImpact[type];
  }

  private async notifyEmergencyServices(alert: SafetyAlert): Promise<void> {
    // In real implementation, integrate with emergency services API
    console.log(`CRITICAL ALERT: ${alert.title} at ${alert.location.address}`);
  }

  private getCurrentWeatherConditions(): string {
    // Simulate weather conditions
    const conditions = ['Clear', 'Cloudy', 'Light Rain', 'Heavy Rain', 'Fog'];
    return conditions[Math.floor(Math.random() * conditions.length)];
  }

  private getWeatherDrivingRecommendations(conditions: string): string[] {
    const recommendations = [];
    
    switch (conditions) {
      case 'Heavy Rain':
        recommendations.push('🌧️ Reduce speed by 25%');
        recommendations.push('💡 Use headlights');
        recommendations.push('🚗 Increase following distance');
        recommendations.push('⚠️ Avoid flooded areas');
        break;
        
      case 'Fog':
        recommendations.push('🌫️ Use fog lights');
        recommendations.push('🐌 Drive slowly');
        recommendations.push('👀 Use road markings as guide');
        break;
        
      case 'Light Rain':
        recommendations.push('🌦️ Be cautious of slippery roads');
        recommendations.push('💡 Use headlights');
        break;
        
      default:
        recommendations.push('☀️ Good driving conditions');
    }
    
    return recommendations;
  }

  private getFloodProneAreas(): Location[] {
    return [
      { latitude: 21.1400, longitude: 79.0800, address: 'Nag River Bridge', zone: 'Dharampeth', ward: 'River Area', landmarks: ['Nag River'] },
      { latitude: 21.1600, longitude: 79.0900, address: 'Low-lying Market Area', zone: 'Sitabuldi', ward: 'Market', landmarks: ['Vegetable Market'] }
    ];
  }
}