# Technology Stack & Build System

## Core Technologies
- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.0+ with strict mode enabled
- **Build System**: TypeScript Compiler (tsc)
- **Package Manager**: npm
- **Deployment**: Vercel (serverless functions)

## Framework & Libraries
- **API Framework**: Vercel serverless functions with @vercel/node
- **Testing**: Vitest with property-based testing using fast-check
- **Date Handling**: date-fns for date operations
- **Code Quality**: ESLint + Prettier with TypeScript rules

## Development Tools
- **TypeScript Config**: ES2020 target, CommonJS modules, strict mode
- **Linting**: @typescript-eslint with comprehensive rules
- **Formatting**: Prettier for consistent code style
- **Testing**: Vitest with coverage reporting and watch mode

## Common Commands

### Development
```bash
# Install dependencies
npm install

# Development server
npm run dev

# Build for production
npm run build

# Start production build
npm start
```

### Testing
```bash
# Run all tests once
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Code Quality
```bash
# Lint TypeScript files
npm run lint

# Format code with Prettier
npm run format
```

### Deployment
```bash
# Build for Vercel deployment
npm run vercel-build

# Deploy to Vercel
vercel --prod
```

## Build Configuration
- **Output Directory**: `dist/` for compiled JavaScript
- **Source Maps**: Enabled for debugging
- **Declarations**: Generated for TypeScript definitions
- **Module Resolution**: Node.js style resolution
- **Strict Mode**: All TypeScript strict checks enabled

## Testing Strategy
- **Unit Tests**: Vitest for service and utility testing
- **Property-Based Tests**: fast-check for correctness validation
- **Coverage Target**: 97%+ test coverage maintained
- **Test Location**: Co-located with source files using `.test.ts` suffix