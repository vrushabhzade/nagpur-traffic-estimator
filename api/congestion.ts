import { VercelRequest, VercelResponse } from '@vercel/node';
import { CongestionHotspotService } from '../src/services/CongestionHotspotService';
import { Location } from '../src/models/Location';

const congestionService = new CongestionHotspotService();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'GET') {
      const { type, area, userType, lat, lng } = req.query;

      if (type === 'hotspots') {
        const hotspots = await congestionService.getCurrentHotspots();
        
        return res.status(200).json({
          success: true,
          hotspots,
          totalHotspots: hotspots.length,
          severeCongestion: hotspots.filter(h => h.currentCongestionLevel === 'severe').length,
          timestamp: new Date().toISOString()
        });

      } else if (type === 'alerts' && area) {
        const alerts = await congestionService.getAreaAlerts(area as string);
        
        return res.status(200).json({
          success: true,
          area,
          alerts,
          totalAlerts: alerts.length,
          timestamp: new Date().toISOString()
        });

      } else if (type === 'advice' && userType && lat && lng) {
        const currentLocation: Location = {
          latitude: parseFloat(lat as string),
          longitude: parseFloat(lng as string),
          address: '',
          ward: '',
          zone: '',
          landmarks: []
        };

        const advice = await congestionService.getPeakHourAdvice(
          userType as 'commuter' | 'tourist' | 'delivery',
          currentLocation
        );

        return res.status(200).json({
          success: true,
          userType,
          location: currentLocation,
          advice,
          timestamp: new Date().toISOString()
        });

      } else {
        return res.status(400).json({
          error: 'Invalid parameters',
          message: 'Please provide valid type parameter (hotspots, alerts, advice)'
        });
      }

    } else if (req.method === 'POST') {
      const { origin, destination, futureTime } = req.body;

      if (!origin || !destination) {
        return res.status(400).json({
          error: 'Missing required parameters',
          message: 'Please provide both origin and destination'
        });
      }

      const originLocation: Location = {
        latitude: origin.latitude,
        longitude: origin.longitude,
        address: origin.address || '',
        ward: origin.ward || '',
        zone: origin.zone || '',
        landmarks: origin.landmarks || []
      };

      const destinationLocation: Location = {
        latitude: destination.latitude,
        longitude: destination.longitude,
        address: destination.address || '',
        ward: destination.ward || '',
        zone: destination.zone || '',
        landmarks: destination.landmarks || []
      };

      if (futureTime) {
        // Predict future congestion
        const prediction = await congestionService.predictCongestion(
          destinationLocation,
          new Date(futureTime)
        );

        return res.status(200).json({
          success: true,
          type: 'prediction',
          location: destinationLocation,
          futureTime,
          prediction,
          timestamp: new Date().toISOString()
        });

      } else {
        // Get current route congestion
        const routeCongestion = await congestionService.getRouteCongestion(
          originLocation,
          destinationLocation
        );

        return res.status(200).json({
          success: true,
          type: 'route_analysis',
          origin: originLocation,
          destination: destinationLocation,
          congestionAnalysis: routeCongestion,
          timestamp: new Date().toISOString()
        });
      }

    } else {
      return res.status(405).json({ error: 'Method not allowed' });
    }

  } catch (error) {
    console.error('Congestion service error:', error);
    return res.status(500).json({
      error: 'Failed to get congestion information',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}