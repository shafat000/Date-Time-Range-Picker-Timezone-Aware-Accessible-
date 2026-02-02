import { useState, useCallback } from 'react';
import { DateTimeRange, RangeConstraints, ValidationError, Instant } from './types';

interface UseRangeStateProps {
  constraints?: RangeConstraints;
  initialRange?: DateTimeRange;
}

interface UseRangeStateReturn {
  draftRange: DateTimeRange;
  committedRange: DateTimeRange;
  validationErrors: ValidationError[];
  setStart: (date: Instant | null) => void;
  setEnd: (date: Instant | null) => void;
  commitRange: () => boolean;
  resetDraft: () => void;
  canCommit: boolean;
}

/**
 * Manages range selection state with explicit validation
 * Preserves invalid states instead of auto-correcting them
 */
export function useRangeState({ constraints, initialRange }: UseRangeStateProps = {}): UseRangeStateReturn {
  const [draftRange, setDraftRange] = useState<DateTimeRange>(
    initialRange || { start: null, end: null }
  );
  const [committedRange, setCommittedRange] = useState<DateTimeRange>(
    initialRange || { start: null, end: null }
  );

  // Validate a range against constraints
  const validateRange = useCallback((range: DateTimeRange): ValidationError[] => {
    const errors: ValidationError[] = [];
    
    if (!range.start || !range.end) {
      return errors; // Partial ranges are valid during editing
    }

    // Check if end is before start
    if (range.end < range.start) {
      errors.push({
        type: 'INVALID_RANGE',
        message: 'End date must be after start date',
        field: 'end'
      });
    }

    if (!constraints) return errors;

    // Check min date constraint
    if (constraints.minDate) {
      if (range.start < constraints.minDate) {
        errors.push({
          type: 'BEFORE_MIN',
          message: `Start date cannot be before ${constraints.minDate.toLocaleDateString()}`,
          field: 'start'
        });
      }
      if (range.end < constraints.minDate) {
        errors.push({
          type: 'BEFORE_MIN',
          message: `End date cannot be before ${constraints.minDate.toLocaleDateString()}`,
          field: 'end'
        });
      }
    }

    // Check max date constraint
    if (constraints.maxDate) {
      if (range.start > constraints.maxDate) {
        errors.push({
          type: 'AFTER_MAX',
          message: `Start date cannot be after ${constraints.maxDate.toLocaleDateString()}`,
          field: 'start'
        });
      }
      if (range.end > constraints.maxDate) {
        errors.push({
          type: 'AFTER_MAX',
          message: `End date cannot be after ${constraints.maxDate.toLocaleDateString()}`,
          field: 'end'
        });
      }
    }

    // Check blackout ranges
    if (constraints.blackoutRanges) {
      for (const blackout of constraints.blackoutRanges) {
        if (blackout.start && blackout.end) {
          // Check if range overlaps with blackout
          if (range.start <= blackout.end && range.end >= blackout.start) {
            errors.push({
              type: 'IN_BLACKOUT',
              message: `Selected range overlaps with blackout period`,
            });
            break;
          }
        }
      }
    }

    // Check duration constraints
    const duration = range.end.getTime() - range.start.getTime();
    
    if (constraints.minDuration && duration < constraints.minDuration) {
      errors.push({
        type: 'DURATION_TOO_SHORT',
        message: `Range must be at least ${Math.ceil(constraints.minDuration / (1000 * 60 * 60 * 24))} days`,
      });
    }

    if (constraints.maxDuration && duration > constraints.maxDuration) {
      errors.push({
        type: 'DURATION_TOO_LONG',
        message: `Range cannot exceed ${Math.floor(constraints.maxDuration / (1000 * 60 * 60 * 24))} days`,
      });
    }

    return errors;
  }, [constraints]);

  const validationErrors = validateRange(draftRange);
  const canCommit = draftRange.start !== null && draftRange.end !== null && validationErrors.length === 0;

  const setStart = useCallback((date: Instant | null) => {
    setDraftRange(prev => ({ ...prev, start: date }));
  }, []);

  const setEnd = useCallback((date: Instant | null) => {
    setDraftRange(prev => ({ ...prev, end: date }));
  }, []);

  const commitRange = useCallback((): boolean => {
    if (!canCommit) return false;
    
    setCommittedRange({ ...draftRange });
    return true;
  }, [draftRange, canCommit]);

  const resetDraft = useCallback(() => {
    setDraftRange({ ...committedRange });
  }, [committedRange]);

  return {
    draftRange,
    committedRange,
    validationErrors,
    setStart,
    setEnd,
    commitRange,
    resetDraft,
    canCommit
  };
}

/**
 * STATE TRANSITIONS EXPLAINED:
 * 
 * 1. Initial: both draft and committed are { start: null, end: null }
 * 2. Start selection: draft.start gets set, committed unchanged
 * 3. End selection: draft.end gets set, validation runs
 * 4. Invalid state: errors populate, commit blocked, draft preserved
 * 5. Valid state: commitRange() copies draft to committed
 * 6. Reset: resetDraft() copies committed back to draft
 * 
 * WHY INVALID RANGES ARE PRESERVED:
 * - User can see exactly what they selected
 * - Explicit error messages explain the problem
 * - No confusing auto-corrections
 * - User maintains control over their input
 * 
 * WHEN COMMIT IS ALLOWED:
 * - Both start and end are set (not null)
 * - No validation errors exist
 * - All constraints are satisfied
 */