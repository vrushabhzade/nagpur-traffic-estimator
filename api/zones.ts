import { VercelRequest, VercelResponse } from '@vercel/node';
import { NAGPUR_CONSTANTS } from '../src/utils/constants';

// Define the 11 administrative zones of Nagpur
const NAGPUR_ZONES = [
  { id: 1, name: 'Laxmi Nagar', description: 'Central commercial zone' },
  { id: 2, name: 'Hanuman Nagar', description: 'Residential and commercial mix' },
  { id: 3, name: 'Dharampeth', description: 'Historic and cultural center' },
  { id: 4, name: 'Sitabuldi', description: 'Main commercial district' },
  { id: 5, name: 'Gandhibagh', description: 'Government and institutional area' },
  { id: 6, name: 'Satranjipura', description: 'Industrial and residential zone' },
  { id: 7, name: 'Mangalwari', description: 'Traditional market area' },
  { id: 8, name: 'Ashi Nagar', description: 'Developing residential zone' },
  { id: 9, name: 'Nehru Nagar', description: 'Educational and residential hub' },
  { id: 10, name: 'Lakadganj', description: 'Commercial and transport center' },
  { id: 11, name: 'Itwari', description: 'Railway and commercial zone' }
];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    return res.status(200).json({
      success: true,
      zones: NAGPUR_ZONES,
      totalZones: NAGPUR_ZONES.length,
      totalWards: NAGPUR_CONSTANTS.TOTAL_WARDS,
      description: 'Administrative zones of Nagpur city for traffic management',
      centralReference: {
        name: 'Zero Mile Monument',
        coordinates: NAGPUR_CONSTANTS.ZERO_MILE
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Zones API error:', error);
    return res.status(500).json({
      error: 'Failed to fetch zones',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}