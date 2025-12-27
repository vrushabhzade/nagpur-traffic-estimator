# Project Structure & Organization

## Root Directory Layout
```
├── api/              # Vercel serverless API endpoints
├── src/              # Main TypeScript source code
├── public/           # Static assets (HTML, etc.)
├── dist/             # Compiled JavaScript output
├── .kiro/            # Kiro IDE configuration and steering
├── .vercel/          # Vercel deployment configuration
└── node_modules/     # Dependencies
```

## Source Code Organization (`src/`)

### Core Architecture
- **models/**: Data models and type definitions
- **services/**: Business logic and core functionality
- **utils/**: Utility functions and helpers
- **test/**: Test utilities and generators

### Models (`src/models/`)
Core data structures representing domain entities:
- `Location.ts` - Geographic locations with ward/zone info
- `TrafficZone.ts` - Administrative traffic zones
- `Route.ts` - Navigation routes with waypoints
- `TrafficPattern.ts` - Zone-specific traffic patterns
- `Event.ts` - Traffic events and incidents
- `UserPreferences.ts` - User configuration
- `AdministrativeData.ts` - Government data structures
- `SeasonalPolicyData.ts` - Weather/seasonal policies

### Services (`src/services/`)
Business logic organized by functionality:

**Core Services:**
- `TrafficPredictionEngine.ts` - Travel time estimation
- `RouteOptimizationService.ts` - Route calculation
- `ContextIntelligenceService.ts` - Local context processing
- `UserInterfaceService.ts` - Display formatting

**Specialized Services:**
- `TrafficAnalyticsEngine.ts` - Analytics and reporting
- `AdministrativeManagementService.ts` - Government data
- `WeatherSeasonalImpactService.ts` - Weather integration
- `ExternalWeatherService.ts` - Weather API integration
- `DataExportService.ts` - Data export functionality

**Performance Services:**
- `CacheService.ts` - Caching infrastructure
- `CachedTrafficPredictionEngine.ts` - Cached predictions
- `CachedRouteOptimizationService.ts` - Cached routing
- `DatabaseOptimizationService.ts` - DB optimization
- `PerformanceOptimizationService.ts` - Performance tuning

### Utilities (`src/utils/`)
Shared functionality and helpers:
- `dateUtils.ts` - Date/time operations (blinker mode, school hours)
- `geoUtils.ts` - Geographic calculations and validation
- `validationUtils.ts` - Input validation functions
- `constants.ts` - Nagpur-specific constants and data
- `serializationUtils.ts` - Data serialization helpers
- `trafficAnalysisUtils.ts` - Traffic analysis functions
- `databaseOptimization.ts` - Database utility functions

## API Structure (`api/`)
Vercel serverless functions for REST endpoints:
- `index.ts` - Main API handler and web interface
- `health.ts` - Health check endpoint
- `zones.ts` - Administrative zones data
- `estimate.ts` - Traffic estimation endpoint
- `route.ts` - Route optimization endpoint
- `congestion.ts` - Congestion hotspot data
- `parking.ts` - Parking availability
- `safety.ts` - Safety alerts

## File Naming Conventions
- **Services**: PascalCase with "Service" suffix (e.g., `TrafficPredictionEngine.ts`)
- **Models**: PascalCase singular nouns (e.g., `Location.ts`)
- **Utils**: camelCase descriptive names (e.g., `dateUtils.ts`)
- **Tests**: Same name as source file with `.test.ts` suffix
- **API**: camelCase matching endpoint names (e.g., `estimate.ts`)

## Import/Export Patterns
- Each directory has an `index.ts` file for barrel exports
- Use named exports for all public APIs
- Import from directory index files when possible
- Maintain clean dependency hierarchy (utils → models → services → api)

## Testing Organization
- Tests co-located with source files using `.test.ts` suffix
- Property-based tests use `.property.test.ts` suffix
- Test utilities in `src/test/` directory
- Integration tests in `src/` root with descriptive names