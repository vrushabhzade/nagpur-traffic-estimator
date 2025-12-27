import { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'GET') {
      return res.status(405).json({ error: 'Method not allowed' });
    }

    return res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'Nagpur Traffic Estimator',
      version: '1.0.0',
      uptime: process.uptime(),
      message: '🚦 Traffic intelligence system is operational'
    });

  } catch (error) {
    console.error('Health check error:', error);
    return res.status(500).json({
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    });
  }
}