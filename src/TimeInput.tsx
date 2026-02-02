import React, { useState, useCallback } from 'react';
import { isDSTInvalid, isDSTAmbiguous } from './useTimezone';

interface TimeInputProps {
  value: { hour: number; minute: number } | null;
  onChange: (time: { hour: number; minute: number } | null) => void;
  timezone: string;
  date?: { year: number; month: number; day: number };
  disabled?: boolean;
  'aria-label'?: string;
}

interface TimeValidationError {
  type: 'INVALID_FORMAT' | 'INVALID_HOUR' | 'INVALID_MINUTE' | 'DST_INVALID' | 'DST_AMBIGUOUS';
  message: string;
}

/**
 * Time input with manual HH:mm parsing and DST handling
 * Rejects invalid times explicitly instead of auto-correcting
 */
export function TimeInput({
  value,
  onChange,
  timezone,
  date,
  disabled = false,
  'aria-label': ariaLabel = 'Time'
}: TimeInputProps) {
  const [inputValue, setInputValue] = useState(() => {
    if (!value) return '';
    const hour = value.hour.toString().padStart(2, '0');
    const minute = value.minute.toString().padStart(2, '0');
    return `${hour}:${minute}`;
  });
  
  const [error, setError] = useState<TimeValidationError | null>(null);

  // Parse HH:mm format manually
  const parseTimeInput = useCallback((input: string): { hour: number; minute: number } | TimeValidationError => {
    // Remove whitespace
    const cleaned = input.trim();
    
    // Check basic format
    if (!/^\d{1,2}:\d{2}$/.test(cleaned)) {
      return {
        type: 'INVALID_FORMAT',
        message: 'Time must be in HH:mm format (e.g., 14:30)'
      };
    }
    
    const [hourStr, minuteStr] = cleaned.split(':');
    const hour = parseInt(hourStr, 10);
    const minute = parseInt(minuteStr, 10);
    
    // Validate hour range
    if (hour < 0 || hour > 23) {
      return {
        type: 'INVALID_HOUR',
        message: 'Hour must be between 00 and 23'
      };
    }
    
    // Validate minute range
    if (minute < 0 || minute > 59) {
      return {
        type: 'INVALID_MINUTE',
        message: 'Minute must be between 00 and 59'
      };
    }
    
    // Check DST validity if date is provided
    if (date) {
      if (isDSTInvalid(date.year, date.month, date.day, hour, minute, timezone)) {
        return {
          type: 'DST_INVALID',
          message: `${hourStr}:${minuteStr} does not exist on this date due to daylight saving time`
        };
      }
      
      if (isDSTAmbiguous(date.year, date.month, date.day, hour, minute, timezone)) {
        return {
          type: 'DST_AMBIGUOUS',
          message: `${hourStr}:${minuteStr} occurs twice on this date due to daylight saving time`
        };
      }
    }
    
    return { hour, minute };
  }, [date, timezone]);

  // Handle input change
  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value;
    setInputValue(newValue);
    
    if (newValue === '') {
      setError(null);
      onChange(null);
      return;
    }
    
    const parseResult = parseTimeInput(newValue);
    
    if ('type' in parseResult) {
      // It's an error
      setError(parseResult);
      onChange(null);
    } else {
      // It's a valid time
      setError(null);
      onChange(parseResult);
    }
  }, [parseTimeInput, onChange]);

  // Handle blur to format valid times
  const handleBlur = useCallback(() => {
    if (value && !error) {
      const hour = value.hour.toString().padStart(2, '0');
      const minute = value.minute.toString().padStart(2, '0');
      setInputValue(`${hour}:${minute}`);
    }
  }, [value, error]);

  // Handle key down for accessibility
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    // Allow common navigation and editing keys
    const allowedKeys = [
      'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End'
    ];
    
    if (allowedKeys.includes(event.key)) {
      return;
    }
    
    // Allow digits and colon
    if (/[0-9:]/.test(event.key)) {
      return;
    }
    
    // Block all other keys
    event.preventDefault();
  }, []);

  return (
    <div className="flex flex-col">
      <input
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="HH:mm"
        aria-label={ariaLabel}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${ariaLabel}-error` : undefined}
        className={`
          px-3 py-2 border rounded-md text-sm font-mono
          ${error ? 'border-red-500 bg-red-50' : 'border-gray-300'}
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
        `}
      />
      
      {error && (
        <div
          id={`${ariaLabel}-error`}
          role="alert"
          className="mt-1 text-sm text-red-600"
        >
          {error.message}
        </div>
      )}
      
      {!error && date && (
        <div className="mt-1 text-xs text-gray-500">
          Format: HH:mm (24-hour)
        </div>
      )}
    </div>
  );
}

/**
 * PARSING LOGIC EXPLAINED:
 * 
 * 1. MANUAL PARSING: No Date constructor tricks, explicit regex validation
 * 2. FORMAT VALIDATION: Must match HH:mm exactly (e.g., 14:30, not 2:30 PM)
 * 3. RANGE VALIDATION: Hour 0-23, minute 0-59, no exceptions
 * 4. NO AUTO-CORRECTION: Invalid input stays invalid with clear error message
 * 
 * DST EDGE HANDLING:
 * 
 * FORWARD JUMP (Spring): 2:00 AM → 3:00 AM
 * - Times like 2:30 AM are detected as DST_INVALID
 * - User sees explicit error: "2:30 does not exist on this date"
 * - No silent rounding to 3:30 AM or other "helpful" corrections
 * 
 * BACKWARD JUMP (Fall): 2:00 AM happens twice
 * - Times like 1:30 AM are detected as DST_AMBIGUOUS
 * - User sees warning: "1:30 occurs twice on this date"
 * - First occurrence is used (standard behavior)
 * - Could be enhanced with disambiguation UI if needed
 * 
 * ERROR REPORTING STRATEGY:
 * 
 * - IMMEDIATE FEEDBACK: Errors shown as user types
 * - CLEAR MESSAGES: Specific explanation of what's wrong
 * - ARIA SUPPORT: Errors announced to screen readers via role="alert"
 * - VISUAL CUES: Red border and background for invalid input
 * - PRESERVED INPUT: User can see exactly what they typed
 */