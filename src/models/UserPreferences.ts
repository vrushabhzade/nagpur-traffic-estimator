/**
 * User preferences model for personalized routing
 */
export interface UserPreferences {
  /** Avoid school zones during school hours */
  avoidSchoolZones: boolean;
  /** Prefer main roads over shortcuts */
  preferMainRoads: boolean;
  /** Accept longer but safer routes */
  acceptLongerSaferRoutes: boolean;
  /** Notification settings */
  notificationSettings: NotificationSettings;
}

/**
 * Notification settings
 */
export interface NotificationSettings {
  /** Enable traffic alerts */
  enableTrafficAlerts: boolean;
  /** Enable safety warnings */
  enableSafetyWarnings: boolean;
  /** Enable enforcement notifications */
  enableEnforcementNotifications: boolean;
  /** WhatsApp integration enabled */
  whatsappIntegration: boolean;
}

/**
 * Traffic alert model
 */
export interface TrafficAlert {
  /** Alert severity */
  severity: AlertSeverity;
  /** Alert message */
  message: string;
  /** Affected geographic area */
  affectedArea: GeographicArea;
  /** Estimated duration in minutes */
  estimatedDuration: number;
  /** Alternative actions */
  alternativeActions: string[];
}

/**
 * Alert severity levels
 */
export enum AlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  CRITICAL = 'critical'
}

// Import GeographicArea from Location model
import { GeographicArea } from './Location';