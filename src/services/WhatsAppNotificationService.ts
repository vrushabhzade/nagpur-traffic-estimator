/**
 * WhatsApp Notification Service for integrating with Nagpur Traffic Police
 * Handles real-time traffic notifications and user preference management
 */

import { Location } from '../models';
import { UserPreferences } from '../models/UserPreferences';

/**
 * WhatsApp notification types
 */
export enum NotificationType {
  TRAFFIC_ALERT = 'traffic_alert',
  ROUTE_UPDATE = 'route_update',
  WEATHER_WARNING = 'weather_warning',
  CONSTRUCTION_UPDATE = 'construction_update',
  ENFORCEMENT_ALERT = 'enforcement_alert',
  EMERGENCY_NOTIFICATION = 'emergency_notification'
}

/**
 * Notification priority levels
 */
export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * WhatsApp message structure
 */
export interface WhatsAppMessage {
  /** Message ID */
  id: string;
  /** Sender phone number */
  from: string;
  /** Message content */
  content: string;
  /** Message timestamp */
  timestamp: Date;
  /** Message type */
  type: NotificationType;
  /** Geographic area affected */
  affectedArea?: string;
  /** Location coordinates if applicable */
  location?: Location;
  /** Priority level */
  priority: NotificationPriority;
}

/**
 * Notification filter settings
 */
export interface NotificationFilter {
  /** Notification types to include */
  includedTypes: NotificationType[];
  /** Notification types to exclude */
  excludedTypes: NotificationType[];
  /** Minimum priority level */
  minimumPriority: NotificationPriority;
  /** Geographic areas of interest */
  areasOfInterest: string[];
  /** Time windows when notifications are allowed */
  allowedTimeWindows: { start: string; end: string }[];
  /** Maximum notifications per hour */
  maxNotificationsPerHour: number;
}

/**
 * Processed notification ready for user delivery
 */
export interface ProcessedNotification {
  /** Original message */
  originalMessage: WhatsAppMessage;
  /** Processed content for user */
  userContent: string;
  /** Relevance score (0-1) */
  relevanceScore: number;
  /** Recommended actions */
  recommendedActions: string[];
  /** Affected routes */
  affectedRoutes: string[];
  /** Estimated impact duration */
  estimatedDuration: number;
}

/**
 * WhatsApp API configuration
 */
export interface WhatsAppConfig {
  /** Official traffic police number */
  officialNumber: string;
  /** API endpoint for WhatsApp Business */
  apiEndpoint: string;
  /** Authentication token */
  authToken: string;
  /** Webhook URL for receiving messages */
  webhookUrl: string;
  /** Rate limiting settings */
  rateLimits: {
    messagesPerMinute: number;
    messagesPerHour: number;
  };
}

/**
 * Service for handling WhatsApp notifications from Nagpur Traffic Police
 */
export class WhatsAppNotificationService {
  private config: WhatsAppConfig;
  private messageHistory: Map<string, WhatsAppMessage[]>;
  private userFilters: Map<string, NotificationFilter>;
  private rateLimitTracker: Map<string, { count: number; resetTime: Date }>;
  private keywordPatterns: Map<NotificationType, RegExp[]>;

  constructor(config?: Partial<WhatsAppConfig>) {
    this.config = {
      officialNumber: '8976897698', // Nagpur Traffic Police official number
      apiEndpoint: 'https://api.whatsapp.com/send',
      authToken: process.env.WHATSAPP_AUTH_TOKEN || 'demo_token',
      webhookUrl: process.env.WHATSAPP_WEBHOOK_URL || 'https://localhost:3000/webhook/whatsapp',
      rateLimits: {
        messagesPerMinute: 10,
        messagesPerHour: 100
      },
      ...config
    };

    this.messageHistory = new Map();
    this.userFilters = new Map();
    this.rateLimitTracker = new Map();
    this.keywordPatterns = new Map();
    
    this.initializeKeywordPatterns();
  }

