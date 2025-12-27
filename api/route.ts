import { VercelRequest, VercelResponse } from '@vercel/node';
import { NagpurRouteOptimizationService } from '../src/services/RouteOptimizationService';
import { Location } from '../src/models/Location';

const routeService = new NagpurRouteOptimizationService();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { from, to, departureTime, preferences } = req.body;

    if (!from || !to) {
      return res.status(400).json({ 
        error: 'Missing required parameters',
        message: 'Please provide both "from" and "to" locations'
      });
    }

    // Create Location objects
    const fromLocation: Location = {
      latitude: from.latitude,
      longitude: from.longitude,
      address: from.address || '',
      ward: from.ward || '',
      zone: from.zone || '',
      landmarks: from.landmarks || []
    };

    const toLocation: Location = {
      latitude: to.latitude,
      longitude: to.longitude,
      address: to.address || '',
      ward: to.ward || '',
      zone: to.zone || '',
      landmarks: to.landmarks || []
    };

    const departure = departureTime ? new Date(departureTime) : new Date();

    // Get optimized route
    const routeRequest = {
      origin: fromLocation,
      destination: toLocation,
      departureTime: departure,
      preferences: preferences || {}
    };
    
    const routeResponse = await routeService.calculateOptimalRoute(routeRequest);

    return res.status(200).json({
      success: true,
      route: routeResponse.primaryRoute,
      alternatives: routeResponse.alternativeRoutes,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Route optimization error:', error);
    return res.status(500).json({
      error: 'Failed to optimize route',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}