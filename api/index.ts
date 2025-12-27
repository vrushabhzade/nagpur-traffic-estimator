import { VercelRequest, VercelResponse } from '@vercel/node';
import { NagpurTrafficEstimator } from '../src/index';
import { readFileSync } from 'fs';
import { join } from 'path';

// Initialize the traffic estimator
const trafficEstimator = new NagpurTrafficEstimator();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    // Initialize if not already done
    if (!trafficEstimator.isInitialized()) {
      await trafficEstimator.initialize();
    }

    // Handle different routes
    const { method, url } = req;
    
    if (method === 'GET' && (url === '/' || url === '/index.html')) {
      // Serve the HTML page
      try {
        const htmlPath = join(process.cwd(), 'public', 'index.html');
        const html = readFileSync(htmlPath, 'utf-8');
        res.setHeader('Content-Type', 'text/html');
        return res.status(200).send(html);
      } catch (error) {
        // Fallback to JSON response if HTML file not found
        return res.status(200).json({
          message: '🚦 Nagpur Traffic Estimator API',
          description: '📍 Hyperlocal traffic intelligence for Nagpur city',
          version: '1.0.0',
          status: 'operational',
          endpoints: {
            '/api/health': 'Health check',
            '/api/estimate': 'Get traffic estimate',
            '/api/route': 'Get optimized route',
            '/api/zones': 'Get traffic zones'
          }
        });
      }
    }

    if (method === 'GET' && url?.startsWith('/api/health')) {
      return res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        initialized: trafficEstimator.isInitialized(),
        version: '1.0.0',
        uptime: process.uptime()
      });
    }

    // Default response for unhandled routes
    return res.status(404).json({
      error: 'Route not found',
      message: 'Please check the API documentation for available endpoints',
      availableEndpoints: [
        'GET /',
        'GET /api/health',
        'POST /api/estimate',
        'POST /api/route',
        'GET /api/zones'
      ]
    });

  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process request'
    });
  }
}