  /**
   * Initialize keyword patterns for message classification
   */
  private initializeKeywordPatterns(): void {
    this.keywordPatterns.set(NotificationType.TRAFFIC_ALERT, [
      /traffic.*jam/i,
      /congestion/i,
      /heavy.*traffic/i,
      /slow.*moving/i,
      /blocked.*road/i,
      /accident/i,
      /breakdown/i
    ]);

    this.keywordPatterns.set(NotificationType.ROUTE_UPDATE, [
      /route.*change/i,
      /diversion/i,
      /alternate.*route/i,
      /road.*closure/i,
      /detour/i
    ]);

    this.keywordPatterns.set(NotificationType.WEATHER_WARNING, [
      /heavy.*rain/i,
      /flood/i,
      /waterlogging/i,
      /monsoon/i,
      /weather.*alert/i,
      /visibility.*poor/i
    ]);

    this.keywordPatterns.set(NotificationType.CONSTRUCTION_UPDATE, [
      /construction/i,
      /repair.*work/i,
      /maintenance/i,
      /flyover.*work/i,
      /road.*work/i,
      /under.*construction/i
    ]);

    this.keywordPatterns.set(NotificationType.ENFORCEMENT_ALERT, [
      /checking/i,
      /enforcement/i,
      /challan/i,
      /fine/i,
      /violation/i,
      /speed.*limit/i,
      /helmet.*check/i
    ]);

    this.keywordPatterns.set(NotificationType.EMERGENCY_NOTIFICATION, [
      /emergency/i,
      /urgent/i,
      /immediate/i,
      /critical/i,
      /alert/i,
      /warning/i
    ]);
  }

  /**
   * Process incoming WhatsApp message from traffic police
   */
  async processIncomingMessage(
    messageContent: string,
    senderNumber: string,
    timestamp: Date = new Date()
  ): Promise<WhatsAppMessage | null> {
    // Verify sender is official traffic police number
    if (senderNumber !== this.config.officialNumber) {
      console.warn(`Received message from unauthorized number: ${senderNumber}`);
      return null;
    }

    // Classify message type
    const messageType = this.classifyMessage(messageContent);
    const priority = this.determinePriority(messageContent, messageType);
    const location = this.extractLocation(messageContent);
    const affectedArea = this.extractAffectedArea(messageContent);

    const message: WhatsAppMessage = {
      id: this.generateMessageId(),
      from: senderNumber,
      content: messageContent,
      timestamp,
      type: messageType,
      affectedArea,
      location,
      priority
    };

    // Store message in history
    this.storeMessage(message);

    return message;
  }

  /**
   * Classify message type based on content
   */
  private classifyMessage(content: string): NotificationType {
    for (const [type, patterns] of this.keywordPatterns.entries()) {
      for (const pattern of patterns) {
        if (pattern.test(content)) {
          return type;
        }
      }
    }
    
    // Default to traffic alert if no specific pattern matches
    return NotificationType.TRAFFIC_ALERT;
  }

  /**
   * Determine message priority based on content and type
   */
  private determinePriority(content: string, type: NotificationType): NotificationPriority {
    const urgentKeywords = ['urgent', 'immediate', 'critical', 'emergency', 'severe'];
    const highKeywords = ['heavy', 'major', 'significant', 'blocked', 'closed'];
    
    const lowerContent = content.toLowerCase();
    
    if (urgentKeywords.some(keyword => lowerContent.includes(keyword))) {
      return NotificationPriority.CRITICAL;
    }
    
    if (type === NotificationType.EMERGENCY_NOTIFICATION) {
      return NotificationPriority.CRITICAL;
    }
    
    if (highKeywords.some(keyword => lowerContent.includes(keyword))) {
      return NotificationPriority.HIGH;
    }
    
    if (type === NotificationType.WEATHER_WARNING || type === NotificationType.ENFORCEMENT_ALERT) {
      return NotificationPriority.HIGH;
    }
    
    return NotificationPriority.MEDIUM;
  }

