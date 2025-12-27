import { Location, Route, TrafficAlert } from '../models';
import { AlertSeverity } from '../models/UserPreferences';
import { NAGPUR_CONSTANTS } from '../utils/constants';

/**
 * User interface service interface
 */
export interface UserInterfaceService {
  /**
   * Display route with Nagpur-specific context
   */
  displayRoute(route: Route, context: DisplayContext): Promise<RouteDisplay>;

  /**
   * Show safety notifications
   */
  showSafetyNotifications(location: Location, route: Route): Promise<SafetyNotification[]>;

  /**
   * Format traffic alerts for display
   */
  formatTrafficAlerts(alerts: TrafficAlert[]): Promise<FormattedAlert[]>;

  /**
   * Get zone-based display configuration
   */
  getZoneDisplayConfig(zoneId: string): Promise<ZoneDisplayConfig>;
}

/**
 * Display context for routes
 */
export interface DisplayContext {
  /** Current time */
  currentTime: Date;
  /** User location */
  userLocation: Location;
  /** Display preferences */
  displayPreferences: DisplayPreferences;
  /** Active events affecting display */
  activeEvents: Event[];
}

/**
 * Route display model
 */
export interface RouteDisplay {
  /** Formatted route information */
  routeInfo: FormattedRouteInfo;
  /** Visual elements */
  visualElements: VisualElement[];
  /** Warnings and alerts */
  warnings: DisplayWarning[];
  /** Local context information */
  localContext: LocalContextInfo[];
}

/**
 * Formatted route information
 */
export interface FormattedRouteInfo {
  /** Route summary */
  summary: string;
  /** Estimated time with confidence */
  estimatedTime: string;
  /** Distance information */
  distance: string;
  /** Key waypoints */
  keyWaypoints: string[];
}

/**
 * Visual element for map display
 */
export interface VisualElement {
  /** Element type */
  type: VisualElementType;
  /** Location */
  location: Location;
  /** Display properties */
  properties: VisualProperties;
}

/**
 * Visual element types
 */
export enum VisualElementType {
  ROUTE_LINE = 'route_line',
  TRAFFIC_LIGHT = 'traffic_light',
  CONSTRUCTION_ZONE = 'construction_zone',
  SCHOOL_ZONE = 'school_zone',
  ENFORCEMENT_CAMERA = 'enforcement_camera',
  LANDMARK = 'landmark'
}

/**
 * Visual properties
 */
export interface VisualProperties {
  /** Color code */
  color: string;
  /** Icon identifier */
  icon?: string;
  /** Size multiplier */
  size: number;
  /** Animation type */
  animation?: AnimationType;
}

/**
 * Animation types
 */
export enum AnimationType {
  NONE = 'none',
  PULSE = 'pulse',
  BLINK = 'blink',
  FLOW = 'flow'
}

/**
 * Display warning model
 */
export interface DisplayWarning {
  /** Warning type */
  type: WarningType;
  /** Warning message */
  message: string;
  /** Severity level */
  severity: WarningSeverity;
  /** Affected location */
  location?: Location;
}

/**
 * Warning types
 */
export enum WarningType {
  SPEED_LIMIT = 'speed_limit',
  SCHOOL_ZONE = 'school_zone',
  CONSTRUCTION = 'construction',
  ENFORCEMENT = 'enforcement',
  WEATHER = 'weather',
  PETH_STRUCTURE = 'peth_structure'
}

/**
 * Warning severity levels
 */
export enum WarningSeverity {
  INFO = 'info',
  CAUTION = 'caution',
  WARNING = 'warning',
  CRITICAL = 'critical'
}

/**
 * Local context information
 */
export interface LocalContextInfo {
  /** Context type */
  type: ContextType;
  /** Information text */
  text: string;
  /** Relevance score (0-1) */
  relevance: number;
}

/**
 * Context types
 */
export enum ContextType {
  LANDMARK = 'landmark',
  MARKET_TIMING = 'market_timing',
  BLINKER_MODE = 'blinker_mode',
  ZONE_INFO = 'zone_info',
  HISTORICAL_NOTE = 'historical_note'
}

/**
 * Safety notification model
 */
export interface SafetyNotification {
  /** Notification identifier */
  id: string;
  /** Notification type */
  type: SafetyNotificationType;
  /** Message text */
  message: string;
  /** Priority level */
  priority: NotificationPriority;
  /** Display duration in seconds */
  displayDuration: number;
}

/**
 * Safety notification types
 */
export enum SafetyNotificationType {
  SPEED_WARNING = 'speed_warning',
  PEDESTRIAN_ALERT = 'pedestrian_alert',
  SCHOOL_ZONE_ALERT = 'school_zone_alert',
  ENFORCEMENT_WARNING = 'enforcement_warning'
}

/**
 * Notification priority levels
 */
export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

/**
 * Formatted alert model
 */
export interface FormattedAlert {
  /** Original alert */
  originalAlert: TrafficAlert;
  /** Formatted message */
  formattedMessage: string;
  /** Display color */
  displayColor: string;
  /** Icon identifier */
  icon: string;
  /** Action buttons */
  actions: AlertAction[];
}

/**
 * Alert action model
 */
export interface AlertAction {
  /** Action identifier */
  id: string;
  /** Action label */
  label: string;
  /** Action type */
  type: AlertActionType;
}

/**
 * Alert action types
 */
