import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { DataExportService, ExportFormat } from './DataExportService';
import { TrafficAnalyticsEngine, WardAnalytics, NMTCountData } from './TrafficAnalyticsEngine';
import { Event, EventType } from '../models/Event';
import { TrafficPattern, CongestionLevel } from '../models/TrafficPattern';
import { Location } from '../models/Location';

describe('DataExportService', () => {
  let dataExportService: DataExportService;
  let analyticsEngine: TrafficAnalyticsEngine;

  beforeEach(() => {
    analyticsEngine = new TrafficAnalyticsEngine();
    dataExportService = new DataExportService(analyticsEngine);
  });

  /**
   * **Feature: nagpur-traffic-estimator, Property 14: Comprehensive data export system**
   * **Validates: Requirements 6.1, 6.2, 6.3, 6.4**
   * 
   * For any data export request, traffic patterns should be segmented by 145 ward divisions,
   * include NMT count data, maintain construction impact records, and link traffic disruptions
   * to cultural events
   */
  describe('Property 14: Comprehensive data export system', () => {
    it('should export data segmented by 145 ward divisions with NMT data and event correlations', () => {
      fc.assert(fc.property(
        // Generate ward data
        fc.array(fc.record({
          wardId: fc.integer({ min: 1, max: 145 }).map(n => n.toString()),
          zoneId: fc.integer({ min: 1, max: 11 }).map(n => n.toString()),
          trafficPatterns: fc.array(fc.record({
            zoneId: fc.string(),
            timeSlot: fc.record({
              hour: fc.integer({ min: 0, max: 23 }),
              dayOfWeek: fc.integer({ min: 0, max: 6 })
            }),
            averageSpeed: fc.float({ min: Math.fround(5), max: Math.fround(80) }),
            congestionLevel: fc.constantFrom(...Object.values(CongestionLevel)),
            reliability: fc.float({ min: Math.fround(0), max: Math.fround(1) }),
            seasonalVariation: fc.float({ min: Math.fround(0.5), max: Math.fround(2.0) })
          }), { minLength: 0, maxLength: 10 }),
          nmtData: fc.option(fc.record({
            cyclists: fc.integer({ min: 0, max: 1000 }),
            pedestrians: fc.integer({ min: 0, max: 5000 }),
            lastUpdated: fc.date()
          })),
          constructionImpacts: fc.integer({ min: 0, max: 5 })
        }), { minLength: 1, maxLength: 50 }),
        
        // Generate events for correlation
        fc.array(fc.record({
          id: fc.string(),
          type: fc.constantFrom(...Object.values(EventType)),
          location: fc.record({
            latitude: fc.float({ min: Math.fround(21.0), max: Math.fround(21.3) }),
            longitude: fc.float({ min: Math.fround(78.8), max: Math.fround(79.2) }),
            address: fc.string(),
            ward: fc.integer({ min: 1, max: 145 }).map(n => n.toString()),
            zone: fc.integer({ min: 1, max: 11 }).map(n => n.toString()),
            landmarks: fc.array(fc.string(), { maxLength: 3 })
          }),
          startTime: fc.date(),
          endTime: fc.date(),
          impactRadius: fc.float({ min: Math.fround(0.5), max: Math.fround(10) }),
          trafficImpact: fc.record({
            severity: fc.float({ min: Math.fround(0), max: Math.fround(1) }),
            expectedDelay: fc.integer({ min: 0, max: 120 }),
            affectedRoutes: fc.array(fc.string(), { maxLength: 5 }),
            alternatives: fc.array(fc.string(), { maxLength: 3 })
          })
        }), { minLength: 0, maxLength: 20 }),
        
        // Export format
        fc.constantFrom(...Object.values(ExportFormat)),
        
        (wardData, events, format) => {
          // Setup analytics engine with test data
          wardData.forEach(ward => {
            ward.trafficPatterns.forEach(pattern => {
              analyticsEngine.addTrafficPattern(ward.wardId, pattern);
            });
            
            if (ward.nmtData) {
              analyticsEngine.integrateNMTData(ward.wardId, ward.nmtData);
            }
          });

          // Test ward segmented export
          const exportResult = dataExportService.exportWardSegmentedData(format);
          
          // Property: Export should be successful
          expect(exportResult.success).toBe(true);
          
          // Property: Export should have valid filename with format
          expect(exportResult.filename).toContain(format.toLowerCase());
          expect(exportResult.filename).toMatch(/nagpur_ward_data_\d{4}-\d{2}-\d{2}/);
          
          // Property: Export data should be non-empty string
          expect(exportResult.data).toBeTruthy();
          expect(typeof exportResult.data).toBe('string');
          expect(exportResult.size).toBeGreaterThan(0);
          
          // Property: For JSON format, data should be valid JSON
          if (format === ExportFormat.JSON) {
            expect(() => JSON.parse(exportResult.data)).not.toThrow();
            const parsedData = JSON.parse(exportResult.data);
            
            // Property: Should have metadata with 145 total wards
            expect(parsedData.metadata).toBeDefined();
            expect(parsedData.metadata.totalWards).toBe(145);
            expect(parsedData.metadata.format).toBe(format);
            
            // Property: Should have wards array
            expect(Array.isArray(parsedData.wards)).toBe(true);
            
            // Property: Each ward should have required structure
            parsedData.wards.forEach((ward: any) => {
              expect(ward.wardId).toBeDefined();
              expect(ward.zoneId).toBeDefined();
              expect(ward.trafficMetrics).toBeDefined();
              expect(ward.trafficMetrics.totalPatterns).toBeGreaterThanOrEqual(0);
              expect(ward.trafficMetrics.averageCongestion).toBeGreaterThanOrEqual(0);
              expect(Array.isArray(ward.trafficMetrics.peakHours)).toBe(true);
              expect(ward.constructionImpacts).toBeGreaterThanOrEqual(0);
            });
          }
          
          // Test event correlation report
          const timeRange = {
            startDate: new Date('2024-01-01'),
            endDate: new Date('2024-12-31')
          };
          
          const correlationReport = dataExportService.generateEventCorrelationReport(events, timeRange);
          
          // Property: Correlation report should have valid structure
          expect(correlationReport.reportId).toBeDefined();
          expect(correlationReport.timeRange).toEqual(timeRange);
          expect(correlationReport.summary).toBeDefined();
          expect(correlationReport.summary.totalEvents).toBe(events.length);
          
          // Property: Cultural events should be properly categorized
          const expectedCulturalEvents = events.filter(e => 
            e.type === EventType.FESTIVAL || e.type === EventType.SHOBHAYATRA
          );
          expect(correlationReport.summary.culturalEvents).toBe(expectedCulturalEvents.length);
          
          // Property: Traffic disruptions should be properly categorized
          const expectedDisruptions = events.filter(e =>
            e.type === EventType.CONSTRUCTION || e.type === EventType.ENFORCEMENT
          );
          expect(correlationReport.summary.trafficDisruptions).toBe(expectedDisruptions.length);
          
          // Property: Correlations should not exceed possible pairs
          const maxPossibleCorrelations = expectedCulturalEvents.length * expectedDisruptions.length;
          expect(correlationReport.summary.correlatedPairs).toBeLessThanOrEqual(maxPossibleCorrelations);
          
          // Test comprehensive dataset export
          const comprehensiveExport = dataExportService.exportComprehensiveDataset();
          
          // Property: Comprehensive export should have all required sections
          expect(comprehensiveExport.metadata).toBeDefined();
          expect(comprehensiveExport.metadata.coverage.totalWards).toBe(145);
          expect(comprehensiveExport.metadata.coverage.zones).toBe(11);
          expect(Array.isArray(comprehensiveExport.wardData)).toBe(true);
          expect(Array.isArray(comprehensiveExport.zoneAggregation)).toBe(true);
          expect(comprehensiveExport.citywideSummary).toBeDefined();
          expect(comprehensiveExport.dataQuality).toBeDefined();
          
          // Property: Zone aggregation should have at most 11 zones
          expect(comprehensiveExport.zoneAggregation.length).toBeLessThanOrEqual(11);
          
          // Property: Data quality should be between 0 and 1
          expect(comprehensiveExport.dataQuality.completeness).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.dataQuality.completeness).toBeLessThanOrEqual(1);
          expect(comprehensiveExport.dataQuality.nmtCoverage).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.dataQuality.nmtCoverage).toBeLessThanOrEqual(1);
          expect(comprehensiveExport.dataQuality.averageQuality).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.dataQuality.averageQuality).toBeLessThanOrEqual(1);
          
          // Property: Citywide summary should have non-negative values
          expect(comprehensiveExport.citywideSummary.totalWards).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.citywideSummary.totalTrafficPatterns).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.citywideSummary.cityAverageCongestion).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.citywideSummary.totalNMTCount).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.citywideSummary.overallDataQuality).toBeGreaterThanOrEqual(0);
          expect(comprehensiveExport.citywideSummary.overallDataQuality).toBeLessThanOrEqual(1);
        }
      ), { numRuns: 100 });
    });

    it('should handle CSV export format correctly', () => {
      fc.assert(fc.property(
        fc.array(fc.record({
          wardId: fc.integer({ min: 1, max: 145 }).map(n => n.toString()),
          zoneId: fc.integer({ min: 1, max: 11 }).map(n => n.toString()),
          trafficPatterns: fc.array(fc.record({
            zoneId: fc.string(),
            timeSlot: fc.record({
              hour: fc.integer({ min: 0, max: 23 }),
              dayOfWeek: fc.integer({ min: 0, max: 6 })
            }),
            averageSpeed: fc.float({ min: Math.fround(5), max: Math.fround(80) }),
            congestionLevel: fc.constantFrom(...Object.values(CongestionLevel)),
            reliability: fc.float({ min: Math.fround(0), max: Math.fround(1) }),
            seasonalVariation: fc.float({ min: Math.fround(0.5), max: Math.fround(2.0) })
          }), { minLength: 0, maxLength: 5 })
        }), { minLength: 1, maxLength: 10 }),
        
        (wardData) => {
          // Setup analytics engine with test data
          wardData.forEach(ward => {
            ward.trafficPatterns.forEach(pattern => {
              analyticsEngine.addTrafficPattern(ward.wardId, pattern);
            });
          });

          const exportResult = dataExportService.exportWardSegmentedData(ExportFormat.CSV);
          
          // Property: CSV export should be successful
          expect(exportResult.success).toBe(true);
          expect(exportResult.filename).toContain('.csv');
          
          // Property: CSV should have header row
          const lines = exportResult.data.split('\n');
          expect(lines.length).toBeGreaterThan(0);
          
          const headers = lines[0].split(',');
          expect(headers).toContain('wardId');
          expect(headers).toContain('zoneId');
          expect(headers).toContain('totalPatterns');
          expect(headers).toContain('averageCongestion');
          
          // Property: Each data row should have same number of columns as headers
          for (let i = 1; i < lines.length && lines[i].trim(); i++) {
            const columns = lines[i].split(',');
            expect(columns.length).toBe(headers.length);
          }
        }
      ), { numRuns: 50 });
    });
  });

  /**
   * **Feature: nagpur-traffic-estimator, Property 15: API data feed provision**
   * **Validates: Requirements 6.5**
   * 
   * For any API access request, structured data feeds should be provided for integration
   * with external systems
   */
  describe('Property 15: API data feed provision', () => {
    it('should provide structured data feeds for all API endpoints', () => {
      fc.assert(fc.property(
        // Generate API endpoint and parameters
        fc.constantFrom(
          'ward_analytics',
          'traffic_patterns', 
          'nmt_data',
          'event_correlation',
          'construction_impacts'
        ),
        fc.record({
          wardIds: fc.option(fc.array(fc.integer({ min: 1, max: 145 }).map(n => n.toString()), { minLength: 1, maxLength: 10 })),
          zoneIds: fc.option(fc.array(fc.integer({ min: 1, max: 11 }).map(n => n.toString()), { minLength: 1, maxLength: 5 })),
          startDate: fc.option(fc.date()),
          endDate: fc.option(fc.date()),
          limit: fc.option(fc.integer({ min: 1, max: 1000 })),
          offset: fc.option(fc.integer({ min: 0, max: 10000 }))
        }),
        
        (endpoint, parameters) => {
          // Setup some test data in analytics engine
          const testWardData = [
            {
              wardId: '1',
              zoneId: '1',
              trafficPatterns: [{
                zoneId: '1',
                timeSlot: { hour: 8, dayOfWeek: 1 },
                averageSpeed: 25.5,
                congestionLevel: CongestionLevel.MODERATE,
                reliability: 0.8,
                seasonalVariation: 1.2
              }]
            },
            {
              wardId: '2', 
              zoneId: '1',
              trafficPatterns: [{
                zoneId: '1',
                timeSlot: { hour: 17, dayOfWeek: 5 },
                averageSpeed: 15.0,
                congestionLevel: CongestionLevel.HIGH,
                reliability: 0.9,
                seasonalVariation: 1.5
              }]
            }
          ];

          testWardData.forEach(ward => {
            ward.trafficPatterns.forEach(pattern => {
              analyticsEngine.addTrafficPattern(ward.wardId, pattern);
            });
          });

          // Test API endpoint access
          const apiResponse = dataExportService.getAPIEndpointData(endpoint as any, parameters);
          
          // Property: API response should have consistent structure
          expect(apiResponse).toBeDefined();
          expect(typeof apiResponse).toBe('object');
          
          // Property: API response should have required fields
          expect(apiResponse).toHaveProperty('success');
          expect(apiResponse).toHaveProperty('data');
          expect(apiResponse).toHaveProperty('timestamp');
          expect(typeof apiResponse.success).toBe('boolean');
          expect(apiResponse.timestamp).toBeInstanceOf(Date);
          
          // Property: Successful responses should have valid data structure
          if (apiResponse.success) {
            expect(apiResponse.data).toBeDefined();
            
            // Property: Data should be structured (object or array)
            expect(['object', 'array'].includes(typeof apiResponse.data) || Array.isArray(apiResponse.data)).toBe(true);
            
            // Property: Should not have error field on success
            expect(apiResponse.error).toBeUndefined();
            
            // Property: For ward analytics endpoint, should return array of ward data
            if (endpoint === 'ward_analytics') {
              expect(Array.isArray(apiResponse.data)).toBe(true);
              
              // Property: Each ward analytics item should have required structure
              apiResponse.data.forEach((ward: any) => {
                expect(ward).toHaveProperty('wardId');
                expect(ward).toHaveProperty('zoneId');
                expect(ward).toHaveProperty('trafficSummary');
                expect(typeof ward.wardId).toBe('string');
                expect(typeof ward.zoneId).toBe('string');
                expect(typeof ward.trafficSummary).toBe('object');
              });
              
              // Property: Should have pagination info for ward analytics
              expect(apiResponse).toHaveProperty('pagination');
              expect(apiResponse.pagination).toHaveProperty('total');
              expect(apiResponse.pagination).toHaveProperty('page');
              expect(apiResponse.pagination).toHaveProperty('limit');
              expect(typeof apiResponse.pagination.total).toBe('number');
              expect(apiResponse.pagination.total).toBeGreaterThanOrEqual(0);
            }
          } else {
            // Property: Failed responses should have error message
            expect(apiResponse.error).toBeDefined();
            expect(typeof apiResponse.error).toBe('string');
            expect(apiResponse.error.length).toBeGreaterThan(0);
          }
          
          // Property: Timestamp should be recent (within last minute)
          const now = new Date();
          const timeDiff = Math.abs(now.getTime() - apiResponse.timestamp.getTime());
          expect(timeDiff).toBeLessThan(60000); // Less than 1 minute
          
          // Property: Response should be JSON serializable
          expect(() => JSON.stringify(apiResponse)).not.toThrow();
          const serialized = JSON.stringify(apiResponse);
          expect(serialized.length).toBeGreaterThan(0);
          
          // Property: Deserialized response should match original
          const deserialized = JSON.parse(serialized);
          expect(deserialized.success).toBe(apiResponse.success);
          expect(deserialized.data).toEqual(apiResponse.data);
          
          // Property: Parameters should be respected when provided
          if (parameters.limit && apiResponse.success && Array.isArray(apiResponse.data)) {
            expect(apiResponse.data.length).toBeLessThanOrEqual(parameters.limit);
          }
        }
      ), { numRuns: 100 });
    });

    it('should handle invalid API endpoints gracefully', () => {
      fc.assert(fc.property(
        fc.string().filter(s => !['ward_analytics', 'traffic_patterns', 'nmt_data', 'event_correlation', 'construction_impacts'].includes(s)),
        fc.record({
          someParam: fc.option(fc.string())
        }),
        
        (invalidEndpoint, parameters) => {
          const apiResponse = dataExportService.getAPIEndpointData(invalidEndpoint as any, parameters);
          
          // Property: Invalid endpoints should return failure response
          expect(apiResponse.success).toBe(false);
          expect(apiResponse.error).toBeDefined();
          expect(typeof apiResponse.error).toBe('string');
          expect(apiResponse.error).toContain('Unknown endpoint');
          
          // Property: Failed response should still have timestamp
          expect(apiResponse.timestamp).toBeInstanceOf(Date);
          
          // Property: Data should be null for failed requests
          expect(apiResponse.data).toBeNull();
        }
      ), { numRuns: 50 });
    });

    it('should provide consistent API response format across all endpoints', () => {
      fc.assert(fc.property(
        fc.constantFrom(
          'ward_analytics',
          'traffic_patterns',
          'nmt_data', 
          'event_correlation',
          'construction_impacts'
        ),
        
        (endpoint) => {
          const apiResponse = dataExportService.getAPIEndpointData(endpoint as any, {});
          
          // Property: All API responses should have same base structure
          const requiredFields = ['success', 'data', 'timestamp'];
          requiredFields.forEach(field => {
            expect(apiResponse).toHaveProperty(field);
          });
          
          // Property: Success field should be boolean
          expect(typeof apiResponse.success).toBe('boolean');
          
          // Property: Timestamp should be Date object
          expect(apiResponse.timestamp).toBeInstanceOf(Date);
          
          // Property: Response should be serializable to JSON
          expect(() => JSON.stringify(apiResponse)).not.toThrow();
          
          // Property: Serialized response should be valid JSON
          const jsonString = JSON.stringify(apiResponse);
          expect(() => JSON.parse(jsonString)).not.toThrow();
          
          // Property: Round-trip serialization should preserve structure
          const roundTrip = JSON.parse(JSON.stringify(apiResponse));
          expect(roundTrip.success).toBe(apiResponse.success);
          expect(typeof roundTrip.data).toBe(typeof apiResponse.data);
        }
      ), { numRuns: 100 });
    });
  });
});