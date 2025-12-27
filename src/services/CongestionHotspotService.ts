/**
 * Congestion Hotspot Service for Nagpur
 * Addresses: Congestion on specific routes, Navigation during peak hours
 */

import { Location } from '../models/Location';
import { NAGPUR_CONSTANTS } from '../utils/constants';

export interface CongestionHotspot {
  id: string;
  location: Location;
  name: string;
  currentCongestionLevel: 'low' | 'medium' | 'high' | 'severe';
  averageDelay: number; // in minutes
  peakHours: string[];
  causes: string[];
  alternativeRoutes: AlternativeRoute[];
  lastUpdated: Date;
  historicalData: CongestionHistory[];
}

export interface AlternativeRoute {
  id: string;
  description: string;
  additionalDistance: number; // in km
  timeSaving: number; // in minutes
  difficulty: 'easy' | 'moderate' | 'difficult';
  landmarks: string[];
}

export interface CongestionHistory {
  hour: number;
  day: string;
  averageLevel: number; // 1-10 scale
  incidents: number;
}

export interface CongestionAlert {
  hotspotId: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  estimatedClearTime: Date;
  affectedRoutes: string[];
  recommendations: string[];
}

export class CongestionHotspotService {
  private hotspots: Map<string, CongestionHotspot> = new Map();
  private activeAlerts: Map<string, CongestionAlert> = new Map();

  constructor() {
    this.initializeHotspots();
    this.updateRealTimeData();
  }

  /**
   * Get current congestion hotspots with real-time data
   */
  async getCurrentHotspots(): Promise<CongestionHotspot[]> {
    const currentHour = new Date().getHours();
    const hotspots = Array.from(this.hotspots.values());
    
    // Update congestion levels based on current time
    return hotspots.map(hotspot => ({
      ...hotspot,
      currentCongestionLevel: this.calculateCurrentCongestion(hotspot, currentHour),
      averageDelay: this.calculateCurrentDelay(hotspot, currentHour)
    })).sort((a, b) => {
      const severityOrder = { 'severe': 4, 'high': 3, 'medium': 2, 'low': 1 };
      return severityOrder[b.currentCongestionLevel] - severityOrder[a.currentCongestionLevel];
    });
  }

  /**
   * Get congestion for specific route
   */
  async getRouteCongestion(
    origin: Location,
    destination: Location
  ): Promise<{
    routeCongestion: 'low' | 'medium' | 'high' | 'severe';
    affectedHotspots: CongestionHotspot[];
    totalDelay: number;
    recommendations: string[];
    bestAlternative?: AlternativeRoute;
  }> {
    const routeHotspots = this.findHotspotsOnRoute(origin, destination);
    const totalDelay = routeHotspots.reduce((sum, hotspot) => sum + hotspot.averageDelay, 0);
    
    let routeCongestion: 'low' | 'medium' | 'high' | 'severe' = 'low';
    if (totalDelay > 20) routeCongestion = 'severe';
    else if (totalDelay > 10) routeCongestion = 'high';
    else if (totalDelay > 5) routeCongestion = 'medium';
    
    const recommendations = this.generateRouteRecommendations(routeHotspots, totalDelay);
    const bestAlternative = this.findBestAlternativeRoute(routeHotspots);
    
    return {
      routeCongestion,
      affectedHotspots: routeHotspots,
      totalDelay,
      recommendations,
      bestAlternative
    };
  }

