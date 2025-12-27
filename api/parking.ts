import { VercelRequest, VercelResponse } from '@vercel/node';
import { ParkingAvailabilityService } from '../src/services/ParkingAvailabilityService';
import { Location } from '../src/models/Location';

const parkingService = new ParkingAvailabilityService();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'POST') {
      const { destination, userType, duration, maxWalkingDistance } = req.body;

      if (!destination) {
        return res.status(400).json({ 
          error: 'Missing required parameters',
          message: 'Please provide destination location'
        });
      }

      const destinationLocation: Location = {
        latitude: destination.latitude,
        longitude: destination.longitude,
        address: destination.address || '',
        ward: destination.ward || '',
        zone: destination.zone || '',
        landmarks: destination.landmarks || []
      };

      let recommendations;
      
      if (userType) {
        recommendations = await parkingService.getParkingForUserType(
          destinationLocation,
          userType,
          duration || 2
        );
      } else {
        recommendations = await parkingService.findParkingNearDestination(
          destinationLocation,
          maxWalkingDistance || 500,
          duration || 2
        );
      }

      return res.status(200).json({
        success: true,
        destination: destinationLocation,
        userType: userType || 'general',
        duration: duration || 2,
        recommendations,
        totalOptions: recommendations.length,
        timestamp: new Date().toISOString()
      });

    } else if (req.method === 'GET') {
      const { area } = req.query;
      
      if (area) {
        const areaUpdates = await parkingService.getRealTimeParkingUpdates(area as string);
        
        return res.status(200).json({
          success: true,
          areaUpdates,
          timestamp: new Date().toISOString()
        });
      } else {
        return res.status(400).json({
          error: 'Missing area parameter',
          message: 'Please provide area name for parking updates'
        });
      }
    } else {
      return res.status(405).json({ error: 'Method not allowed' });
    }

  } catch (error) {
    console.error('Parking service error:', error);
    return res.status(500).json({
      error: 'Failed to get parking information',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}