  /**
   * Extract location information from message content
   */
  private extractLocation(content: string): Location | undefined {
    // Common Nagpur landmarks and areas
    const landmarks = [
      'ajni square', 'medical square', 'variety square', 'dharampeth',
      'sitabuldi', 'civil lines', 'seminary hills', 'lakadganj',
      'cotton market', 'vegetable market', 'zero mile', 'kasturchand park'
    ];

    const lowerContent = content.toLowerCase();
    
    for (const landmark of landmarks) {
      if (lowerContent.includes(landmark)) {
        return this.getLocationForLandmark(landmark);
      }
    }

    return undefined;
  }

  /**
   * Get coordinates for known landmarks
   */
  private getLocationForLandmark(landmark: string): Location {
    const landmarkCoordinates: Record<string, { lat: number; lon: number; ward: string; zone: string }> = {
      'ajni square': { lat: 21.1458, lon: 79.0882, ward: '45', zone: '8' },
      'medical square': { lat: 21.1520, lon: 79.0850, ward: '52', zone: '5' },
      'variety square': { lat: 21.1400, lon: 79.0900, ward: '42', zone: '4' },
      'dharampeth': { lat: 21.1350, lon: 79.0750, ward: '38', zone: '3' },
      'sitabuldi': { lat: 21.1500, lon: 79.0800, ward: '40', zone: '4' },
      'civil lines': { lat: 21.1600, lon: 79.0900, ward: '55', zone: '6' },
      'seminary hills': { lat: 21.1700, lon: 79.0950, ward: '60', zone: '7' },
      'lakadganj': { lat: 21.1300, lon: 79.0700, ward: '30', zone: '2' },
      'cotton market': { lat: 21.1450, lon: 79.0800, ward: '44', zone: '4' },
      'vegetable market': { lat: 21.1400, lon: 79.0750, ward: '41', zone: '3' },
      'zero mile': { lat: 21.1458, lon: 79.0882, ward: '45', zone: '8' },
      'kasturchand park': { lat: 21.1300, lon: 79.0800, ward: '35', zone: '2' }
    };

    const coords = landmarkCoordinates[landmark];
    if (coords) {
      return {
        latitude: coords.lat,
        longitude: coords.lon,
        address: landmark,
        ward: coords.ward,
        zone: coords.zone,
        landmarks: [landmark]
      };
    }

    // Default to Zero Mile if landmark not found
    return {
      latitude: 21.1458,
      longitude: 79.0882,
      address: 'Zero Mile Monument, Nagpur',
      ward: '45',
      zone: '8',
      landmarks: ['Zero Mile Monument']
    };
  }

