import { GeoPolygon } from './Location';

/**
 * Administrative traffic zone model for Nagpur's 11 zones
 */
export interface TrafficZone {
  /** Unique zone identifier (1-11) */
  id: string;
  /** Zone name */
  name: string;
  /** Zone inspector name */
  inspector: string;
  /** List of ward IDs in this zone */
  wards: string[];
  /** Geographic boundaries of the zone */
  boundaries: GeoPolygon;
  /** Zone-specific traffic characteristics */
  characteristics: ZoneCharacteristics;
}

/**
 * Traffic characteristics specific to each zone
 */
export interface ZoneCharacteristics {
  /** Average congestion level (0-1) */
  baseCongestionLevel: number;
  /** Peak hour multiplier */
  peakHourMultiplier: number;
  /** School zone density */
  schoolZoneDensity: number;
  /** Market area presence */
  hasMarketAreas: boolean;
  /** Construction activity level */
  constructionActivity: number;
  /** Enforcement intensity */
  enforcementLevel: number;
}