  /**
   * Get peak hour navigation advice
   */
  async getPeakHourAdvice(
    userType: 'commuter' | 'tourist' | 'delivery',
    currentLocation: Location
  ): Promise<{
    currentStatus: string;
    recommendations: string[];
    bestTimes: string[];
    routesToAvoid: string[];
    alternativeOptions: string[];
  }> {
    const currentHour = new Date().getHours();
    const isPeakHour = this.isPeakHour(currentHour);
    const nearbyHotspots = this.findNearbyHotspots(currentLocation, 5000);
    
    const advice = {
      currentStatus: isPeakHour ? 
        '🚨 Peak hour traffic - Expect delays' : 
        '✅ Good time to travel',
      recommendations: this.getUserTypeRecommendations(userType, isPeakHour, nearbyHotspots),
      bestTimes: this.getBestTravelTimes(userType),
      routesToAvoid: nearbyHotspots
        .filter(h => h.currentCongestionLevel === 'severe' || h.currentCongestionLevel === 'high')
        .map(h => h.name),
      alternativeOptions: this.getAlternativeOptions(userType, isPeakHour)
    };
    
    return advice;
  }

  /**
   * Get real-time alerts for specific area
   */
  async getAreaAlerts(area: string): Promise<CongestionAlert[]> {
    return Array.from(this.activeAlerts.values())
      .filter(alert => {
        const hotspot = this.hotspots.get(alert.hotspotId);
        return hotspot?.location.zone === area;
      })
      .sort((a, b) => {
        const severityOrder = { 'critical': 3, 'warning': 2, 'info': 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      });
  }

  /**
   * Predict congestion for future time
   */
  async predictCongestion(
    location: Location,
    futureTime: Date
  ): Promise<{
    predictedLevel: 'low' | 'medium' | 'high' | 'severe';
    confidence: number;
    factors: string[];
    recommendation: string;
  }> {
    const nearestHotspot = this.findNearestHotspot(location);
    if (!nearestHotspot) {
      return {
        predictedLevel: 'low',
        confidence: 0.5,
        factors: ['No historical data available'],
        recommendation: 'Monitor traffic conditions'
      };
    }
    
    const hour = futureTime.getHours();
    const dayOfWeek = futureTime.toLocaleDateString('en-US', { weekday: 'long' });
    
    const historicalLevel = this.getHistoricalCongestion(nearestHotspot, hour, dayOfWeek);
    const factors = this.getPredictionFactors(nearestHotspot, futureTime);
    
    return {
      predictedLevel: this.levelFromNumber(historicalLevel),
      confidence: 0.8,
      factors,
      recommendation: this.getPredictionRecommendation(historicalLevel, factors)
    };
  }

  private initializeHotspots(): void {
    const hotspotsData: Partial<CongestionHotspot>[] = [
      {
        id: 'ajni_square',
        location: { latitude: 21.1500, longitude: 79.0950, address: 'Ajni Square', zone: 'Ajni', ward: 'Ajni', landmarks: ['Railway Station'] },
        name: 'Ajni Square (Railway Station)',
        peakHours: ['7:00-9:00 AM', '6:00-8:00 PM'],
        causes: ['Railway crossing', 'Bus terminal traffic', 'Market congestion'],
        lastUpdated: new Date()
      },
      {
        id: 'medical_square',
        location: { latitude: 21.1619, longitude: 79.0865, address: 'Medical Square', zone: 'Dharampeth', ward: 'Medical', landmarks: ['Medical College'] },
        name: 'Medical Square',
        peakHours: ['8:00-10:00 AM', '5:00-7:00 PM'],
        causes: ['Hospital traffic', 'Narrow roads', 'Parking issues'],
        lastUpdated: new Date()
      },
      {
        id: 'variety_square',
        location: { latitude: 21.1450, longitude: 79.0880, address: 'Variety Square', zone: 'Sitabuldi', ward: 'Variety', landmarks: ['Shopping Complex'] },
        name: 'Variety Square',
        peakHours: ['11:00 AM-1:00 PM', '6:00-9:00 PM'],
        causes: ['Shopping traffic', 'Multiple road intersections', 'Street vendors'],
        lastUpdated: new Date()
      },
      {
        id: 'dharampeth_square',
        location: { latitude: 21.1400, longitude: 79.0850, address: 'Dharampeth Square', zone: 'Dharampeth', ward: 'Dharampeth', landmarks: [] },
        name: 'Dharampeth Square',
        peakHours: ['8:00-10:00 AM', '5:30-7:30 PM'],
        causes: ['Office traffic', 'School zones', 'Bus stops'],
        lastUpdated: new Date()
      },
      {
        id: 'cotton_market',
        location: { latitude: 21.1500, longitude: 79.0900, address: 'Cotton Market', zone: 'Sitabuldi', ward: 'Cotton Market', landmarks: ['Cotton Market'] },
        name: 'Cotton Market Area',
        peakHours: ['9:00-11:00 AM', '2:00-4:00 PM'],
        causes: ['Heavy vehicles', 'Loading/unloading', 'Narrow market roads'],
        lastUpdated: new Date()
      }
    ];

    hotspotsData.forEach((data, index) => {
      const hotspot: CongestionHotspot = {
        id: data.id || `hotspot_${index}`,
        location: data.location!,
        name: data.name || 'Unknown Hotspot',
        currentCongestionLevel: 'medium',
        averageDelay: 5,
        peakHours: data.peakHours || [],
        causes: data.causes || [],
        alternativeRoutes: this.generateAlternativeRoutes(data.location!),
        lastUpdated: data.lastUpdated || new Date(),
        historicalData: this.generateHistoricalData()
      };
      this.hotspots.set(hotspot.id, hotspot);
    });
  }

  private generateAlternativeRoutes(location: Location): AlternativeRoute[] {
    return [
      {
        id: 'alt_1',
        description: 'Via Ring Road (longer but faster)',
        additionalDistance: 2.5,
        timeSaving: 8,
        difficulty: 'easy',
        landmarks: ['Ring Road', 'Bypass']
      },
      {
        id: 'alt_2',
        description: 'Through residential areas',
        additionalDistance: 1.2,
        timeSaving: 5,
        difficulty: 'moderate',
        landmarks: ['Residential Colony', 'Local Roads']
      }
    ];
  }

  private generateHistoricalData(): CongestionHistory[] {
    const data: CongestionHistory[] = [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    for (const day of days) {
      for (let hour = 0; hour < 24; hour++) {
        let level = 3; // Base level
        
        // Peak hours
        if ((hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19)) {
          level = day === 'Saturday' || day === 'Sunday' ? 5 : 8;
        }
        // Lunch hours
        else if (hour >= 12 && hour <= 14) {
          level = 6;
        }
        // Night hours
        else if (hour >= 22 || hour <= 6) {
          level = 2;
        }
        
        data.push({
          hour,
          day,
          averageLevel: level,
          incidents: Math.floor(Math.random() * 3)
        });
      }
    }
    
    return data;
  }

  private updateRealTimeData(): void {
    // Simulate real-time updates
    setInterval(() => {
      this.updateCongestionLevels();
      this.updateAlerts();
    }, 60000); // Update every minute
  }

  private updateCongestionLevels(): void {
    const currentHour = new Date().getHours();
    
    this.hotspots.forEach((hotspot, id) => {
      hotspot.currentCongestionLevel = this.calculateCurrentCongestion(hotspot, currentHour);
      hotspot.averageDelay = this.calculateCurrentDelay(hotspot, currentHour);
      hotspot.lastUpdated = new Date();
    });
  }

  private updateAlerts(): void {
    this.activeAlerts.clear();
    
    this.hotspots.forEach((hotspot, id) => {
      if (hotspot.currentCongestionLevel === 'severe') {
        this.activeAlerts.set(id, {
          hotspotId: id,
          severity: 'critical',
          message: `Severe congestion at ${hotspot.name}. Expect ${hotspot.averageDelay} min delay.`,
          estimatedClearTime: new Date(Date.now() + hotspot.averageDelay * 60000),
          affectedRoutes: [`Routes through ${hotspot.name}`],
          recommendations: [
            'Use alternative routes',
            'Delay travel if possible',
            'Consider public transport'
          ]
        });
      } else if (hotspot.currentCongestionLevel === 'high') {
        this.activeAlerts.set(id, {
          hotspotId: id,
          severity: 'warning',
          message: `Heavy traffic at ${hotspot.name}. ${hotspot.averageDelay} min delay expected.`,
          estimatedClearTime: new Date(Date.now() + hotspot.averageDelay * 60000),
          affectedRoutes: [`Routes through ${hotspot.name}`],
          recommendations: [
            'Consider alternative routes',
            'Allow extra time'
          ]
        });
      }
    });
  }

  private calculateCurrentCongestion(hotspot: CongestionHotspot, hour: number): 'low' | 'medium' | 'high' | 'severe' {
    const historicalData = hotspot.historicalData.find(h => 
      h.hour === hour && h.day === new Date().toLocaleDateString('en-US', { weekday: 'long' })
    );
    
    if (!historicalData) return 'medium';
    
    return this.levelFromNumber(historicalData.averageLevel);
  }

  private calculateCurrentDelay(hotspot: CongestionHotspot, hour: number): number {
    const level = this.calculateCurrentCongestion(hotspot, hour);
    const baseDelay = { 'low': 2, 'medium': 5, 'high': 10, 'severe': 20 };
    return baseDelay[level] + Math.floor(Math.random() * 5);
  }

  private levelFromNumber(level: number): 'low' | 'medium' | 'high' | 'severe' {
    if (level <= 3) return 'low';
    if (level <= 6) return 'medium';
    if (level <= 8) return 'high';
    return 'severe';
  }

  private findHotspotsOnRoute(origin: Location, destination: Location): CongestionHotspot[] {
    // Simplified: find hotspots within route corridor
    return Array.from(this.hotspots.values()).filter(hotspot => {
      const distanceFromOrigin = this.calculateDistance(origin, hotspot.location);
      const distanceFromDestination = this.calculateDistance(destination, hotspot.location);
      const directDistance = this.calculateDistance(origin, destination);
      
      // If hotspot is roughly on the route (within 2km of direct line)
      return (distanceFromOrigin + distanceFromDestination) <= (directDistance + 2000);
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

  private generateRouteRecommendations(hotspots: CongestionHotspot[], totalDelay: number): string[] {
    const recommendations = [];
    
    if (totalDelay > 15) {
      recommendations.push('🚨 Consider postponing travel or using alternative routes');
    } else if (totalDelay > 8) {
      recommendations.push('⚠️ Allow extra time for your journey');
    }
    
    if (hotspots.some(h => h.causes.includes('Railway crossing'))) {
      recommendations.push('🚂 Railway crossing delays possible - check train schedules');
    }
    
    if (hotspots.some(h => h.causes.includes('Market congestion'))) {
      recommendations.push('🏪 Market area congestion - avoid if possible');
    }
    
    recommendations.push('📱 Monitor real-time updates for changes');
    
    return recommendations;
  }

  private findBestAlternativeRoute(hotspots: CongestionHotspot[]): AlternativeRoute | undefined {
    if (hotspots.length === 0) return undefined;
    
    // Find the route with best time saving vs additional distance ratio
    const allAlternatives = hotspots.flatMap(h => h.alternativeRoutes);
    return allAlternatives.reduce((best, current) => {
      const currentRatio = current.timeSaving / current.additionalDistance;
      const bestRatio = best ? best.timeSaving / best.additionalDistance : 0;
      return currentRatio > bestRatio ? current : best;
    }, undefined as AlternativeRoute | undefined);
  }

  private isPeakHour(hour: number): boolean {
    return (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19) || (hour >= 12 && hour <= 14);
  }

  private findNearbyHotspots(location: Location, radius: number): CongestionHotspot[] {
    return Array.from(this.hotspots.values()).filter(hotspot => {
      const distance = this.calculateDistance(location, hotspot.location);
      return distance <= radius;
    });
  }

  private findNearestHotspot(location: Location): CongestionHotspot | undefined {
    let nearest: CongestionHotspot | undefined;
    let minDistance = Infinity;
    
    this.hotspots.forEach(hotspot => {
      const distance = this.calculateDistance(location, hotspot.location);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = hotspot;
      }
    });
    
    return nearest;
  }

  private getUserTypeRecommendations(
    userType: 'commuter' | 'tourist' | 'delivery',
    isPeakHour: boolean,
    nearbyHotspots: CongestionHotspot[]
  ): string[] {
    const recommendations = [];
    
    switch (userType) {
      case 'commuter':
        if (isPeakHour) {
          recommendations.push('🚌 Consider public transport during peak hours');
          recommendations.push('⏰ Leave 15-20 minutes earlier');
          recommendations.push('🏠 Work from home if possible');
        } else {
          recommendations.push('✅ Good time for commuting');
        }
        break;
        
      case 'tourist':
        recommendations.push('🗺️ Use guided navigation apps');
        recommendations.push('🚶‍♂️ Walking might be faster in congested areas');
        if (isPeakHour) {
          recommendations.push('☕ Consider waiting at a nearby café');
        }
        break;
        
      case 'delivery':
        if (isPeakHour) {
          recommendations.push('📦 Plan multiple deliveries in same area');
          recommendations.push('🛵 Use two-wheelers for faster navigation');
        }
        recommendations.push('📍 Use real-time traffic updates');
        break;
    }
    
    return recommendations;
  }

  private getBestTravelTimes(userType: 'commuter' | 'tourist' | 'delivery'): string[] {
    switch (userType) {
      case 'commuter':
        return ['6:00-7:00 AM', '10:00 AM-12:00 PM', '2:00-4:00 PM', '8:00-10:00 PM'];
      case 'tourist':
        return ['9:00-11:00 AM', '2:00-5:00 PM', 'After 7:00 PM'];
      case 'delivery':
        return ['10:00 AM-12:00 PM', '2:00-4:00 PM', '7:00-9:00 PM'];
      default:
        return ['Off-peak hours'];
    }
  }

  private getAlternativeOptions(userType: 'commuter' | 'tourist' | 'delivery', isPeakHour: boolean): string[] {
    const options = [];
    
    if (isPeakHour) {
      options.push('🚌 City bus services');
      options.push('🚗 Ride-sharing with colleagues');
      options.push('🛵 Two-wheeler taxi services');
    }
    
    if (userType === 'tourist') {
      options.push('🚶‍♂️ Walking tours in congested areas');
      options.push('🚲 Bicycle rentals');
    }
    
    options.push('📱 Real-time traffic apps');
    
    return options;
  }

  private getHistoricalCongestion(hotspot: CongestionHotspot, hour: number, day: string): number {
    const data = hotspot.historicalData.find(h => h.hour === hour && h.day === day);
    return data?.averageLevel || 5;
  }

  private getPredictionFactors(hotspot: CongestionHotspot, futureTime: Date): string[] {
    const factors = [];
    const hour = futureTime.getHours();
    const day = futureTime.toLocaleDateString('en-US', { weekday: 'long' });
    
    if (hour >= 7 && hour <= 9) factors.push('Morning rush hour');
    if (hour >= 17 && hour <= 19) factors.push('Evening rush hour');
    if (day === 'Saturday' || day === 'Sunday') factors.push('Weekend traffic pattern');
    if (hotspot.causes.includes('Market congestion') && hour >= 9 && hour <= 17) {
      factors.push('Market hours active');
    }
    
    return factors;
  }

  private getPredictionRecommendation(level: number, factors: string[]): string {
    if (level >= 8) {
      return 'Avoid this area if possible. Consider alternative routes or different timing.';
    } else if (level >= 6) {
      return 'Moderate congestion expected. Allow extra time.';
    } else {
      return 'Good time to travel through this area.';
    }
  }
}