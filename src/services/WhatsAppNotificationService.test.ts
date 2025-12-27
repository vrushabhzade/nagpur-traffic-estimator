/**
 * Tests for WhatsApp Notification Service
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { 
  WhatsAppNotificationService, 
  NotificationType, 
  NotificationPriority,
  NotificationFilter 
} from './WhatsAppNotificationService';
import { UserPreferences } from '../models/UserPreferences';

describe('WhatsAppNotificationService', () => {
  let service: WhatsAppNotificationService;
  let mockUserPreferences: UserPreferences;

  beforeEach(() => {
    service = new WhatsAppNotificationService();
    mockUserPreferences = {
      avoidSchoolZones: true,
      preferMainRoads: false,
      acceptLongerSaferRoutes: true,
      notificationSettings: {
        enableTrafficAlerts: true,
        enableSafetyWarnings: true,
        enableEnforcementNotifications: true,
        whatsappIntegration: true
      }
    };
  });

  describe('processIncomingMessage', () => {
    it('should process message from official traffic police number', async () => {
      const message = await service.processIncomingMessage(
        'Heavy traffic jam at Ajni Square due to accident',
        '8976897698',
        new Date()
      );

      expect(message).toBeDefined();
      expect(message!.type).toBe(NotificationType.TRAFFIC_ALERT);
      expect(message!.priority).toBe(NotificationPriority.HIGH);
      expect(message!.affectedArea).toBe('Ajni');
      expect(message!.location).toBeDefined();
      expect(message!.location!.landmarks).toContain('ajni square');
    });

    it('should reject message from unauthorized number', async () => {
      const message = await service.processIncomingMessage(
        'Fake traffic alert',
        '9999999999',
        new Date()
      );

      expect(message).toBeNull();
    });

    it('should classify weather warning correctly', async () => {
      const message = await service.processIncomingMessage(
        'Heavy rain expected, waterlogging at Medical Square',
        '8976897698',
        new Date()
      );

      expect(message!.type).toBe(NotificationType.WEATHER_WARNING);
      expect(message!.priority).toBe(NotificationPriority.HIGH);
    });

    it('should classify enforcement alert correctly', async () => {
      const message = await service.processIncomingMessage(
        'Helmet checking at Variety Square from 9 AM to 12 PM',
        '8976897698',
        new Date()
      );

      expect(message!.type).toBe(NotificationType.ENFORCEMENT_ALERT);
      expect(message!.priority).toBe(NotificationPriority.HIGH);
    });

    it('should classify construction update correctly', async () => {
      const message = await service.processIncomingMessage(
        'Road repair work ongoing at Dharampeth Square',
        '8976897698',
        new Date()
      );

      expect(message!.type).toBe(NotificationType.CONSTRUCTION_UPDATE);
      expect(message!.priority).toBe(NotificationPriority.MEDIUM);
    });

    it('should handle emergency notifications with critical priority', async () => {
      const message = await service.processIncomingMessage(
        'URGENT: Emergency situation at Civil Lines, avoid area immediately',
        '8976897698',
        new Date()
      );

      expect(message!.type).toBe(NotificationType.EMERGENCY_NOTIFICATION);
      expect(message!.priority).toBe(NotificationPriority.CRITICAL);
    });
  });

  describe('processNotificationForUser', () => {
    it('should process notification for user with appropriate content', async () => {
      const message = await service.simulateMessage(
        'Traffic congestion at Seminary Hills due to construction work'
      );

      const processedNotification = await service.processNotificationForUser(
        message,
        'user123',
        mockUserPreferences
      );

      expect(processedNotification).toBeDefined();
      expect(processedNotification!.userContent).toContain('Traffic Update');
      expect(processedNotification!.userContent).toContain('Traffic congestion');
      expect(processedNotification!.relevanceScore).toBeGreaterThan(0);
      expect(processedNotification!.recommendedActions.length).toBeGreaterThan(0);
      expect(processedNotification!.estimatedDuration).toBeGreaterThan(0);
    });

    it('should filter out notifications based on user preferences', async () => {
      const filter: NotificationFilter = {
        includedTypes: [NotificationType.WEATHER_WARNING],
        excludedTypes: [NotificationType.TRAFFIC_ALERT],
        minimumPriority: NotificationPriority.HIGH,
        areasOfInterest: [],
        allowedTimeWindows: [{ start: '06:00', end: '22:00' }],
        maxNotificationsPerHour: 5
      };

      service.setUserFilter('user123', filter);

      const trafficMessage = await service.simulateMessage(
        'Light traffic at Lakadganj',
        NotificationType.TRAFFIC_ALERT,
        NotificationPriority.MEDIUM
      );

      const processedNotification = await service.processNotificationForUser(
        trafficMessage,
        'user123',
        mockUserPreferences
      );

      expect(processedNotification).toBeNull(); // Should be filtered out
    });

    it('should calculate relevance score based on user preferences', async () => {
      const enforcementMessage = await service.simulateMessage(
        'Speed limit enforcement at Ring Road',
        NotificationType.ENFORCEMENT_ALERT,
        NotificationPriority.HIGH
      );

      const processedNotification = await service.processNotificationForUser(
        enforcementMessage,
        'user123',
        mockUserPreferences
      );

      expect(processedNotification!.relevanceScore).toBeGreaterThan(0.5);
      // Should have higher relevance due to acceptLongerSaferRoutes preference
    });
  });

  describe('notification filtering', () => {
    it('should respect time window restrictions', async () => {
      const filter: NotificationFilter = {
        includedTypes: [],
        excludedTypes: [],
        minimumPriority: NotificationPriority.LOW,
        areasOfInterest: [],
        allowedTimeWindows: [{ start: '09:00', end: '17:00' }], // 9 AM to 5 PM only
        maxNotificationsPerHour: 10
      };

      service.setUserFilter('user123', filter);

      // Create message with timestamp outside allowed window
      const lateMessage = await service.processIncomingMessage(
        'Traffic update at Zero Mile',
        '8976897698',
        new Date('2024-01-01T20:00:00') // 8 PM
      );

      const processedNotification = await service.processNotificationForUser(
        lateMessage!,
        'user123',
        mockUserPreferences
      );

      expect(processedNotification).toBeNull(); // Should be filtered out due to time
    });

    it('should respect priority level filtering', async () => {
      const filter: NotificationFilter = {
        includedTypes: [],
        excludedTypes: [],
        minimumPriority: NotificationPriority.HIGH,
        areasOfInterest: [],
        allowedTimeWindows: [{ start: '00:00', end: '23:59' }],
        maxNotificationsPerHour: 10
      };

      service.setUserFilter('user123', filter);

      const lowPriorityMessage = await service.simulateMessage(
        'Minor traffic at Cotton Market',
        NotificationType.TRAFFIC_ALERT,
        NotificationPriority.MEDIUM
      );

      const processedNotification = await service.processNotificationForUser(
        lowPriorityMessage,
        'user123',
        mockUserPreferences
      );

      expect(processedNotification).toBeNull(); // Should be filtered out due to priority
    });
  });

  describe('message history and statistics', () => {
    it('should store and retrieve message history', async () => {
      const message1 = await service.simulateMessage('Traffic at Location 1');
      const message2 = await service.simulateMessage('Weather alert at Location 2');

      const history = service.getMessageHistory(
        new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
        new Date() // Today
      );

      expect(history.length).toBeGreaterThanOrEqual(2);
      expect(history.some(m => m.id === message1.id)).toBe(true);
      expect(history.some(m => m.id === message2.id)).toBe(true);
    });

    it('should provide notification statistics', async () => {
      await service.simulateMessage('Traffic alert 1', NotificationType.TRAFFIC_ALERT);
      await service.simulateMessage('Weather warning 1', NotificationType.WEATHER_WARNING);
      await service.simulateMessage('Enforcement alert 1', NotificationType.ENFORCEMENT_ALERT);

      const stats = service.getNotificationStats(7);

      expect(stats.totalMessages).toBeGreaterThanOrEqual(3);
      expect(stats.messagesByType[NotificationType.TRAFFIC_ALERT]).toBeGreaterThanOrEqual(1);
      expect(stats.messagesByType[NotificationType.WEATHER_WARNING]).toBeGreaterThanOrEqual(1);
      expect(stats.messagesByType[NotificationType.ENFORCEMENT_ALERT]).toBeGreaterThanOrEqual(1);
      expect(stats.averageMessagesPerDay).toBeGreaterThan(0);
    });
  });

  describe('rate limiting', () => {
    it('should enforce rate limiting per user', async () => {
      const filter: NotificationFilter = {
        includedTypes: [],
        excludedTypes: [],
        minimumPriority: NotificationPriority.LOW,
        areasOfInterest: [],
        allowedTimeWindows: [{ start: '00:00', end: '23:59' }],
        maxNotificationsPerHour: 2 // Very low limit for testing
      };

      service.setUserFilter('user123', filter);

      const message = await service.simulateMessage('Test message');

      // First two notifications should go through
      const notification1 = await service.processNotificationForUser(message, 'user123', mockUserPreferences);
      const notification2 = await service.processNotificationForUser(message, 'user123', mockUserPreferences);
      
      expect(notification1).toBeDefined();
      expect(notification2).toBeDefined();

      // Third notification should be rate limited
      const notification3 = await service.processNotificationForUser(message, 'user123', mockUserPreferences);
      expect(notification3).toBeNull();
    });
  });

  describe('location extraction', () => {
    it('should extract known Nagpur landmarks from messages', async () => {
      const testCases = [
        { content: 'Traffic jam at Ajni Square', expectedLandmark: 'ajni square' },
        { content: 'Construction work near Medical Square', expectedLandmark: 'medical square' },
        { content: 'Checking at Variety Square intersection', expectedLandmark: 'variety square' },
        { content: 'Waterlogging in Dharampeth area', expectedLandmark: 'dharampeth' }
      ];

      for (const testCase of testCases) {
        const message = await service.processIncomingMessage(
          testCase.content,
          '8976897698',
          new Date()
        );

        expect(message!.location).toBeDefined();
        expect(message!.location!.landmarks).toContain(testCase.expectedLandmark);
      }
    });
  });
});