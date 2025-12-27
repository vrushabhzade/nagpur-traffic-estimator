/**
 * Date and time utility functions for Nagpur Traffic Estimator
 */

import { NAGPUR_CONSTANTS, TIME_CONSTANTS } from './constants';

/**
 * Check if current time is during blinker mode (1:00-4:00 PM)
 */
export function isBlinkerModeActive(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= NAGPUR_CONSTANTS.BLINKER_MODE.START_HOUR && 
         hour < NAGPUR_CONSTANTS.BLINKER_MODE.END_HOUR;
}

/**
 * Check if current time is during school hours
 */
export function isSchoolHours(date: Date = new Date()): boolean {
  const timeStr = formatTimeHHMM(date);
  
  return isTimeInRange(timeStr, 
    NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.START,
    NAGPUR_CONSTANTS.SCHOOL_HOURS.MORNING.END
  ) || isTimeInRange(timeStr,
    NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.START,
    NAGPUR_CONSTANTS.SCHOOL_HOURS.AFTERNOON.END
  );
}

/**
 * Check if current time is during peak hours
 */
export function isPeakHours(date: Date = new Date()): boolean {
  const timeStr = formatTimeHHMM(date);
  
  return isTimeInRange(timeStr,
    NAGPUR_CONSTANTS.PEAK_HOURS.MORNING.START,
    NAGPUR_CONSTANTS.PEAK_HOURS.MORNING.END
  ) || isTimeInRange(timeStr,
    NAGPUR_CONSTANTS.PEAK_HOURS.EVENING.START,
    NAGPUR_CONSTANTS.PEAK_HOURS.EVENING.END
  );
}

/**
 * Check if right turn restrictions are active (5:30-8:30 PM)
 */
export function isRightTurnRestricted(date: Date = new Date()): boolean {
  const timeStr = formatTimeHHMM(date);
  
  return isTimeInRange(timeStr,
    NAGPUR_CONSTANTS.RIGHT_TURN_RESTRICTION.START,
    NAGPUR_CONSTANTS.RIGHT_TURN_RESTRICTION.END
  );
}

/**
 * Format date to HH:MM string
 */
export function formatTimeHHMM(date: Date): string {
  return date.toTimeString().slice(0, 5);
}

/**
 * Check if a time string is within a range
 */
export function isTimeInRange(time: string, startTime: string, endTime: string): boolean {
  const timeMinutes = timeToMinutes(time);
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  
  if (startMinutes <= endMinutes) {
    // Same day range
    return timeMinutes >= startMinutes && timeMinutes <= endMinutes;
  } else {
    // Crosses midnight
    return timeMinutes >= startMinutes || timeMinutes <= endMinutes;
  }
}

/**
 * Convert HH:MM time string to minutes since midnight
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * TIME_CONSTANTS.MINUTES_PER_HOUR + minutes;
}

/**
 * Convert minutes since midnight to HH:MM string
 */
export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / TIME_CONSTANTS.MINUTES_PER_HOUR);
  const mins = minutes % TIME_CONSTANTS.MINUTES_PER_HOUR;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Get current day of week (0 = Sunday, 6 = Saturday)
 */
export function getDayOfWeek(date: Date = new Date()): number {
  return date.getDay();
}

/**
 * Check if date is a weekend
 */
export function isWeekend(date: Date = new Date()): boolean {
  const day = getDayOfWeek(date);
  return day === 0 || day === 6; // Sunday or Saturday
}

/**
 * Get week of year for seasonal pattern analysis
 */
export function getWeekOfYear(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date.getTime() - startOfYear.getTime()) / 86400000;
  return Math.ceil((pastDaysOfYear + startOfYear.getDay() + 1) / 7);
}

/**
 * Check if date is during monsoon season (June-September)
 */
export function isMonsoonSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0-based
  return month >= 5 && month <= 8; // June (5) to September (8)
}
/**
 * Parse time range string to Date object
 */
export function parseTimeRange(timeStr: string): Date {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
}

/**
 * Add minutes to a time string
 */
export function addMinutesToTime(time: string, minutesToAdd: number): string {
  const totalMinutes = timeToMinutes(time) + minutesToAdd;
  return minutesToTime(totalMinutes % (24 * TIME_CONSTANTS.MINUTES_PER_HOUR));
}

/**
 * Calculate time difference in minutes
 */
export function getTimeDifferenceMinutes(startTime: string, endTime: string): number {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  
  if (endMinutes >= startMinutes) {
    return endMinutes - startMinutes;
  } else {
    // Crosses midnight
    return (24 * TIME_CONSTANTS.MINUTES_PER_HOUR) - startMinutes + endMinutes;
  }
}