# 🚦 Nagpur Traffic Estimator AI Tool

A hyperlocal traffic intelligence system designed specifically for Nagpur city's unique traffic patterns, administrative zones, and local navigation behaviors.

## 🌐 Live Deployment

**🚀 Production URL**: https://nagpur-traffic-estimator.vercel.app

**📊 Status**: ✅ Operational (97% test coverage, 159/164 tests passing)

## Features

- **Zone-aware Traffic Estimation**: Incorporates Nagpur's 11 administrative zones and 145 wards
- **Local Context Intelligence**: Understands school zones, market timings, and construction impacts
- **Weather-aware Routing**: Considers monsoon patterns and flood-prone intersections
- **Enforcement Integration**: E-challan system integration and violation pattern analysis
- **Property-based Testing**: Comprehensive correctness validation using fast-check
- **RESTful API**: Complete API for traffic estimation and route optimization
- **Real-time Integration**: WhatsApp notifications (8976 897698)

## 🔗 API Endpoints

- **GET** `/` - Interactive web interface
- **GET** `/api/health` - System health check
- **GET** `/api/zones` - Administrative zones data
- **POST** `/api/estimate` - Traffic time estimation
- **POST** `/api/route` - Route optimization

## Project Structure

```
src/
├── models/           # Core data models (Location, Route, TrafficZone, etc.)
├── services/         # Business logic services (prediction, routing, context)
├── utils/            # Utility functions (date, geo, validation)
├── test/             # Test utilities and generators
└── index.ts          # Main entry point
api/
├── index.ts          # Main API handler
├── health.ts         # Health check endpoint
├── zones.ts          # Zones data endpoint
├── estimate.ts       # Traffic estimation endpoint
└── route.ts          # Route optimization endpoint
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build the project
npm run build

# Run development server
npm run dev
```

### Deployment

```bash
# Deploy to Vercel
vercel --prod
```

### Testing

The project uses Vitest for unit testing and fast-check for property-based testing:

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage
```

## Core Models

### Location
Represents geographic locations within Nagpur with ward and zone information.

### TrafficZone
Models Nagpur's 11 administrative traffic zones with inspector details and characteristics.

### Route
Represents navigation routes with waypoints, restrictions, and risk assessments.

### TrafficPattern
Captures zone-specific traffic patterns with time-based analysis.

## Services

### TrafficPredictionEngine
Provides travel time estimates using local pattern recognition.

### RouteOptimizationService
Calculates optimal routes with Nagpur-specific constraints.

### ContextIntelligenceService
Processes local events, construction, weather, and enforcement data.

### UserInterfaceService
Handles display formatting with local context and safety notifications.

## Utilities

### Date Utils
- Blinker mode detection (1:00-4:00 PM)
- School hours identification
- Peak hours analysis
- Monsoon season detection

### Geo Utils
- Distance calculations
- Nagpur bounds validation
- Zero Mile Monument reference
- Polygon operations

### Validation Utils
- Location validation
- Route validation
- Time range validation
- Coordinate validation

## Constants

Key Nagpur-specific constants including:
- City geographic bounds
- Administrative divisions (11 zones, 145 wards)
- Traffic timing patterns
- Known problem intersections
- Major market areas
- Construction projects

## 🏙️ Nagpur-Specific Features

- **Central Reference**: Zero Mile Monument coordinates
- **Administrative Coverage**: All 11 zones and 145 wards
- **Local Intelligence**: Peth structures, market timings, school zones
- **Construction Tracking**: 8 active flyover/underpass projects
- **Cultural Events**: Festival and procession impact analysis
- **Weather Integration**: Monsoon and flood-prone area detection

## License

MIT License