export enum AlertActionType {
  DISMISS = 'dismiss',
  VIEW_DETAILS = 'view_details',
  FIND_ALTERNATE = 'find_alternate',
  SHARE = 'share'
}

/**
 * Zone display configuration
 */
export interface ZoneDisplayConfig {
  /** Zone identifier */
  zoneId: string;
  /** Color scheme */
  colorScheme: ColorScheme;
  /** Default landmarks */
  defaultLandmarks: Location[];
  /** Display preferences */
  displayPreferences: ZoneDisplayPreferences;
}

/**
 * Color scheme for zone display
 */
export interface ColorScheme {
  /** Primary color */
  primary: string;
  /** Secondary color */
  secondary: string;
  /** Accent color */
  accent: string;
  /** Warning color */
  warning: string;
  /** Error color */
  error: string;
}

/**
 * Zone-specific display preferences
 */
export interface ZoneDisplayPreferences {
  /** Show peth structure warnings */
  showPethWarnings: boolean;
  /** Highlight market areas */
  highlightMarketAreas: boolean;
  /** Show enforcement zones */
  showEnforcementZones: boolean;
  /** Display local landmarks */
  displayLocalLandmarks: boolean;
}

/**
 * Display preferences model
 */
export interface DisplayPreferences {
  /** Theme (light/dark) */
  theme: 'light' | 'dark';
  /** Language preference */
  language: 'en' | 'hi' | 'mr';
  /** Show detailed information */
  showDetailedInfo: boolean;
  /** Animation enabled */
  animationEnabled: boolean;
}

// Import Event from models
import { Event } from '../models/Event';

/**
 * Concrete implementation of UserInterfaceService with Nagpur-centric design
 */

/**
 * Concrete implementation of UserInterfaceService with Nagpur-centric design
 */
export class NagpurUserInterfaceService implements UserInterfaceService {
  
  /**
   * Nagpur administrative zones with local landmarks
   */
  private readonly NAGPUR_ZONES = {
    '1': {
      name: 'Sitabuldi Zone',
      inspector: 'Zone Inspector 1',
      landmarks: ['Zero Mile Monument', 'Sitabuldi Fort', 'Central Mall'],
      colorScheme: { primary: '#FF6B35', secondary: '#F7931E', accent: '#FFD23F', warning: '#FF4444', error: '#CC0000' }
    },
    '2': {
      name: 'Dharampeth Zone', 
      inspector: 'Zone Inspector 2',
      landmarks: ['Dharampeth Square', 'Peth Structure Areas', 'Cotton Market'],
      colorScheme: { primary: '#4ECDC4', secondary: '#44A08D', accent: '#96CEB4', warning: '#FF8C42', error: '#CC0000' }
    },
    '3': {
      name: 'Dhantoli Zone',
      inspector: 'Zone Inspector 3', 
      landmarks: ['Medical Square', 'Civil Lines', 'High Court'],
      colorScheme: { primary: '#45B7D1', secondary: '#2E86AB', accent: '#A8E6CF', warning: '#FF6B6B', error: '#CC0000' }
    },
    '4': {
      name: 'Ajni Zone',
      inspector: 'Zone Inspector 4',
      landmarks: ['Ajni Square', 'Railway Station', 'Ajni Market'],
      colorScheme: { primary: '#96CEB4', secondary: '#FFEAA7', accent: '#DDA0DD', warning: '#FF7675', error: '#CC0000' }
    },
    '5': {
      name: 'Gandhibagh Zone',
      inspector: 'Zone Inspector 5',
      landmarks: ['Gandhibagh', 'Variety Square', 'Central Bazaar'],
      colorScheme: { primary: '#FFEAA7', secondary: '#FDCB6E', accent: '#E17055', warning: '#E84393', error: '#CC0000' }
    },
    '6': {
      name: 'Itwari Zone',
      inspector: 'Zone Inspector 6',
      landmarks: ['Itwari Market', 'Vegetable Market', 'Mahal Area'],
      colorScheme: { primary: '#A29BFE', secondary: '#6C5CE7', accent: '#FD79A8', warning: '#FDCB6E', error: '#CC0000' }
    },
    '7': {
      name: 'Lakadganj Zone',
      inspector: 'Zone Inspector 7',
      landmarks: ['Lakadganj', 'Kasturchand Park', 'Jhansi Rani Square'],
      colorScheme: { primary: '#FD79A8', secondary: '#E84393', accent: '#00B894', warning: '#FDCB6E', error: '#CC0000' }
    },
    '8': {
      name: 'Sadar Zone',
      inspector: 'Zone Inspector 8',
      landmarks: ['Sadar Market', 'GPO', 'Club Road'],
      colorScheme: { primary: '#00B894', secondary: '#00A085', accent: '#55A3FF', warning: '#FF7675', error: '#CC0000' }
    },
    '9': {
      name: 'Hanuman Nagar Zone',
      inspector: 'Zone Inspector 9',
      landmarks: ['Hanuman Nagar', 'Manewada Square', 'Ring Road'],
      colorScheme: { primary: '#55A3FF', secondary: '#2D3436', accent: '#A29BFE', warning: '#E17055', error: '#CC0000' }
    },
    '10': {
      name: 'Nandanvan Zone',
      inspector: 'Zone Inspector 10',
      landmarks: ['Nandanvan', 'Trimurti Nagar', 'Amravati Road'],
      colorScheme: { primary: '#FF7675', secondary: '#E17055', accent: '#FFEAA7', warning: '#A29BFE', error: '#CC0000' }
    },
    '11': {
      name: 'Wadi Zone',
      inspector: 'Zone Inspector 11',
      landmarks: ['Wadi', 'Orange City Road', 'Outer Ring Road'],
      colorScheme: { primary: '#E17055', secondary: '#D63031', accent: '#00B894', warning: '#FDCB6E', error: '#CC0000' }
    }
  };

