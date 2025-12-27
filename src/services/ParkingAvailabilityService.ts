/**
 * Parking Availability Service for Nagpur
 * Addresses: Difficulty finding parking
 */

import { Location } from '../models/Location';
import { NAGPUR_CONSTANTS } from '../utils/constants';

export interface ParkingSpot {
  id: string;
  location: Location;
  type: 'street' | 'mall' | 'office' | 'hospital' | 'market' | 'residential';
  capacity: number;
  availableSpots: number;
  hourlyRate: number;
  restrictions: string[];
  walkingDistanceToDestination: number; // in meters
  lastUpdated: Date;
  isSecure: boolean;
  hasShade: boolean;
}

export interface ParkingRecommendation {
  spot: ParkingSpot;
  walkingTime: number; // in minutes
  totalCost: number;
  availability: 'high' | 'medium' | 'low';
  recommendation: string;
}

export class ParkingAvailabilityService {
  private parkingSpots: Map<string, ParkingSpot> = new Map();

  constructor() {
    this.initializeParkingData();
  }

  /**
   * Find parking near destination with real-time availability
   */
  async findParkingNearDestination(
    destination: Location,
    maxWalkingDistance: number = 500,
    duration: number = 2 // hours
  ): Promise<ParkingRecommendation[]> {
    const nearbySpots = this.findNearbyParkingSpots(destination, maxWalkingDistance);
    const recommendations: ParkingRecommendation[] = [];

    for (const spot of nearbySpots) {
      const walkingTime = this.calculateWalkingTime(spot.location, destination);
      const totalCost = spot.hourlyRate * duration;
      const availability = this.getAvailabilityLevel(spot);
      
      recommendations.push({
        spot,
        walkingTime,
        totalCost,
        availability,
        recommendation: this.generateRecommendation(spot, walkingTime, totalCost, availability)
      });
    }

    // Sort by best recommendation (availability, walking time, cost)
    return recommendations.sort((a, b) => {
      const scoreA = this.calculateParkingScore(a);
      const scoreB = this.calculateParkingScore(b);
      return scoreB - scoreA;
    });
  }

  /**
   * Get parking for specific user types
   */
  async getParkingForUserType(
    destination: Location,
    userType: 'commuter' | 'tourist' | 'delivery' | 'shopper',
    duration: number
  ): Promise<ParkingRecommendation[]> {
    const allSpots = await this.findParkingNearDestination(destination, 1000, duration);
    
    switch (userType) {
      case 'commuter':
        return allSpots.filter(spot => 
          spot.spot.type === 'office' && 
          spot.totalCost < 100 && 
          spot.spot.isSecure
        );
      
      case 'tourist':
        return allSpots.filter(spot => 
          spot.spot.type === 'mall' || 
          spot.walkingTime < 5
        );
      
      case 'delivery':
        return allSpots.filter(spot => 
          spot.walkingTime < 2 && 
          !spot.spot.restrictions.includes('no_commercial')
        );
      
      case 'shopper':
        return allSpots.filter(spot => 
          spot.spot.type === 'mall' || 
          spot.spot.type === 'market'
        );
      
      default:
        return allSpots;
    }
  }

  /**
   * Real-time parking updates for specific areas
   */
  async getRealTimeParkingUpdates(area: string): Promise<{
    area: string;
    totalSpots: number;
    availableSpots: number;
    occupancyRate: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    peakHours: string[];
    recommendations: string[];
  }> {
    const areaSpots = Array.from(this.parkingSpots.values())
      .filter(spot => spot.location.zone === area);
    
    const totalSpots = areaSpots.reduce((sum, spot) => sum + spot.capacity, 0);
    const availableSpots = areaSpots.reduce((sum, spot) => sum + spot.availableSpots, 0);
    const occupancyRate = ((totalSpots - availableSpots) / totalSpots) * 100;
    
    return {
      area,
      totalSpots,
      availableSpots,
      occupancyRate,
      trend: this.calculateTrend(area),
      peakHours: this.getPeakHours(area),
      recommendations: this.getAreaRecommendations(area, occupancyRate)
    };
  }

  private initializeParkingData(): void {
    // Major parking areas in Nagpur
    const parkingData: Partial<ParkingSpot>[] = [
      {
        id: 'sitabuldi_main',
        location: { latitude: 21.1458, longitude: 79.0882, address: 'Sitabuldi Main Square', zone: 'Sitabuldi', ward: 'Sitabuldi', landmarks: ['Zero Mile'] },
        type: 'mall',
        capacity: 200,
        availableSpots: 45,
        hourlyRate: 20,
        restrictions: [],
        isSecure: true,
        hasShade: true
      },
      {
        id: 'medical_square',
        location: { latitude: 21.1619, longitude: 79.0865, address: 'Medical Square', zone: 'Dharampeth', ward: 'Medical', landmarks: ['Medical College'] },
        type: 'hospital',
        capacity: 150,
        availableSpots: 30,
        hourlyRate: 15,
        restrictions: ['emergency_only'],
        isSecure: true,
        hasShade: false
      },
      {
        id: 'cotton_market',
        location: { latitude: 21.1500, longitude: 79.0900, address: 'Cotton Market Area', zone: 'Sitabuldi', ward: 'Cotton Market', landmarks: ['Cotton Market'] },
        type: 'market',
        capacity: 100,
        availableSpots: 20,
        hourlyRate: 10,
        restrictions: ['no_overnight'],
        isSecure: false,
        hasShade: false
      },
      {
        id: 'dharampeth_office',
        location: { latitude: 21.1400, longitude: 79.0850, address: 'Dharampeth Office Complex', zone: 'Dharampeth', ward: 'Dharampeth', landmarks: [] },
        type: 'office',
        capacity: 300,
        availableSpots: 80,
        hourlyRate: 25,
        restrictions: [],
        isSecure: true,
        hasShade: true
      }
    ];

    parkingData.forEach((data, index) => {
      const spot: ParkingSpot = {
        id: data.id || `parking_${index}`,
        location: data.location!,
        type: data.type || 'street',
        capacity: data.capacity || 50,
        availableSpots: data.availableSpots || 10,
        hourlyRate: data.hourlyRate || 15,
        restrictions: data.restrictions || [],
        walkingDistanceToDestination: 0,
        lastUpdated: new Date(),
        isSecure: data.isSecure || false,
        hasShade: data.hasShade || false
      };
      this.parkingSpots.set(spot.id, spot);
    });
  }

