import { DateTimeRange, RangeConstraints, ValidationError, Instant } from './types';

/**
 * Constraint validation utilities
 * Provides explicit validation without auto-adjustment
 */

// Validate a single date against constraints
export function validateDate(
  date: Instant,
  constraints: RangeConstraints,
  field: 'start' | 'end' = 'start'
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Check min date constraint
  if (constraints.minDate && date < constraints.minDate) {
    errors.push({
      type: 'BEFORE_MIN',
      message: `${field === 'start' ? 'Start' : 'End'} date cannot be before ${constraints.minDate.toLocaleDateString()}`,
      field
    });
  }

  // Check max date constraint
  if (constraints.maxDate && date > constraints.maxDate) {
    errors.push({
      type: 'AFTER_MAX',
      message: `${field === 'start' ? 'Start' : 'End'} date cannot be after ${constraints.maxDate.toLocaleDateString()}`,
      field
    });
  }

  // Check blackout ranges
  if (constraints.blackoutRanges) {
    for (const blackout of constraints.blackoutRanges) {
      if (blackout.start && blackout.end && date >= blackout.start && date <= blackout.end) {
        errors.push({
          type: 'IN_BLACKOUT',
          message: `${field === 'start' ? 'Start' : 'End'} date falls within a blackout period (${blackout.start.toLocaleDateString()} - ${blackout.end.toLocaleDateString()})`,
          field
        });
        break; // Only report first blackout violation
      }
    }
  }

  return errors;
}

// Validate a complete range against constraints
export function validateRange(range: DateTimeRange, constraints: RangeConstraints): ValidationError[] {
  const errors: ValidationError[] = [];

  // Must have both start and end for range validation
  if (!range.start || !range.end) {
    return errors; // Partial ranges are handled elsewhere
  }

  // Check if end is before start
  if (range.end < range.start) {
    errors.push({
      type: 'INVALID_RANGE',
      message: 'End date must be after start date',
      field: 'end'
    });
    return errors; // Don't validate further if basic range is invalid
  }

  // Validate individual dates
  errors.push(...validateDate(range.start, constraints, 'start'));
  errors.push(...validateDate(range.end, constraints, 'end'));

  // Check range-specific constraints
  const duration = range.end.getTime() - range.start.getTime();

  // Check minimum duration
  if (constraints.minDuration && duration < constraints.minDuration) {
    const minDays = Math.ceil(constraints.minDuration / (1000 * 60 * 60 * 24));
    const minHours = Math.ceil(constraints.minDuration / (1000 * 60 * 60));
    
    const durationText = minDays >= 1 
      ? `${minDays} day${minDays > 1 ? 's' : ''}`
      : `${minHours} hour${minHours > 1 ? 's' : ''}`;
    
    errors.push({
      type: 'DURATION_TOO_SHORT',
      message: `Range must be at least ${durationText}`,
    });
  }

  // Check maximum duration
  if (constraints.maxDuration && duration > constraints.maxDuration) {
    const maxDays = Math.floor(constraints.maxDuration / (1000 * 60 * 60 * 24));
    const maxHours = Math.floor(constraints.maxDuration / (1000 * 60 * 60));
    
    const durationText = maxDays >= 1 
      ? `${maxDays} day${maxDays > 1 ? 's' : ''}`
      : `${maxHours} hour${maxHours > 1 ? 's' : ''}`;
    
    errors.push({
      type: 'DURATION_TOO_LONG',
      message: `Range cannot exceed ${durationText}`,
    });
  }

  // Check if range overlaps with any blackout period
  if (constraints.blackoutRanges) {
    for (const blackout of constraints.blackoutRanges) {
      if (blackout.start && blackout.end) {
        // Check for any overlap: range.start <= blackout.end && range.end >= blackout.start
        if (range.start <= blackout.end && range.end >= blackout.start) {
          errors.push({
            type: 'IN_BLACKOUT',
            message: `Selected range overlaps with blackout period (${blackout.start.toLocaleDateString()} - ${blackout.end.toLocaleDateString()})`,
          });
          break; // Only report first blackout overlap
        }
      }
    }
  }

  return errors;
}

// Check if a range can be committed (no validation errors)
export function canCommitRange(range: DateTimeRange, constraints: RangeConstraints): boolean {
  if (!range.start || !range.end) return false;
  return validateRange(range, constraints).length === 0;
}

