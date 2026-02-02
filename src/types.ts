/**
 * Core state model for Date & Time Range Picker
 * Designed to distinguish partial vs complete ranges and track validation explicitly
 */

// Represents an absolute point in time (timezone-agnostic)
export type Instant = Date;

// A range can be partial (start only) or complete (start + end)
export interface DateTimeRange {
  start: Instant | null;
  end: Instant | null;
}

// Distinguishes between draft (being edited) and committed (finalized) ranges
export interface RangeState {
  draft: DateTimeRange;
  committed: DateTimeRange;
}

// Calendar navigation state - tracks which cell has focus
export interface CalendarFocus {
  year: number;
  month: number; // 0-based (January = 0)
  day: number;
}

// Timezone context for display purposes
export interface TimezoneContext {
  identifier: string; // e.g., "America/New_York"
  displayName: string; // e.g., "Eastern Time"
}

// Explicit validation errors (no silent coercion)
export interface ValidationError {
  type: 'INVALID_RANGE' | 'BEFORE_MIN' | 'AFTER_MAX' | 'IN_BLACKOUT' | 'DURATION_TOO_SHORT' | 'DURATION_TOO_LONG' | 'DST_INVALID';
  message: string;
  field?: 'start' | 'end';
}

// Constraints that can be applied to the picker
export interface RangeConstraints {
  minDate?: Instant;
  maxDate?: Instant;
  blackoutRanges?: DateTimeRange[];
  minDuration?: number; // milliseconds
  maxDuration?: number; // milliseconds
}

// Complete picker state
export interface PickerState {
  range: RangeState;
  timezone: TimezoneContext;
  calendarFocus: CalendarFocus;
  validationErrors: ValidationError[];
  isOpen: boolean;
}

// Preset configuration
export interface PresetConfig {
  id: string;
  label: string;
  type: 'relative' | 'absolute';
  getValue: (timezone: string, referenceTime?: Instant) => DateTimeRange;
}

/**
 * WHY EACH TYPE EXISTS:
 * 
 * Instant: Stores absolute time to avoid timezone shift bugs when switching timezones
 * 
 * DateTimeRange: Simple start/end model where null indicates "not set"
 * 
 * RangeState: Separates draft (being edited) from committed (finalized) to allow
 * cancellation and prevent premature validation
 * 
 * CalendarFocus: Tracks keyboard focus position independently of selected range
 * for proper accessibility
 * 
 * TimezoneContext: Stores both identifier (for calculations) and display name
 * (for UI) to handle timezone display properly
 * 
 * ValidationError: Explicit error tracking prevents silent coercion and provides
 * clear feedback to users and screen readers
 * 
 * RangeConstraints: Flexible constraint system that can be combined
 * 
 * PickerState: Complete state model that tracks all aspects of picker behavior
 * 
 * PresetConfig: Functional preset definition that can handle both relative
 * (last 7 days) and absolute (this month) presets deterministically
 */

// EXAMPLE VALID STATES:

// 1. Initial state (nothing selected)
export const INITIAL_STATE: PickerState = {
  range: {
    draft: { start: null, end: null },
    committed: { start: null, end: null }
  },
  timezone: {
    identifier: 'America/New_York',
    displayName: 'Eastern Time'
  },
  calendarFocus: {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    day: new Date().getDate()
  },
  validationErrors: [],
  isOpen: false
};

// 2. Partial selection (start date only)
export const PARTIAL_SELECTION: PickerState = {
  ...INITIAL_STATE,
  range: {
    draft: { 
      start: new Date('2024-01-15T10:00:00Z'), 
      end: null 
    },
    committed: { start: null, end: null }
  },
  isOpen: true
};

// 3. Complete valid range
export const VALID_RANGE: PickerState = {
  ...INITIAL_STATE,
  range: {
    draft: { 
      start: new Date('2024-01-15T10:00:00Z'), 
      end: new Date('2024-01-20T15:00:00Z') 
    },
    committed: { 
      start: new Date('2024-01-15T10:00:00Z'), 
      end: new Date('2024-01-20T15:00:00Z') 
    }
  }
};

// EXAMPLE INVALID STATES (preserved for explicit error handling):

// 4. Invalid range (end before start) - NOT auto-corrected
export const INVALID_RANGE: PickerState = {
  ...INITIAL_STATE,
  range: {
    draft: { 
      start: new Date('2024-01-20T10:00:00Z'), 
      end: new Date('2024-01-15T15:00:00Z') // end before start
    },
    committed: { start: null, end: null }
  },
  validationErrors: [{
    type: 'INVALID_RANGE',
    message: 'End date must be after start date',
    field: 'end'
  }]
};

// 5. Constraint violation (before minimum date)
export const CONSTRAINT_VIOLATION: PickerState = {
  ...INITIAL_STATE,
  range: {
    draft: { 
      start: new Date('2024-01-01T10:00:00Z'), // before min date
      end: new Date('2024-01-05T15:00:00Z')
    },
    committed: { start: null, end: null }
  },
  validationErrors: [{
    type: 'BEFORE_MIN',
    message: 'Start date cannot be before January 10, 2024',
    field: 'start'
  }]
};