  private findNearbyParkingSpots(destination: Location, maxDistance: number): ParkingSpot[] {
    return Array.from(this.parkingSpots.values()).filter(spot => {
      const distance = this.calculateDistance(spot.location, destination);
      return distance <= maxDistance;
    });
  }

  private calculateDistance(from: Location, to: Location): number {
    // Haversine formula for distance calculation
    const R = 6371000; // Earth's radius in meters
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

  private calculateWalkingTime(from: Location, to: Location): number {
    const distance = this.calculateDistance(from, to);
    return Math.round(distance / 80); // Average walking speed 80m/min
  }

  private getAvailabilityLevel(spot: ParkingSpot): 'high' | 'medium' | 'low' {
    const occupancyRate = (spot.capacity - spot.availableSpots) / spot.capacity;
    if (occupancyRate < 0.5) return 'high';
    if (occupancyRate < 0.8) return 'medium';
    return 'low';
  }

  private generateRecommendation(
    spot: ParkingSpot, 
    walkingTime: number, 
    totalCost: number, 
    availability: string
  ): string {
    const recommendations = [];
    
    if (availability === 'high') {
      recommendations.push('✅ Good availability');
    } else if (availability === 'low') {
      recommendations.push('⚠️ Limited spots available');
    }
    
    if (walkingTime <= 3) {
      recommendations.push('🚶 Very close walking distance');
    } else if (walkingTime > 10) {
      recommendations.push('🚶‍♂️ Long walk required');
    }
    
    if (spot.isSecure) {
      recommendations.push('🔒 Secure parking');
    }
    
    if (spot.hasShade) {
      recommendations.push('🌳 Covered parking');
    }
    
    if (totalCost < 50) {
      recommendations.push('💰 Affordable');
    }
    
    return recommendations.join(' • ');
  }

  private calculateParkingScore(recommendation: ParkingRecommendation): number {
    let score = 0;
    
    // Availability score
    switch (recommendation.availability) {
      case 'high': score += 30; break;
      case 'medium': score += 20; break;
      case 'low': score += 10; break;
    }
    
    // Walking time score (closer is better)
    score += Math.max(0, 20 - recommendation.walkingTime);
    
    // Cost score (cheaper is better)
    score += Math.max(0, 100 - recommendation.totalCost) / 5;
    
    // Security bonus
    if (recommendation.spot.isSecure) score += 10;
    
    // Shade bonus
    if (recommendation.spot.hasShade) score += 5;
    
    return score;
  }

  private calculateTrend(area: string): 'increasing' | 'decreasing' | 'stable' {
    // Simulate trend calculation based on time of day
    const hour = new Date().getHours();
    if (hour >= 9 && hour <= 11) return 'increasing'; // Morning rush
    if (hour >= 17 && hour <= 19) return 'increasing'; // Evening rush
    if (hour >= 12 && hour <= 14) return 'stable'; // Lunch time
    return 'decreasing';
  }

  private getPeakHours(area: string): string[] {
    // Different areas have different peak hours
    switch (area) {
      case 'Sitabuldi':
        return ['9:00-11:00 AM', '1:00-3:00 PM', '6:00-8:00 PM'];
      case 'Dharampeth':
        return ['8:00-10:00 AM', '5:00-7:00 PM'];
      case 'Medical':
        return ['10:00 AM-12:00 PM', '3:00-5:00 PM'];
      default:
        return ['9:00-11:00 AM', '6:00-8:00 PM'];
    }
  }

  private getAreaRecommendations(area: string, occupancyRate: number): string[] {
    const recommendations = [];
    
    if (occupancyRate > 80) {
      recommendations.push('Consider alternative parking areas');
      recommendations.push('Use public transport if possible');
    }
    
    if (occupancyRate < 30) {
      recommendations.push('Good time to find parking');
    }
    
    recommendations.push(`Best time to visit: ${this.getBestTimeToVisit(area)}`);
    
    return recommendations;
  }

  private getBestTimeToVisit(area: string): string {
    switch (area) {
      case 'Sitabuldi':
        return 'Early morning (7-9 AM) or late evening (8-10 PM)';
      case 'Medical':
        return 'Mid-morning (10-11 AM) or afternoon (2-4 PM)';
      default:
        return 'Off-peak hours (11 AM-1 PM, 3-5 PM)';
    }
  }
}