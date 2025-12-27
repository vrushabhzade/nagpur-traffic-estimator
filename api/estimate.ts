import { VercelRequest, VercelResponse } from '@vercel/node';
import { NagpurTrafficPredictionEngine } from '../src/services/TrafficPredictionEngine';
import { Location } from '../src/models/Location';

const predictionEngine = new NagpurTrafficPredictionEngine();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    const { from, to, departureTime } = req.body;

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

    // Get traffic estimate
    const estimate = await predictionEngine.estimateTravel(
      fromLocation,
      toLocation,
      departure
    );

    return res.status(200).json({
      success: true,
      estimate,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Traffic estimation error:', error);
    return res.status(500).json({
      error: 'Failed to estimate traffic',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}