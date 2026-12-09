import { DateTime } from 'luxon';

/**
 * Get time in a timezone with offset applied
 * @param {string} timezoneId - IANA timezone identifier
 * @param {number} offsetMinutes - Minutes to offset (can be negative)
 * @returns {DateTime} Luxon DateTime object
 */
export function getOffsetTime(timezoneId, offsetMinutes = 0) {
  return DateTime.now()
    .setZone(timezoneId)
    .plus({ minutes: offsetMinutes });
}

/**
 * Determine day/night state based on hour with granular phases
 * @param {DateTime} dt - Luxon DateTime object
 * @returns {string} One of the time-of-day phases
 */
export function getDayNightState(dt) {
  const hour = dt.hour;

  // Deep night (midnight to pre-dawn): 0-4
  if (hour >= 0 && hour < 4) {
    return 'deep-night';
  }
  // Dawn (early morning transition): 4-6
  else if (hour >= 4 && hour < 6) {
    return 'dawn';
  }
  // Morning (bright early day): 6-10
  else if (hour >= 6 && hour < 10) {
    return 'morning';
  }
  // Midday (peak brightness): 10-15
  else if (hour >= 10 && hour < 15) {
    return 'midday';
  }
  // Afternoon (still bright but softening): 15-18
  else if (hour >= 15 && hour < 18) {
    return 'afternoon';
  }
  // Sunset (golden hour): 18-20
  else if (hour >= 18 && hour < 20) {
    return 'sunset';
  }
  // Dusk (twilight): 20-22
  else if (hour >= 20 && hour < 22) {
    return 'dusk';
  }
  // Evening (early night): 22-24
  else {
    return 'evening';
  }
}

/**
 * Get display info for day/night state
 * @param {string} state - One of the time-of-day phases
 * @returns {object} {label}
 */
export function getDayNightDisplay(state) {
  const displays = {
    'deep-night': { label: 'Deep Night' },
    'dawn': { label: 'Dawn' },
    'morning': { label: 'Morning' },
    'midday': { label: 'Midday' },
    'afternoon': { label: 'Afternoon' },
    'sunset': { label: 'Sunset' },
    'dusk': { label: 'Dusk' },
    'evening': { label: 'Evening' }
  };

  return displays[state] || displays['midday'];
}

/**
 * Format time for display
 * @param {DateTime} dt - Luxon DateTime object
 * @returns {string} Formatted time (e.g., "3:45 PM")
 */
export function formatTime(dt) {
  return dt.toFormat('h:mm a');
}

/**
 * Format time offset for display
 * @param {number} offsetMinutes - Offset in minutes
 * @returns {string} Formatted offset (e.g., "+2h 30m", "Now", "-1h")
 */
export function formatTimeOffset(offsetMinutes) {
  if (offsetMinutes === 0) {
    return 'Now';
  }

  const hours = Math.floor(Math.abs(offsetMinutes) / 60);
  const minutes = Math.abs(offsetMinutes) % 60;
  const sign = offsetMinutes > 0 ? '+' : '-';

  if (minutes === 0) {
    return `${sign}${hours}h`;
  }
  return `${sign}${hours}h ${minutes}m`;
}