// Get user-friendly constraint descriptions for UI
export function getConstraintDescriptions(constraints: RangeConstraints): string[] {
  const descriptions: string[] = [];

  if (constraints.minDate) {
    descriptions.push(`Earliest date: ${constraints.minDate.toLocaleDateString()}`);
  }

  if (constraints.maxDate) {
    descriptions.push(`Latest date: ${constraints.maxDate.toLocaleDateString()}`);
  }

  if (constraints.minDuration) {
    const minDays = Math.ceil(constraints.minDuration / (1000 * 60 * 60 * 24));
    const minHours = Math.ceil(constraints.minDuration / (1000 * 60 * 60));
    
    const durationText = minDays >= 1 
      ? `${minDays} day${minDays > 1 ? 's' : ''}`
      : `${minHours} hour${minHours > 1 ? 's' : ''}`;
    
    descriptions.push(`Minimum duration: ${durationText}`);
  }

  if (constraints.maxDuration) {
    const maxDays = Math.floor(constraints.maxDuration / (1000 * 60 * 60 * 24));
    const maxHours = Math.floor(constraints.maxDuration / (1000 * 60 * 60));
    
    const durationText = maxDays >= 1 
      ? `${maxDays} day${maxDays > 1 ? 's' : ''}`
      : `${maxHours} hour${maxHours > 1 ? 's' : ''}`;
    
    descriptions.push(`Maximum duration: ${durationText}`);
  }

  if (constraints.blackoutRanges && constraints.blackoutRanges.length > 0) {
    const blackoutCount = constraints.blackoutRanges.length;
    descriptions.push(`${blackoutCount} blackout period${blackoutCount > 1 ? 's' : ''} apply`);
  }

  return descriptions;
}

// Create common constraint presets
export const CONSTRAINT_PRESETS = {
  // Business hours only (9 AM - 5 PM, weekdays)
  BUSINESS_HOURS: {
    minDuration: 1000 * 60 * 60, // 1 hour minimum
    maxDuration: 1000 * 60 * 60 * 24 * 5, // 5 days maximum
  },

  // Short term planning (next 90 days)
  SHORT_TERM: {
    minDate: new Date(),
    maxDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    minDuration: 1000 * 60 * 60 * 24, // 1 day minimum
  },

  // Historical analysis (past year only)
  HISTORICAL: {
    minDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
    maxDate: new Date(),
    maxDuration: 1000 * 60 * 60 * 24 * 30, // 30 days maximum
  },

  // Weekend blackout (no Saturday/Sunday selections)
  NO_WEEKENDS: {
    blackoutRanges: generateWeekendBlackouts(new Date(), 365)
  }
};

// Helper to generate weekend blackout ranges
function generateWeekendBlackouts(startDate: Date, days: number): DateTimeRange[] {
  const blackouts: DateTimeRange[] = [];
  const current = new Date(startDate);
  const endDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);

  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    
    // If it's Saturday (6), create a weekend blackout
    if (dayOfWeek === 6) {
      const saturday = new Date(current);
      const sunday = new Date(current.getTime() + 24 * 60 * 60 * 1000);
      
      blackouts.push({
        start: saturday,
        end: sunday
      });
    }
    
    current.setDate(current.getDate() + 1);
  }

  return blackouts;
}

/**
 * VALIDATION FUNCTIONS EXPLAINED:
 * 
 * validateDate(): Checks single date against min/max/blackout constraints
 * validateRange(): Comprehensive range validation including duration checks
 * canCommitRange(): Simple boolean check for UI state management
 * 
 * ERROR DATA STRUCTURE:
 * 
 * Each ValidationError contains:
 * - type: Specific error category for programmatic handling
 * - message: Human-readable description for display
 * - field: Optional field identifier for form validation
 * 
 * EXAMPLES OF FAILURES:
 * 
 * 1. BEFORE_MIN: Start date is January 1, min date is January 10
 *    → "Start date cannot be before 1/10/2024"
 * 
 * 2. DURATION_TOO_SHORT: Range is 2 hours, minimum is 1 day
 *    → "Range must be at least 1 day"
 * 
 * 3. IN_BLACKOUT: Range overlaps with blackout period
 *    → "Selected range overlaps with blackout period (1/15/2024 - 1/20/2024)"
 * 
 * 4. MULTIPLE ERRORS: Range can have multiple simultaneous violations
 *    → Both duration and blackout errors reported together
 * 
 * NO AUTO-ADJUSTMENT PHILOSOPHY:
 * 
 * - Invalid ranges are preserved exactly as user selected them
 * - Clear error messages explain what's wrong
 * - User maintains full control over corrections
 * - No surprising "helpful" modifications
 */