  /**
   * Traffic condition color coding system
   */
  private readonly TRAFFIC_COLORS = {
    FREE_FLOW: '#00B894',      // Green - smooth traffic
    LIGHT: '#FFEAA7',          // Light yellow - light congestion  
    MODERATE: '#FDCB6E',       // Orange - moderate congestion
    HEAVY: '#E17055',          // Red-orange - heavy congestion
    SEVERE: '#D63031',         // Red - severe congestion
    CONSTRUCTION: '#6C5CE7',   // Purple - construction impact
    EVENT_DISRUPTION: '#E84393', // Pink - festival/event disruption
    SCHOOL_ZONE: '#55A3FF',    // Blue - school zone active
    ENFORCEMENT: '#2D3436'     // Dark gray - enforcement zone
  };

  /**
   * Display route with Nagpur-specific context
   */
  async displayRoute(route: Route, context: DisplayContext): Promise<RouteDisplay> {
    const routeInfo = await this.formatRouteInfo(route, context);
    const visualElements = await this.createVisualElements(route, context);
    const warnings = await this.generateWarnings(route, context);
    const localContext = await this.getLocalContextInfo(route, context);

    return {
      routeInfo,
      visualElements,
      warnings,
      localContext
    };
  }

  /**
   * Show safety notifications based on location and route
   */
  async showSafetyNotifications(location: Location, route: Route): Promise<SafetyNotification[]> {
    const notifications: SafetyNotification[] = [];

    // Check for high-speed areas (>60 km/h)
    if (this.isHighSpeedArea(location)) {
      notifications.push({
        id: `speed_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.SPEED_WARNING,
        message: `Speed limit warning: You are entering a high-speed area (>60 km/h). Areas like Orange City Road and Amravati Road require extra caution. Maintain safe following distance.`,
        priority: NotificationPriority.HIGH,
        displayDuration: 8
      });
    }

    // Check for pedestrian safety areas (Ring Road, Central Bazaar)
    if (this.isPedestrianSafetyArea(location)) {
      notifications.push({
        id: `pedestrian_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.PEDESTRIAN_ALERT,
        message: `Pedestrian safety alert: High pedestrian activity area. Exercise caution around Ring Road and Central Bazaar areas. Watch for crossing pedestrians and cyclists.`,
        priority: NotificationPriority.MEDIUM,
        displayDuration: 6
      });
    }

    // Check for school zones during active hours
    if (this.isActiveSchoolZone(location)) {
      notifications.push({
        id: `school_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.SCHOOL_ZONE_ALERT,
        message: `Safe School Zone: Reduced speed (20 km/h max) and extra caution required. School hours: 6:45-8:00 AM and 1:30-2:45 PM. Children present - drive slowly.`,
        priority: NotificationPriority.URGENT,
        displayDuration: 10
      });
    }

    // Check for enforcement zones
    if (this.isEnforcementZone(location)) {
      notifications.push({
        id: `enforcement_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.ENFORCEMENT_WARNING,
        message: `E-challan enforcement zone: Automated monitoring active at ${location.landmarks[0] || location.address}. Ensure compliance with traffic rules, helmet usage, and speed limits.`,
        priority: NotificationPriority.HIGH,
        displayDuration: 7
      });
    }

    // Check for modified vehicle risks
    if (this.hasModifiedVehicleRisk(location)) {
      notifications.push({
        id: `modified_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.ENFORCEMENT_WARNING,
        message: `Enhanced enforcement area: Modified vehicles (silencer modifications, fancy number plates) face increased scrutiny. Ensure vehicle compliance.`,
        priority: NotificationPriority.HIGH,
        displayDuration: 8
      });
    }

    // Check for weather-related safety concerns
    const weatherNotification = await this.getWeatherSafetyNotification(location);
    if (weatherNotification) {
      notifications.push(weatherNotification);
    }

    // Check for construction safety
    const constructionNotification = this.getConstructionSafetyNotification(location, route);
    if (constructionNotification) {
      notifications.push(constructionNotification);
    }

    return notifications;
  }

  /**
   * Get weather-related safety notification
   */
  private async getWeatherSafetyNotification(location: Location): Promise<SafetyNotification | null> {
    // Check if location is in flood-prone area during monsoon
    const isFloodProne = this.isFloodProneArea(location);
    const isMonsoonSeason = this.isMonsoonSeason();
    
    if (isFloodProne && isMonsoonSeason) {
      return {
        id: `weather_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.PEDESTRIAN_ALERT, // Using existing enum
        message: `Monsoon safety alert: Flood-prone intersection ahead. Avoid during heavy rainfall. Consider alternate routes during peak monsoon.`,
        priority: NotificationPriority.HIGH,
        displayDuration: 9
      };
    }
    
    return null;
  }

  /**
   * Get construction-related safety notification
   */
  private getConstructionSafetyNotification(location: Location, route: Route): SafetyNotification | null {
    const hasConstruction = route.restrictions.some(r => 
      r.type === 'construction' && 
      this.isLocationNear(location, r.location)
    );
    
    if (hasConstruction) {
      return {
        id: `construction_safety_${location.zone}_${Date.now()}`,
        type: SafetyNotificationType.SPEED_WARNING,
        message: `Construction zone safety: Reduced speed limits, lane changes, and worker safety zones active. Follow temporary signage and maintain safe distance.`,
        priority: NotificationPriority.HIGH,
        displayDuration: 8
      };
    }
    
    return null;
  }

  /**
   * Format traffic alerts for display
   */
  async formatTrafficAlerts(alerts: TrafficAlert[]): Promise<FormattedAlert[]> {
    return alerts.map(alert => ({
      originalAlert: alert,
      formattedMessage: this.formatAlertMessage(alert),
      displayColor: this.getAlertColor(alert.severity),
      icon: this.getAlertIcon(alert.severity),
      actions: this.getAlertActions(alert)
    }));
  }

  /**
   * Get zone-based display configuration
   */
  async getZoneDisplayConfig(zoneId: string): Promise<ZoneDisplayConfig> {
    const zoneInfo = this.NAGPUR_ZONES[zoneId as keyof typeof this.NAGPUR_ZONES];
    
    if (!zoneInfo) {
      throw new Error(`Invalid zone ID: ${zoneId}`);
    }

    // Create landmark locations based on zone
    const defaultLandmarks = zoneInfo.landmarks.map((landmark, index) => ({
      latitude: NAGPUR_CONSTANTS.ZERO_MILE.latitude + (Math.random() - 0.5) * 0.02,
      longitude: NAGPUR_CONSTANTS.ZERO_MILE.longitude + (Math.random() - 0.5) * 0.02,
      address: landmark,
      ward: `Ward ${zoneId}${index + 1}`,
      zone: zoneId,
      landmarks: [landmark]
    }));

    return {
      zoneId,
      colorScheme: zoneInfo.colorScheme,
      defaultLandmarks,
      displayPreferences: {
        showPethWarnings: zoneId === '2', // Dharampeth has peth structures
        highlightMarketAreas: ['2', '4', '5', '6'].includes(zoneId), // Market zones
        showEnforcementZones: true,
        displayLocalLandmarks: true
      }
    };
  }

  /**
   * Format route information with Zero Mile Monument as reference
   */
  private async formatRouteInfo(route: Route, context: DisplayContext): Promise<FormattedRouteInfo> {
    const distanceFromZeroMile = this.calculateDistanceFromZeroMile(route.waypoints[0]);
    const confidenceText = this.getConfidenceText(route);
    
    return {
      summary: `Route from ${route.waypoints[0].address} to ${route.waypoints[route.waypoints.length - 1].address}`,
      estimatedTime: `${route.estimatedDuration} min ${confidenceText}`,
      distance: `${route.distance.toFixed(1)} km (${distanceFromZeroMile.toFixed(1)} km from Zero Mile)`,
      keyWaypoints: route.waypoints.slice(1, -1).map(wp => wp.landmarks[0] || wp.address)
    };
  }

  /**
   * Create visual elements for map display
   */
  private async createVisualElements(route: Route, context: DisplayContext): Promise<VisualElement[]> {
    const elements: VisualElement[] = [];

    // Add Zero Mile Monument as central reference
    elements.push({
      type: VisualElementType.LANDMARK,
      location: {
        latitude: NAGPUR_CONSTANTS.ZERO_MILE.latitude,
        longitude: NAGPUR_CONSTANTS.ZERO_MILE.longitude,
        address: 'Zero Mile Monument',
        ward: 'Central',
        zone: '1',
        landmarks: ['Zero Mile Monument', 'Central Reference Point']
      },
      properties: {
        color: '#FFD700', // Gold color for central reference
        icon: 'monument',
        size: 1.5,
        animation: AnimationType.PULSE
      }
    });

    // Add route line with traffic-aware coloring
    route.waypoints.forEach((waypoint, index) => {
      if (index < route.waypoints.length - 1) {
        elements.push({
          type: VisualElementType.ROUTE_LINE,
          location: waypoint,
          properties: {
            color: this.getRouteSegmentColor(waypoint, context),
            size: 1.0,
            animation: AnimationType.FLOW
          }
        });
      }
    });

    // Add zone-specific landmarks
    for (const waypoint of route.waypoints) {
      const zoneConfig = await this.getZoneDisplayConfig(waypoint.zone);
      zoneConfig.defaultLandmarks.forEach(landmark => {
        elements.push({
          type: VisualElementType.LANDMARK,
          location: landmark,
          properties: {
            color: zoneConfig.colorScheme.primary,
            icon: 'landmark',
            size: 0.8
          }
        });
      });
    }

    return elements;
  }

  /**
   * Generate warnings for the route
   */
  private async generateWarnings(route: Route, context: DisplayContext): Promise<DisplayWarning[]> {
    const warnings: DisplayWarning[] = [];

    // Check for peth structure areas (narrow lanes in Dharampeth)
    for (const waypoint of route.waypoints) {
      if (waypoint.zone === '2' && waypoint.landmarks.some(l => l.includes('Peth'))) {
        warnings.push({
          type: WarningType.PETH_STRUCTURE,
          message: 'Narrow peth structure lanes ahead. Exercise caution in historic market areas. Two-wheelers recommended over four-wheelers.',
          severity: WarningSeverity.CAUTION,
          location: waypoint
        });
      }
    }

    // Check for construction zones
    route.restrictions.forEach(restriction => {
      if (restriction.type === 'construction') {
        warnings.push({
          type: WarningType.CONSTRUCTION,
          message: `Construction zone: ${restriction.description}. Expect delays and lane diversions. Follow temporary signage.`,
          severity: WarningSeverity.WARNING,
          location: restriction.location
        });
      }
    });

    // Check for market timing conflicts
    const marketWarnings = this.getMarketTimingWarnings(route, context);
    warnings.push(...marketWarnings);

    // Check for enforcement zones
    const enforcementWarnings = this.getEnforcementWarnings(route);
    warnings.push(...enforcementWarnings);

    // Check for weather-related warnings
    const weatherWarnings = await this.getWeatherWarnings(route);
    warnings.push(...weatherWarnings);

    return warnings;
  }

  /**
   * Get market timing related warnings
   */
  private getMarketTimingWarnings(route: Route, context: DisplayContext): DisplayWarning[] {
    const warnings: DisplayWarning[] = [];
    const currentHour = context.currentTime.getHours();
    
    for (const waypoint of route.waypoints) {
      // Cotton Market timing (early morning rush)
      if (waypoint.landmarks.some(l => l.includes('Cotton Market')) && 
          currentHour >= 5 && currentHour <= 9) {
        warnings.push({
          type: WarningType.CONSTRUCTION, // Reusing enum
          message: 'Cotton Market peak hours (5:00-9:00 AM). Heavy truck traffic and congestion expected.',
          severity: WarningSeverity.WARNING,
          location: waypoint
        });
      }
      
      // Vegetable Market timing
      if (waypoint.landmarks.some(l => l.includes('Vegetable Market')) && 
          currentHour >= 4 && currentHour <= 8) {
        warnings.push({
          type: WarningType.CONSTRUCTION, // Reusing enum
          message: 'Vegetable Market active hours (4:00-8:00 AM). Expect loading/unloading activities and narrow passages.',
          severity: WarningSeverity.CAUTION,
          location: waypoint
        });
      }
    }
    
    return warnings;
  }

  /**
   * Get enforcement related warnings
   */
  private getEnforcementWarnings(route: Route): DisplayWarning[] {
    const warnings: DisplayWarning[] = [];
    
    for (const waypoint of route.waypoints) {
      if (NAGPUR_CONSTANTS.PROBLEM_INTERSECTIONS.some(intersection => 
          waypoint.landmarks.includes(intersection))) {
        warnings.push({
          type: WarningType.ENFORCEMENT,
          message: `High enforcement area: ${waypoint.landmarks[0]}. E-challan cameras active. Ensure helmet, documents, and traffic rule compliance.`,
          severity: WarningSeverity.WARNING,
          location: waypoint
        });
      }
    }
    
    return warnings;
  }

  /**
   * Get weather related warnings
   */
  private async getWeatherWarnings(route: Route): Promise<DisplayWarning[]> {
    const warnings: DisplayWarning[] = [];
    
    if (this.isMonsoonSeason()) {
      for (const waypoint of route.waypoints) {
        if (this.isFloodProneArea(waypoint)) {
          warnings.push({
            type: WarningType.WEATHER,
            message: `Monsoon alert: Flood-prone area at ${waypoint.address}. Avoid during heavy rainfall. Check water levels before proceeding.`,
            severity: WarningSeverity.CRITICAL,
            location: waypoint
          });
        }
      }
    }
    
    return warnings;
  }

  /**
   * Get local context information
   */
  private async getLocalContextInfo(route: Route, context: DisplayContext): Promise<LocalContextInfo[]> {
    const contextInfo: LocalContextInfo[] = [];

    // Add blinker mode information if applicable
    const currentHour = context.currentTime.getHours();
    if (currentHour >= NAGPUR_CONSTANTS.BLINKER_MODE.START_HOUR && 
        currentHour < NAGPUR_CONSTANTS.BLINKER_MODE.END_HOUR) {
      contextInfo.push({
        type: ContextType.BLINKER_MODE,
        text: 'Blinker mode active (1:00-4:00 PM): Traffic signals flashing yellow, proceed with caution but faster movement possible.',
        relevance: 0.9
      });
    }

    // Add zone-specific information with inspector details
    for (const waypoint of route.waypoints) {
      const zoneInfo = this.NAGPUR_ZONES[waypoint.zone as keyof typeof this.NAGPUR_ZONES];
      if (zoneInfo) {
        contextInfo.push({
          type: ContextType.ZONE_INFO,
          text: `${zoneInfo.name} - Inspector: ${zoneInfo.inspector}. Key landmarks: ${zoneInfo.landmarks.join(', ')}`,
          relevance: 0.7
        });
      }
    }

    // Add market timing context
    const marketContext = this.getMarketTimingContext(route, context);
    contextInfo.push(...marketContext);

    // Add historical and cultural context
    const historicalContext = this.getHistoricalContext(route);
    contextInfo.push(...historicalContext);

    // Add WhatsApp notification context
    contextInfo.push({
      type: ContextType.LANDMARK,
      text: `Real-time traffic updates available via WhatsApp: ${NAGPUR_CONSTANTS.TRAFFIC_POLICE_WHATSAPP}. Follow for live traffic alerts and route diversions.`,
      relevance: 0.8
    });

    // Add right-turn restriction context if applicable
    const rightTurnContext = this.getRightTurnContext(context);
    if (rightTurnContext) {
      contextInfo.push(rightTurnContext);
    }

    return contextInfo;
  }

  /**
   * Get market timing context information
   */
  private getMarketTimingContext(route: Route, context: DisplayContext): LocalContextInfo[] {
    const contextInfo: LocalContextInfo[] = [];
    const currentHour = context.currentTime.getHours();
    
    for (const waypoint of route.waypoints) {
      // Cotton Market context
      if (waypoint.landmarks.some(l => l.includes('Cotton Market'))) {
        const isActiveHours = currentHour >= 5 && currentHour <= 9;
        contextInfo.push({
          type: ContextType.MARKET_TIMING,
          text: `Cotton Market: Peak trading hours 5:00-9:00 AM. ${isActiveHours ? 'Currently active - expect heavy truck traffic' : 'Currently quiet - good time to pass through'}`,
          relevance: isActiveHours ? 0.9 : 0.5
        });
      }
      
      // Vegetable Market context
      if (waypoint.landmarks.some(l => l.includes('Vegetable Market'))) {
        const isActiveHours = currentHour >= 4 && currentHour <= 8;
        contextInfo.push({
          type: ContextType.MARKET_TIMING,
          text: `Vegetable Market: Active 4:00-8:00 AM. ${isActiveHours ? 'Currently busy - narrow lanes congested' : 'Market closed - easier navigation'}`,
          relevance: isActiveHours ? 0.8 : 0.4
        });
      }
    }
    
    return contextInfo;
  }

  /**
   * Get historical and cultural context
   */
  private getHistoricalContext(route: Route): LocalContextInfo[] {
    const contextInfo: LocalContextInfo[] = [];
    
    for (const waypoint of route.waypoints) {
      // Zero Mile Monument context
      if (waypoint.landmarks.some(l => l.includes('Zero Mile'))) {
        contextInfo.push({
          type: ContextType.HISTORICAL_NOTE,
          text: 'Zero Mile Monument: Geographic center of India. All distances in the country are measured from this point. Central reference for Nagpur navigation.',
          relevance: 0.6
        });
      }
      
      // Peth structure context
      if (waypoint.zone === '2' && waypoint.landmarks.some(l => l.includes('Peth'))) {
        contextInfo.push({
          type: ContextType.HISTORICAL_NOTE,
          text: 'Peth areas: Historic market lanes from Maratha era. Narrow passages designed for bullock carts - modern vehicles proceed with caution.',
          relevance: 0.7
        });
      }
      
      // Sitabuldi Fort context
      if (waypoint.landmarks.some(l => l.includes('Sitabuldi'))) {
        contextInfo.push({
          type: ContextType.HISTORICAL_NOTE,
          text: 'Sitabuldi: Historic fort area and commercial hub. Central location with high traffic convergence from all zones.',
          relevance: 0.5
        });
      }
    }
    
    return contextInfo;
  }

  /**
   * Get right-turn restriction context
   */
  private getRightTurnContext(context: DisplayContext): LocalContextInfo | null {
    const currentTime = context.currentTime;
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentTimeStr = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`;
    
    const restrictionStart = NAGPUR_CONSTANTS.RIGHT_TURN_RESTRICTION.START;
    const restrictionEnd = NAGPUR_CONSTANTS.RIGHT_TURN_RESTRICTION.END;
    
    if (currentTimeStr >= restrictionStart && currentTimeStr <= restrictionEnd) {
      return {
        type: ContextType.LANDMARK,
        text: `Right-turn restrictions active (5:30-8:30 PM). Use designated U-turn spots for direction changes. Plan routes to minimize right turns.`,
        relevance: 0.9
      };
    }
    
    return null;
  }

  /**
   * Helper methods for safety checks
   */
  private isHighSpeedArea(location: Location): boolean {
    const highSpeedAreas = ['Orange City Road', 'Amravati Road', 'Ring Road'];
    return location.landmarks.some(landmark => 
      highSpeedAreas.some(area => landmark.includes(area))
    );
  }

  private isPedestrianSafetyArea(location: Location): boolean {
    const pedestrianAreas = ['Ring Road', 'Central Bazaar', 'Market'];
    return location.landmarks.some(landmark => 
      pedestrianAreas.some(area => landmark.includes(area))
    );
  }

  private isActiveSchoolZone(location: Location): boolean {
    const currentTime = new Date();
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    const currentTimeMinutes = currentHour * 60 + currentMinute;
    
    const morningStart = 6 * 60 + 45; // 6:45 AM
    const morningEnd = 8 * 60; // 8:00 AM
    const afternoonStart = 13 * 60 + 30; // 1:30 PM
    const afternoonEnd = 14 * 60 + 45; // 2:45 PM
    
    const isSchoolHours = (currentTimeMinutes >= morningStart && currentTimeMinutes <= morningEnd) ||
                         (currentTimeMinutes >= afternoonStart && currentTimeMinutes <= afternoonEnd);
    
    return isSchoolHours && location.landmarks.some(landmark => 
      landmark.toLowerCase().includes('school') || landmark.toLowerCase().includes('college')
    );
  }

  private isEnforcementZone(location: Location): boolean {
    return location.landmarks.some(landmark => 
      NAGPUR_CONSTANTS.PROBLEM_INTERSECTIONS.some(intersection => 
        landmark.includes(intersection.split(' ')[0]) // Match partial names
      )
    );
  }

  private hasModifiedVehicleRisk(location: Location): boolean {
    // Enhanced enforcement in certain zones and intersections
    const highEnforcementZones = ['1', '3', '5']; // Sitabuldi, Dhantoli, Gandhibagh
    return highEnforcementZones.includes(location.zone) || 
           this.isEnforcementZone(location);
  }

  private isFloodProneArea(location: Location): boolean {
    const floodProneAreas = ['Nag River', 'Pili River', 'Low-lying', 'Underpass'];
    return location.landmarks.some(landmark => 
      floodProneAreas.some(area => landmark.includes(area))
    ) || location.address.toLowerCase().includes('nala');
  }

  private isMonsoonSeason(): boolean {
    const currentMonth = new Date().getMonth(); // 0-11
    return currentMonth >= 5 && currentMonth <= 9; // June to October
  }

  private isLocationNear(location1: Location, location2: Location): boolean {
    const distance = this.calculateDistance(location1, location2);
    return distance < 0.5; // Within 500 meters
  }

  private calculateDistance(loc1: Location, loc2: Location): number {
    const R = 6371; // Earth's radius in km
    const dLat = (loc2.latitude - loc1.latitude) * Math.PI / 180;
    const dLon = (loc2.longitude - loc1.longitude) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(loc1.latitude * Math.PI / 180) * 
              Math.cos(loc2.latitude * Math.PI / 180) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Helper methods for formatting
   */
  private formatAlertMessage(alert: TrafficAlert): string {
    return `${alert.severity.toUpperCase()}: ${alert.message} (Est. duration: ${alert.estimatedDuration} min)`;
  }

  private getAlertColor(severity: AlertSeverity): string {
    switch (severity) {
      case AlertSeverity.INFO: return this.TRAFFIC_COLORS.FREE_FLOW;
      case AlertSeverity.WARNING: return this.TRAFFIC_COLORS.MODERATE;
      case AlertSeverity.CRITICAL: return this.TRAFFIC_COLORS.SEVERE;
      default: return this.TRAFFIC_COLORS.LIGHT;
    }
  }

  private getAlertIcon(severity: AlertSeverity): string {
    switch (severity) {
      case AlertSeverity.INFO: return 'info';
      case AlertSeverity.WARNING: return 'warning';
      case AlertSeverity.CRITICAL: return 'error';
      default: return 'info';
    }
  }

  private getAlertActions(alert: TrafficAlert): AlertAction[] {
    return [
      { id: 'dismiss', label: 'Dismiss', type: AlertActionType.DISMISS },
      { id: 'details', label: 'View Details', type: AlertActionType.VIEW_DETAILS },
      { id: 'alternate', label: 'Find Alternate Route', type: AlertActionType.FIND_ALTERNATE }
    ];
  }

  private calculateDistanceFromZeroMile(location: Location): number {
    const R = 6371; // Earth's radius in km
    const dLat = (location.latitude - NAGPUR_CONSTANTS.ZERO_MILE.latitude) * Math.PI / 180;
    const dLon = (location.longitude - NAGPUR_CONSTANTS.ZERO_MILE.longitude) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(NAGPUR_CONSTANTS.ZERO_MILE.latitude * Math.PI / 180) * 
              Math.cos(location.latitude * Math.PI / 180) * 
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private getConfidenceText(route: Route): string {
    // Assume confidence based on risk level
    const confidence = route.riskLevel === 'low' ? 0.9 : 
                      route.riskLevel === 'medium' ? 0.7 : 
                      route.riskLevel === 'high' ? 0.5 : 0.3;
    return `(${Math.round(confidence * 100)}% confidence)`;
  }

  private getRouteSegmentColor(waypoint: Location, context: DisplayContext): string {
    const currentHour = context.currentTime.getHours();
    
    // Check for active events first
    const hasActiveEvent = context.activeEvents.some(event => 
      this.isLocationNear(waypoint, event.location)
    );
    if (hasActiveEvent) {
      return this.TRAFFIC_COLORS.EVENT_DISRUPTION;
    }
    
    // Check for construction zones
    if (waypoint.landmarks.some(l => 
        NAGPUR_CONSTANTS.CONSTRUCTION_PROJECTS.some(project => l.includes(project.split(' ')[0])))) {
      return this.TRAFFIC_COLORS.CONSTRUCTION;
    }
    
    // Check for school zones during active hours
    if (this.isActiveSchoolZone(waypoint)) {
      return this.TRAFFIC_COLORS.SCHOOL_ZONE;
    }
    
    // Check for enforcement zones
    if (this.isEnforcementZone(waypoint)) {
      return this.TRAFFIC_COLORS.ENFORCEMENT;
    }
    
    // Check for peth structure areas (always congested)
    if (waypoint.zone === '2' && waypoint.landmarks.some(l => l.includes('Peth'))) {
      return this.TRAFFIC_COLORS.HEAVY;
    }
    
    // Check for market areas during active hours
    const isMarketArea = waypoint.landmarks.some(l => 
      NAGPUR_CONSTANTS.MAJOR_MARKETS.some(market => l.includes(market.split(' ')[0]))
    );
    if (isMarketArea) {
      // Cotton Market peak hours
      if (waypoint.landmarks.some(l => l.includes('Cotton')) && 
          currentHour >= 5 && currentHour <= 9) {
        return this.TRAFFIC_COLORS.SEVERE;
      }
      // Vegetable Market peak hours
      if (waypoint.landmarks.some(l => l.includes('Vegetable')) && 
          currentHour >= 4 && currentHour <= 8) {
        return this.TRAFFIC_COLORS.HEAVY;
      }
      // General market congestion
      if (currentHour >= 9 && currentHour <= 21) {
        return this.TRAFFIC_COLORS.MODERATE;
      }
    }
    
    // Check for problem intersections
    if (NAGPUR_CONSTANTS.PROBLEM_INTERSECTIONS.some(intersection => 
        waypoint.landmarks.some(landmark => landmark.includes(intersection.split(' ')[0])))) {
      // Peak hours at problem intersections
      if ((currentHour >= 8 && currentHour <= 10) || 
          (currentHour >= 18 && currentHour <= 20)) {
        return this.TRAFFIC_COLORS.SEVERE;
      }
      return this.TRAFFIC_COLORS.HEAVY;
    }
    
    // Blinker mode advantage
    if (currentHour >= NAGPUR_CONSTANTS.BLINKER_MODE.START_HOUR && 
        currentHour < NAGPUR_CONSTANTS.BLINKER_MODE.END_HOUR) {
      return this.TRAFFIC_COLORS.LIGHT;
    }
    
    // Peak hour general congestion
    if ((currentHour >= 8 && currentHour <= 10) || 
        (currentHour >= 18 && currentHour <= 20)) {
      return this.TRAFFIC_COLORS.MODERATE;
    }
    
    // Default free flow
    return this.TRAFFIC_COLORS.FREE_FLOW;
  }
}

/**
 * WhatsApp notification integration service
 */
export class WhatsAppNotificationService {
  private readonly TRAFFIC_POLICE_NUMBER = NAGPUR_CONSTANTS.TRAFFIC_POLICE_WHATSAPP;
  
  /**
   * Format WhatsApp notification message
   */
  formatNotificationMessage(alert: TrafficAlert, route: Route): string {
    const routeDescription = `${route.waypoints[0].address} to ${route.waypoints[route.waypoints.length - 1].address}`;
    return `🚦 Traffic Alert: ${alert.message}\n📍 Route: ${routeDescription}\n⏱️ Duration: ${alert.estimatedDuration} min\n📱 Via Nagpur Traffic Police (${this.TRAFFIC_POLICE_NUMBER})`;
  }
  
  /**
   * Generate WhatsApp share URL
   */
  generateShareUrl(message: string): string {
    const encodedMessage = encodeURIComponent(message);
    return `https://wa.me/${this.TRAFFIC_POLICE_NUMBER}?text=${encodedMessage}`;
  }
  
  /**
   * Check if WhatsApp integration is available
   */
  isWhatsAppAvailable(): boolean {
    // For now, assume WhatsApp is available in mobile environments
    // This would be enhanced with proper environment detection in production
    return true;
  }
}

/**
 * Real-time update integration service
 */
export class RealTimeUpdateService {
  private updateCallbacks: ((update: TrafficUpdate) => void)[] = [];
  