  /**
   * Extract affected area from message content
   */
  private extractAffectedArea(content: string): string | undefined {
    const areaPatterns = [
      /in\s+([a-zA-Z\s]+)\s+area/i,
      /at\s+([a-zA-Z\s]+)\s+square/i,
      /near\s+([a-zA-Z\s]+)/i,
      /([a-zA-Z\s]+)\s+to\s+([a-zA-Z\s]+)/i
    ];

    for (const pattern of areaPatterns) {
      const match = content.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return undefined;
  }

  /**
   * Generate unique message ID
   */
  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Store message in history
   */
  private storeMessage(message: WhatsAppMessage): void {
    const dateKey = message.timestamp.toISOString().split('T')[0];
    
    if (!this.messageHistory.has(dateKey)) {
      this.messageHistory.set(dateKey, []);
    }
    
    this.messageHistory.get(dateKey)!.push(message);
    
    // Keep only last 30 days of history
    this.cleanupOldMessages();
  }

  /**
   * Clean up old messages (keep only last 30 days)
   */
  private cleanupOldMessages(): void {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    for (const [dateKey, messages] of this.messageHistory.entries()) {
      const messageDate = new Date(dateKey);
      if (messageDate < thirtyDaysAgo) {
        this.messageHistory.delete(dateKey);
      }
    }
  }

  /**
   * Process notification for user based on their preferences
   */
  async processNotificationForUser(
    message: WhatsAppMessage,
    userId: string,
    userPreferences: UserPreferences
  ): Promise<ProcessedNotification | null> {
    // Get user's notification filter
    const filter = this.getUserFilter(userId);
    
    // Check if message should be filtered out
    if (!this.shouldNotifyUser(message, filter)) {
      return null;
    }

    // Check rate limiting
    if (!this.checkRateLimit(userId)) {
      return null;
    }

    // Calculate relevance score
    const relevanceScore = this.calculateRelevanceScore(message, userPreferences);
    
    // Generate user-friendly content
    const userContent = this.generateUserContent(message);
    
    // Generate recommended actions
    const recommendedActions = this.generateRecommendedActions(message, userPreferences);
    
    // Identify affected routes
    const affectedRoutes = this.identifyAffectedRoutes(message, userPreferences);
    
    // Estimate impact duration
    const estimatedDuration = this.estimateImpactDuration(message);

    const processedNotification: ProcessedNotification = {
      originalMessage: message,
      userContent,
      relevanceScore,
      recommendedActions,
      affectedRoutes,
      estimatedDuration
    };

    // Update rate limiting
    this.updateRateLimit(userId);

    return processedNotification;
  }

  /**
   * Check if user should be notified based on their filter settings
   */
  private shouldNotifyUser(message: WhatsAppMessage, filter: NotificationFilter): boolean {
    // Check if message type is excluded
    if (filter.excludedTypes.includes(message.type)) {
      return false;
    }

    // Check if message type is included (if include list is specified)
    if (filter.includedTypes.length > 0 && !filter.includedTypes.includes(message.type)) {
      return false;
    }

    // Check priority level
    const priorityLevels = {
      [NotificationPriority.LOW]: 0,
      [NotificationPriority.MEDIUM]: 1,
      [NotificationPriority.HIGH]: 2,
      [NotificationPriority.CRITICAL]: 3
    };

    if (priorityLevels[message.priority] < priorityLevels[filter.minimumPriority]) {
      return false;
    }

    // Check areas of interest
    if (filter.areasOfInterest.length > 0 && message.affectedArea) {
      const isAreaOfInterest = filter.areasOfInterest.some(area => 
        message.affectedArea!.toLowerCase().includes(area.toLowerCase())
      );
      if (!isAreaOfInterest) {
        return false;
      }
    }

    // Check time windows
    if (filter.allowedTimeWindows.length > 0) {
      const currentTime = message.timestamp.toTimeString().substr(0, 5);
      const isInAllowedWindow = filter.allowedTimeWindows.some(window => 
        currentTime >= window.start && currentTime <= window.end
      );
      if (!isInAllowedWindow) {
        return false;
      }
    }

    return true;
  }

  /**
   * Check rate limiting for user
   */
  private checkRateLimit(userId: string): boolean {
    const now = new Date();
    const tracker = this.rateLimitTracker.get(userId);
    
    if (!tracker) {
      return true; // No previous tracking, allow
    }

    // Reset counter if hour has passed
    if (now >= tracker.resetTime) {
      this.rateLimitTracker.delete(userId);
      return true;
    }

    // Check if under limit
    const filter = this.getUserFilter(userId);
    return tracker.count < filter.maxNotificationsPerHour;
  }

  /**
   * Update rate limiting counter for user
   */
  private updateRateLimit(userId: string): void {
    const now = new Date();
    const resetTime = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
    
    const tracker = this.rateLimitTracker.get(userId);
    if (tracker && now < tracker.resetTime) {
      tracker.count++;
    } else {
      this.rateLimitTracker.set(userId, { count: 1, resetTime });
    }
  }

  /**
   * Get user's notification filter (with defaults)
   */
  private getUserFilter(userId: string): NotificationFilter {
    return this.userFilters.get(userId) || {
      includedTypes: [],
      excludedTypes: [],
      minimumPriority: NotificationPriority.MEDIUM,
      areasOfInterest: [],
      allowedTimeWindows: [{ start: '06:00', end: '22:00' }], // 6 AM to 10 PM
      maxNotificationsPerHour: 5
    };
  }

  /**
   * Calculate relevance score for user
   */
  private calculateRelevanceScore(message: WhatsAppMessage, userPreferences: UserPreferences): number {
    let score = 0.5; // Base score

    // Increase score based on priority
    switch (message.priority) {
      case NotificationPriority.CRITICAL:
        score += 0.4;
        break;
      case NotificationPriority.HIGH:
        score += 0.3;
        break;
      case NotificationPriority.MEDIUM:
        score += 0.1;
        break;
    }

    // Increase score based on message type preferences
    if (message.type === NotificationType.TRAFFIC_ALERT && userPreferences.avoidSchoolZones) {
      score += 0.1;
    }

    // Increase score for enforcement alerts if user prefers safer routes
    if (message.type === NotificationType.ENFORCEMENT_ALERT && userPreferences.acceptLongerSaferRoutes) {
      score += 0.1;
    }

    return Math.min(score, 1.0);
  }

  /**
   * Generate user-friendly content from raw message
   */
  private generateUserContent(message: WhatsAppMessage): string {
    const timeStr = message.timestamp.toLocaleTimeString('en-IN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    let content = `🚦 Traffic Update (${timeStr})\n\n`;
    
    // Add priority indicator
    switch (message.priority) {
      case NotificationPriority.CRITICAL:
        content += '🚨 URGENT: ';
        break;
      case NotificationPriority.HIGH:
        content += '⚠️ HIGH PRIORITY: ';
        break;
      case NotificationPriority.MEDIUM:
        content += 'ℹ️ ';
        break;
    }

    content += message.content;

    if (message.affectedArea) {
      content += `\n\n📍 Area: ${message.affectedArea}`;
    }

    return content;
  }

  /**
   * Generate recommended actions based on message and user preferences
   */
  private generateRecommendedActions(message: WhatsAppMessage, userPreferences: UserPreferences): string[] {
    const actions: string[] = [];

    switch (message.type) {
      case NotificationType.TRAFFIC_ALERT:
        actions.push('Consider alternate routes');
        actions.push('Allow extra travel time');
        if (userPreferences.preferMainRoads) {
          actions.push('Use main roads if possible');
        }
        break;

      case NotificationType.WEATHER_WARNING:
        actions.push('Drive carefully in wet conditions');
        actions.push('Avoid flood-prone areas');
        actions.push('Use headlights');
        break;

      case NotificationType.CONSTRUCTION_UPDATE:
        actions.push('Plan alternate route');
        actions.push('Check for temporary diversions');
        break;

      case NotificationType.ENFORCEMENT_ALERT:
        actions.push('Ensure all documents are ready');
        actions.push('Follow traffic rules strictly');
        actions.push('Wear helmet/seatbelt');
        break;

      case NotificationType.EMERGENCY_NOTIFICATION:
        actions.push('Avoid the area immediately');
        actions.push('Follow traffic police instructions');
        break;
    }

    return actions;
  }

  /**
   * Identify routes that might be affected by the notification
   */
  private identifyAffectedRoutes(message: WhatsAppMessage, userPreferences: UserPreferences): string[] {
    const routes: string[] = [];

    if (message.affectedArea) {
      routes.push(`Routes through ${message.affectedArea}`);
      
      // Add specific route suggestions based on user preferences
      if (userPreferences.preferMainRoads) {
        routes.push('Consider main road alternatives');
      }
      
      if (userPreferences.acceptLongerSaferRoutes) {
        routes.push('Safer alternate routes available');
      }
    }

    return routes;
  }

  /**
   * Estimate impact duration based on message type and content
   */
  private estimateImpactDuration(message: WhatsAppMessage): number {
    const content = message.content.toLowerCase();

    // Look for explicit duration mentions
    const durationPatterns = [
      /(\d+)\s*hours?/i,
      /(\d+)\s*minutes?/i,
      /until\s+(\d{1,2}):(\d{2})/i
    ];

    for (const pattern of durationPatterns) {
      const match = content.match(pattern);
      if (match) {
        if (pattern.source.includes('hours')) {
          return parseInt(match[1]) * 60; // Convert to minutes
        } else if (pattern.source.includes('minutes')) {
          return parseInt(match[1]);
        } else if (pattern.source.includes('until')) {
          const targetHour = parseInt(match[1]);
          const targetMinute = parseInt(match[2]);
          const now = message.timestamp;
          const target = new Date(now);
          target.setHours(targetHour, targetMinute, 0, 0);
          
          if (target <= now) {
            target.setDate(target.getDate() + 1); // Next day
          }
          
          return Math.max(0, (target.getTime() - now.getTime()) / (1000 * 60));
        }
      }
    }

    // Default estimates based on message type
    switch (message.type) {
      case NotificationType.TRAFFIC_ALERT:
        return 30; // 30 minutes
      case NotificationType.WEATHER_WARNING:
        return 120; // 2 hours
      case NotificationType.CONSTRUCTION_UPDATE:
        return 480; // 8 hours (full day)
      case NotificationType.ENFORCEMENT_ALERT:
        return 60; // 1 hour
      case NotificationType.EMERGENCY_NOTIFICATION:
        return 15; // 15 minutes
      default:
        return 60; // 1 hour default
    }
  }

  /**
   * Set notification filter for user
   */
  setUserFilter(userId: string, filter: NotificationFilter): void {
    this.userFilters.set(userId, filter);
  }

  /**
   * Get message history for a specific date range
   */
  getMessageHistory(startDate: Date, endDate: Date): WhatsAppMessage[] {
    const messages: WhatsAppMessage[] = [];
    
    for (const [dateKey, dayMessages] of this.messageHistory.entries()) {
      const messageDate = new Date(dateKey);
      if (messageDate >= startDate && messageDate <= endDate) {
        messages.push(...dayMessages);
      }
    }
    
    return messages.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Get statistics about notifications
   */
  getNotificationStats(days: number = 7): {
    totalMessages: number;
    messagesByType: Record<NotificationType, number>;
    messagesByPriority: Record<NotificationPriority, number>;
    averageMessagesPerDay: number;
  } {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const messages = this.getMessageHistory(startDate, new Date());
    
    const messagesByType: Record<NotificationType, number> = {
      [NotificationType.TRAFFIC_ALERT]: 0,
      [NotificationType.ROUTE_UPDATE]: 0,
      [NotificationType.WEATHER_WARNING]: 0,
      [NotificationType.CONSTRUCTION_UPDATE]: 0,
      [NotificationType.ENFORCEMENT_ALERT]: 0,
      [NotificationType.EMERGENCY_NOTIFICATION]: 0
    };
    
    const messagesByPriority: Record<NotificationPriority, number> = {
      [NotificationPriority.LOW]: 0,
      [NotificationPriority.MEDIUM]: 0,
      [NotificationPriority.HIGH]: 0,
      [NotificationPriority.CRITICAL]: 0
    };
    
    for (const message of messages) {
      messagesByType[message.type]++;
      messagesByPriority[message.priority]++;
    }
    
    return {
      totalMessages: messages.length,
      messagesByType,
      messagesByPriority,
      averageMessagesPerDay: messages.length / days
    };
  }

  /**
   * Simulate receiving a message (for testing purposes)
   */
  async simulateMessage(
    content: string,
    type?: NotificationType,
    priority?: NotificationPriority
  ): Promise<WhatsAppMessage> {
    const message: WhatsAppMessage = {
      id: this.generateMessageId(),
      from: this.config.officialNumber,
      content,
      timestamp: new Date(),
      type: type || this.classifyMessage(content),
      affectedArea: this.extractAffectedArea(content),
      location: this.extractLocation(content),
      priority: priority || this.determinePriority(content, type || this.classifyMessage(content))
    };

    this.storeMessage(message);
    return message;
  }
}