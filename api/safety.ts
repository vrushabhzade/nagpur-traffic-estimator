import { VercelRequest, VercelResponse } from '@vercel/node';
import { SafetyAlertService } from '../src/services/SafetyAlertService';
import { Location } from '../src/models/Location';

const safetyService = new SafetyAlertService();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method === 'GET') {
      const { type, area, userType, lat, lng, timeOfDay } = req.query;

      if (type === 'alerts') {
        const alerts = await safetyService.getActiveAlerts(area as string);
        
        return res.status(200).json({
          success: true,
          area: area || 'all',
          alerts,
          totalAlerts: alerts.length,
          criticalAlerts: alerts.filter(a => a.severity === 'critical').length,
          timestamp: new Date().toISOString()
        });

      } else if (type === 'recommendations' && userType && lat && lng) {
        const location: Location = {
          latitude: parseFloat(lat as string),
          longitude: parseFloat(lng as string),
          address: '',
          ward: '',
          zone: '',
          landmarks: []
        };

        const recommendations = await safetyService.getSafetyRecommendations(
          userType as 'commuter' | 'tourist' | 'delivery' | 'elderly' | 'student',
          location,
          timeOfDay as 'morning' | 'afternoon' | 'evening' | 'night'
        );

        return res.status(200).json({
          success: true,
          recommendations,
          timestamp: new Date().toISOString()
        });

      } else if (type === 'school-zones') {
        const schoolSafety = await safetyService.getSchoolZoneSafety();
        
        return res.status(200).json({
          success: true,
          schoolZoneSafety: schoolSafety,
          timestamp: new Date().toISOString()
        });

      } else if (type === 'weather-alerts') {
        const weatherSafety = await safetyService.getWeatherSafetyAlerts();
        
        return res.status(200).json({
          success: true,
          weatherSafety,
          timestamp: new Date().toISOString()
        });

      } else {
        return res.status(400).json({
          error: 'Invalid parameters',
          message: 'Please provide valid type parameter (alerts, recommendations, school-zones, weather-alerts)'
        });
      }

    } else if (req.method === 'POST') {
      const { action, origin, destination, userType, incident } = req.body;

      if (action === 'route-analysis' && origin && destination && userType) {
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

        const routeSafety = await safetyService.getRouteSafetyAnalysis(
          originLocation,
          destinationLocation,
          userType
        );

        return res.status(200).json({
          success: true,
          origin: originLocation,
          destination: destinationLocation,
          userType,
          routeSafety,
          timestamp: new Date().toISOString()
        });

      } else if (action === 'report-incident' && incident) {
        const location: Location = {
          latitude: incident.location.latitude,
          longitude: incident.location.longitude,
          address: incident.location.address || '',
          ward: incident.location.ward || '',
          zone: incident.location.zone || '',
          landmarks: incident.location.landmarks || []
        };

        const report = await safetyService.reportSafetyIncident(
          location,
          incident.type,
          incident.description,
          incident.severity,
          incident.reportedBy || 'user'
        );

        return res.status(200).json({
          success: true,
          report,
          timestamp: new Date().toISOString()
        });

      } else {
        return res.status(400).json({
          error: 'Invalid action or missing parameters',
          message: 'Please provide valid action (route-analysis, report-incident) with required parameters'
        });
      }

    } else {
      return res.status(405).json({ error: 'Method not allowed' });
    }

  } catch (error) {
    console.error('Safety service error:', error);
    return res.status(500).json({
      error: 'Failed to get safety information',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}