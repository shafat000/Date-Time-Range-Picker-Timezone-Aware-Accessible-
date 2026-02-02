import React, { useState, useCallback, useRef, useEffect } from 'react';
import { DateTimeRange, RangeConstraints, TimezoneContext, CalendarFocus, Instant } from './types';
import { useRangeState } from './useRangeState';
import { CalendarGrid } from './CalendarGrid';
import { TimeInput } from './TimeInput';
import { PresetPanel, COMMON_PRESETS } from './PresetPanel';
import { COMMON_TIMEZONES, instantToLocal, localToInstant } from './useTimezone';
import { getConstraintDescriptions } from './useConstraints';

interface DateTimeRangePickerProps {
  value?: DateTimeRange;
  onChange?: (range: DateTimeRange) => void;
  constraints?: RangeConstraints;
  timezone?: string;
  disabled?: boolean;
  placeholder?: string;
  'aria-label'?: string;
}

/**
 * Complete Date & Time Range Picker with keyboard-first design
 * Composes all components for full functionality
 */
export function DateTimeRangePicker({
  value,
  onChange,
  constraints,
  timezone = 'America/New_York',
  disabled = false,
  placeholder = 'Select date range',
  'aria-label': ariaLabel = 'Date and time range picker'
}: DateTimeRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTimezone, setCurrentTimezone] = useState(timezone);
  const [calendarFocus, setCalendarFocus] = useState<CalendarFocus>(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate()
    };
  });
  
  const [startTime, setStartTime] = useState<{ hour: number; minute: number } | null>(null);
  const [endTime, setEndTime] = useState<{ hour: number; minute: number } | null>(null);
  
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  
  const {
    draftRange,
    committedRange,
    validationErrors,
    setStart,
    setEnd,
    commitRange,
    resetDraft,
    canCommit
  } = useRangeState({ constraints, initialRange: value });

  // Update external value when committed range changes
  useEffect(() => {
    if (onChange && (committedRange.start !== value?.start || committedRange.end !== value?.end)) {
      onChange(committedRange);
    }
  }, [committedRange, onChange, value]);

  // Handle date selection from calendar
  const handleDateSelect = useCallback((date: Instant) => {
    if (!draftRange.start || (draftRange.start && draftRange.end)) {
      // Starting new selection
      setStart(date);
      setEnd(null);
      setStartTime(null);
      setEndTime(null);
    } else {
      // Completing selection
      if (date >= draftRange.start) {
        setEnd(date);
      } else {
        // User selected earlier date, swap them
        setEnd(draftRange.start);
        setStart(date);
      }
    }
  }, [draftRange, setStart, setEnd]);

  // Handle time changes
  const handleStartTimeChange = useCallback((time: { hour: number; minute: number } | null) => {
    setStartTime(time);
    if (draftRange.start && time) {
      const local = instantToLocal(draftRange.start, currentTimezone);
      const newInstant = localToInstant(local.year, local.month, local.day, time.hour, time.minute, currentTimezone);
      if (newInstant) {
        setStart(newInstant);
      }
    }
  }, [draftRange.start, currentTimezone, setStart]);

  const handleEndTimeChange = useCallback((time: { hour: number; minute: number } | null) => {
    setEndTime(time);
    if (draftRange.end && time) {
      const local = instantToLocal(draftRange.end, currentTimezone);
      const newInstant = localToInstant(local.year, local.month, local.day, time.hour, time.minute, currentTimezone);
      if (newInstant) {
        setEnd(newInstant);
      }
    }
  }, [draftRange.end, currentTimezone, setEnd]);

  // Handle preset selection
  const handlePresetSelect = useCallback((range: DateTimeRange) => {
    setStart(range.start);
    setEnd(range.end);
    
    // Set default times if not already set
    if (range.start) {
      const startLocal = instantToLocal(range.start, currentTimezone);
      setStartTime({ hour: startLocal.hour, minute: startLocal.minute });
    }
    if (range.end) {
      const endLocal = instantToLocal(range.end, currentTimezone);
      setEndTime({ hour: endLocal.hour, minute: endLocal.minute });
    }
  }, [setStart, setEnd, currentTimezone]);

  // Handle apply/cancel actions
  const handleApply = useCallback(() => {
    if (canCommit) {
      commitRange();
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  }, [canCommit, commitRange]);

  const handleCancel = useCallback(() => {
    resetDraft();
    setIsOpen(false);
    triggerRef.current?.focus();
  }, [resetDraft]);

  // Handle keyboard navigation in popover
  const handlePopoverKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      handleCancel();
    } else if (event.key === 'Enter' && event.ctrlKey) {
      handleApply();
    }
  }, [handleCancel, handleApply]);

  // Format display value
  const formatDisplayValue = () => {
    if (!committedRange.start || !committedRange.end) {
      return placeholder;
    }
    
    const startLocal = instantToLocal(committedRange.start, currentTimezone);
    const endLocal = instantToLocal(committedRange.end, currentTimezone);
    
    const formatDate = (local: any) => 
      `${local.month + 1}/${local.day}/${local.year} ${local.hour.toString().padStart(2, '0')}:${local.minute.toString().padStart(2, '0')}`;
    
    return `${formatDate(startLocal)} - ${formatDate(endLocal)}`;
  };

  // Update time inputs when draft range changes
  useEffect(() => {
    if (draftRange.start && !startTime) {
      const local = instantToLocal(draftRange.start, currentTimezone);
      setStartTime({ hour: local.hour, minute: local.minute });
    }
    if (draftRange.end && !endTime) {
      const local = instantToLocal(draftRange.end, currentTimezone);
      setEndTime({ hour: local.hour, minute: local.minute });
    }
  }, [draftRange, currentTimezone, startTime, endTime]);

  return (
    <div className="relative">
      {/* Trigger button */}
      <button
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`
          w-full px-3 py-2 text-left border rounded-md bg-white
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'hover:border-gray-400'}
          ${isOpen ? 'border-blue-500 ring-2 ring-blue-500 ring-opacity-20' : 'border-gray-300'}
          focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-opacity-20
        `}
      >
        <span className={committedRange.start ? 'text-gray-900' : 'text-gray-500'}>
          {formatDisplayValue()}
        </span>
      </button>

      {/* Popover */}
      {isOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Date and time range picker"
          aria-modal="true"
          onKeyDown={handlePopoverKeyDown}
          className="absolute top-full left-0 mt-2 bg-white border border-gray-300 rounded-lg shadow-lg z-50 min-w-max"
        >
          <div className="flex">
            {/* Main picker area */}
            <div className="p-4">
              {/* Timezone selector */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Timezone
                </label>
                <select
                  value={currentTimezone}
                  onChange={(e) => setCurrentTimezone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {COMMON_TIMEZONES.map(tz => (
                    <option key={tz.identifier} value={tz.identifier}>
                      {tz.displayName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Calendar */}
              <CalendarGrid
                focus={calendarFocus}
                onFocusChange={setCalendarFocus}
                selectedStart={draftRange.start}
                selectedEnd={draftRange.end}
                onDateSelect={handleDateSelect}
                timezone={currentTimezone}
                minDate={constraints?.minDate}
                maxDate={constraints?.maxDate}
                blackoutDates={constraints?.blackoutRanges?.flatMap(range => 
                  range.start && range.end ? [range.start, range.end] : []
                )}
              />

              {/* Time inputs */}
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Time
                  </label>
                  <TimeInput
                    value={startTime}
                    onChange={handleStartTimeChange}
                    timezone={currentTimezone}
                    date={draftRange.start ? instantToLocal(draftRange.start, currentTimezone) : undefined}
                    disabled={!draftRange.start}
                    aria-label="Start time"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Time
                  </label>
                  <TimeInput
                    value={endTime}
                    onChange={handleEndTimeChange}
                    timezone={currentTimezone}
                    date={draftRange.end ? instantToLocal(draftRange.end, currentTimezone) : undefined}
                    disabled={!draftRange.end}
                    aria-label="End time"
                  />
                </div>
              </div>

              {/* Validation errors */}
              {validationErrors.length > 0 && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="text-sm text-red-800">
                    {validationErrors.map((error, index) => (
                      <div key={index} role="alert">
                        {error.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Constraint descriptions */}
              {constraints && (
                <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
                  <div className="text-xs text-gray-600">
                    <div className="font-medium mb-1">Constraints:</div>
                    {getConstraintDescriptions(constraints).map((desc, index) => (
                      <div key={index}>• {desc}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-4 flex justify-end space-x-2">
                <button
                  onClick={handleCancel}
                  className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApply}
                  disabled={!canCommit}
                  className={`
                    px-4 py-2 text-sm text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500
                    ${canCommit 
                      ? 'bg-blue-600 hover:bg-blue-700' 
                      : 'bg-gray-400 cursor-not-allowed'
                    }
                  `}
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Presets panel */}
            <PresetPanel
              presets={COMMON_PRESETS}
              onPresetSelect={handlePresetSelect}
              timezone={currentTimezone}
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * COMPONENT API:
 * 
 * Props:
 * - value: Current selected range (controlled)
 * - onChange: Callback when range is committed
 * - constraints: Min/max dates, blackouts, duration limits
 * - timezone: Display timezone (defaults to Eastern)
 * - disabled: Disable all interactions
 * - placeholder: Text shown when no range selected
 * - aria-label: Accessibility label
 * 
 * KEYBOARD-ONLY FLOW:
 * 
 * 1. Tab to trigger button, press Enter/Space to open
 * 2. Tab through timezone selector, calendar, time inputs
 * 3. Use arrow keys to navigate calendar grid
 * 4. Enter/Space to select dates
 * 5. Type times in HH:mm format
 * 6. Tab to presets, Enter to select
 * 7. Tab to Apply button, Enter to commit
 * 8. Escape anywhere to cancel and close
 * 9. Ctrl+Enter to apply from anywhere in popover
 * 
 * ACCESSIBILITY FEATURES:
 * 
 * - Full ARIA dialog semantics
 * - Screen reader announcements for errors
 * - Keyboard navigation never traps focus
 * - Clear focus indicators throughout
 * - Semantic HTML structure
 * - Proper labeling and descriptions
 */