  /**
   * Subscribe to real-time traffic updates
   */
  subscribe(callback: (update: TrafficUpdate) => void): () => void {
    this.updateCallbacks.push(callback);
    return () => {
      const index = this.updateCallbacks.indexOf(callback);
      if (index > -1) {
        this.updateCallbacks.splice(index, 1);
      }
    };
  }
  
  /**
   * Process incoming WhatsApp traffic update
   */
  processWhatsAppUpdate(message: string, timestamp: Date): TrafficUpdate | null {
    // Parse WhatsApp message for traffic information
    const locationMatch = message.match(/(?:at|near)\s+([^.]+)/i);
    const severityMatch = message.match(/(heavy|moderate|light|severe)\s+traffic/i);
    const durationMatch = message.match(/(\d+)\s+(?:min|minutes)/i);
    
    if (locationMatch) {
      return {
        id: `whatsapp_${timestamp.getTime()}`,
        location: locationMatch[1].trim(),
        severity: severityMatch ? severityMatch[1].toLowerCase() : 'moderate',
        estimatedDuration: durationMatch ? parseInt(durationMatch[1]) : 15,
        source: 'whatsapp',
        timestamp,
        message: message.trim()
      };
    }
    
    return null;
  }
  
  /**
   * Broadcast update to all subscribers
   */
  private broadcastUpdate(update: TrafficUpdate): void {
    this.updateCallbacks.forEach(callback => {
      try {
        callback(update);
      } catch (error) {
        console.error('Error in update callback:', error);
      }
    });
  }
}

/**
 * Traffic update model
 */
export interface TrafficUpdate {
  /** Update identifier */
  id: string;
  /** Affected location */
  location: string;
  /** Traffic severity */
  severity: string;
  /** Estimated duration */
  estimatedDuration: number;
  /** Update source */
  source: 'whatsapp' | 'sensor' | 'manual';
  /** Update timestamp */
  timestamp: Date;
  /** Original message */
  message: string;
}