/**
 * Domain constants and thresholds for Cadence Barograph.
 */
export const ACUTE_DAYS = 7;
export const CHRONIC_DAYS = 28;
export const MIN_DAYS_FOR_RATIO = 21;

export const ACWR_SWEET_MIN = 0.8;
export const ACWR_SWEET_MAX = 1.3;
export const ACWR_DANGER = 1.5;

export const FORM_MIN_PCT = 5;
export const FORM_MAX_PCT = 15;

export const MAX_WEEKLY_RAMP_PCT = 10;
export const CUTBACK_EVERY_WEEKS = 4;
export const CUTBACK_FACTOR = 0.75;

export const TAPER = [0.7, 0.5] as const;

export const NIGGLE_CAP_SEVERITY = 2;
export const NIGGLE_CAP_FACTOR = 0.6;
export const NIGGLE_CAP_DAYS = 7;

export const ZONE_LABELS = {
  building: 'Building base',
  sweet: 'Sweet spot',
  caution: 'Caution',
  danger: 'Danger',
} as const;

export const SPORT_LABELS = {
  run: 'Run',
  ride: 'Ride',
  swim: 'Swim',
  strength: 'Strength',
  walk: 'Walk',
} as const;
