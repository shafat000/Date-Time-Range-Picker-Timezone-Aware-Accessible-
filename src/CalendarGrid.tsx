import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Instant, CalendarFocus } from './types';
import { instantToLocal } from './useTimezone';

interface CalendarGridProps {
  focus: CalendarFocus;
  onFocusChange: (focus: CalendarFocus) => void;
  selectedStart?: Instant | null;
  selectedEnd?: Instant | null;
  onDateSelect: (date: Instant) => void;
  timezone: string;
  minDate?: Instant;
  maxDate?: Instant;
  blackoutDates?: Instant[];
}

/**
 * Calendar grid with keyboard-first navigation
 * Implements full ARIA grid semantics with roving tabindex
 */
export function CalendarGrid({
  focus,
  onFocusChange,
  selectedStart,
  selectedEnd,
  onDateSelect,
  timezone,
  minDate,
  maxDate,
  blackoutDates = []
}: CalendarGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeDescendant, setActiveDescendant] = useState<string>('');

  // Get days in month
  const getDaysInMonth = (year: number, month: number): number => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Get first day of month (0 = Sunday)
  const getFirstDayOfMonth = (year: number, month: number): number => {
    return new Date(year, month, 1).getDay();
  };

  // Create date instant for a specific day
  const createDateInstant = (day: number): Instant => {
    // Create at noon to avoid DST issues
    return new Date(focus.year, focus.month, day, 12, 0, 0);
  };

  // Check if date is disabled
  const isDateDisabled = (day: number): boolean => {
    const date = createDateInstant(day);
    
    if (minDate && date < minDate) return true;
    if (maxDate && date > maxDate) return true;
    
    return blackoutDates.some(blackout => {
      const blackoutDay = instantToLocal(blackout, timezone);
      return blackoutDay.year === focus.year && 
             blackoutDay.month === focus.month && 
             blackoutDay.day === day;
    });
  };

  // Check if date is selected
  const isDateSelected = (day: number): boolean => {
    const date = createDateInstant(day);
    const dateTime = date.getTime();
    
    if (selectedStart && Math.abs(selectedStart.getTime() - dateTime) < 24 * 60 * 60 * 1000) {
      return true;
    }
    if (selectedEnd && Math.abs(selectedEnd.getTime() - dateTime) < 24 * 60 * 60 * 1000) {
      return true;
    }
    return false;
  };

  // Check if date is in range
  const isDateInRange = (day: number): boolean => {
    if (!selectedStart || !selectedEnd) return false;
    
    const date = createDateInstant(day);
    return date >= selectedStart && date <= selectedEnd;
  };

  // Handle keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    const { year, month, day } = focus;
    const daysInMonth = getDaysInMonth(year, month);
    let newFocus = { ...focus };

    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        if (day < daysInMonth) {
          newFocus.day = day + 1;
        } else if (month < 11) {
          newFocus.month = month + 1;
          newFocus.day = 1;
        } else {
          newFocus.year = year + 1;
          newFocus.month = 0;
          newFocus.day = 1;
        }
        break;

      case 'ArrowLeft':
        event.preventDefault();
        if (day > 1) {
          newFocus.day = day - 1;
        } else if (month > 0) {
          newFocus.month = month - 1;
          newFocus.day = getDaysInMonth(year, month - 1);
        } else {
          newFocus.year = year - 1;
          newFocus.month = 11;
          newFocus.day = getDaysInMonth(year - 1, 11);
        }
        break;

      case 'ArrowDown':
        event.preventDefault();
        if (day + 7 <= daysInMonth) {
          newFocus.day = day + 7;
        } else {
          // Move to next month
          const nextMonthDay = (day + 7) - daysInMonth;
          if (month < 11) {
            newFocus.month = month + 1;
            newFocus.day = Math.min(nextMonthDay, getDaysInMonth(year, month + 1));
          } else {
            newFocus.year = year + 1;
            newFocus.month = 0;
            newFocus.day = Math.min(nextMonthDay, getDaysInMonth(year + 1, 0));
          }
        }
        break;

      case 'ArrowUp':
        event.preventDefault();
        if (day - 7 >= 1) {
          newFocus.day = day - 7;
        } else {
          // Move to previous month
          const prevMonthDay = day - 7;
          if (month > 0) {
            const prevMonthDays = getDaysInMonth(year, month - 1);
            newFocus.month = month - 1;
            newFocus.day = prevMonthDays + prevMonthDay;
          } else {
            const prevMonthDays = getDaysInMonth(year - 1, 11);
            newFocus.year = year - 1;
            newFocus.month = 11;
            newFocus.day = prevMonthDays + prevMonthDay;
          }
        }
        break;

      case 'Home':
        event.preventDefault();
        newFocus.day = 1;
        break;

      case 'End':
        event.preventDefault();
        newFocus.day = daysInMonth;
        break;

      case 'PageUp':
        event.preventDefault();
        if (event.shiftKey) {
          // Previous year
          newFocus.year = year - 1;
        } else {
          // Previous month
          if (month > 0) {
            newFocus.month = month - 1;
          } else {
            newFocus.year = year - 1;
            newFocus.month = 11;
          }
          // Adjust day if it doesn't exist in new month
          const newMonthDays = getDaysInMonth(newFocus.year, newFocus.month);
          newFocus.day = Math.min(day, newMonthDays);
        }
        break;

      case 'PageDown':
        event.preventDefault();
        if (event.shiftKey) {
          // Next year
          newFocus.year = year + 1;
        } else {
          // Next month
          if (month < 11) {
            newFocus.month = month + 1;
          } else {
            newFocus.year = year + 1;
            newFocus.month = 0;
          }
          // Adjust day if it doesn't exist in new month
          const newMonthDays = getDaysInMonth(newFocus.year, newFocus.month);
          newFocus.day = Math.min(day, newMonthDays);
        }
        break;

      case 'Enter':
      case ' ':
        event.preventDefault();
        if (!isDateDisabled(day)) {
          onDateSelect(createDateInstant(day));
        }
        break;

      default:
        return;
    }

    onFocusChange(newFocus);
    setActiveDescendant(`cell-${newFocus.year}-${newFocus.month}-${newFocus.day}`);
  }, [focus, onFocusChange, onDateSelect]);

  // Build calendar grid
  const buildCalendarGrid = () => {
    const daysInMonth = getDaysInMonth(focus.year, focus.month);
    const firstDay = getFirstDayOfMonth(focus.year, focus.month);
    const weeks: JSX.Element[] = [];
    
    let currentWeek: JSX.Element[] = [];
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      currentWeek.push(
        <div key={`empty-${i}`} className="w-10 h-10" role="gridcell" />
      );
    }
    
    // Add days of month
    for (let day = 1; day <= daysInMonth; day++) {
      const cellId = `cell-${focus.year}-${focus.month}-${day}`;
      const isFocused = day === focus.day;
      const isSelected = isDateSelected(day);
      const isInRange = isDateInRange(day);
      const isDisabled = isDateDisabled(day);
      
      currentWeek.push(
        <div
          key={day}
          id={cellId}
          role="gridcell"
          tabIndex={isFocused ? 0 : -1}
          aria-selected={isSelected}
          aria-disabled={isDisabled}
          className={`
            w-10 h-10 flex items-center justify-center text-sm cursor-pointer
            ${isFocused ? 'ring-2 ring-blue-500 ring-inset' : ''}
            ${isSelected ? 'bg-blue-600 text-white' : ''}
            ${isInRange && !isSelected ? 'bg-blue-100' : ''}
            ${isDisabled ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-100'}
            ${!isSelected && !isDisabled ? 'text-gray-900' : ''}
          `}
          onClick={() => !isDisabled && onDateSelect(createDateInstant(day))}
        >
          {day}
        </div>
      );
      
      // Start new week after Saturday
      if ((firstDay + day - 1) % 7 === 6) {
        weeks.push(
          <div key={`week-${weeks.length}`} role="row" className="flex">
            {currentWeek}
          </div>
        );
        currentWeek = [];
      }
    }
    
    // Add remaining week if not complete
    if (currentWeek.length > 0) {
      // Fill remaining cells
      while (currentWeek.length < 7) {
        currentWeek.push(
          <div key={`empty-end-${currentWeek.length}`} className="w-10 h-10" role="gridcell" />
        );
      }
      weeks.push(
        <div key={`week-${weeks.length}`} role="row" className="flex">
          {currentWeek}
        </div>
      );
    }
    
    return weeks;
  };

  // Month names
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="p-4">
      {/* Month/Year header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          {monthNames[focus.month]} {focus.year}
        </h2>
      </div>

      {/* Day headers */}
      <div role="row" className="flex mb-2">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
          <div key={day} role="columnheader" className="w-10 h-8 flex items-center justify-center text-sm font-medium text-gray-600">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div
        ref={gridRef}
        role="grid"
        aria-label={`Calendar for ${monthNames[focus.month]} ${focus.year}`}
        aria-activedescendant={activeDescendant}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="outline-none"
      >
        {buildCalendarGrid()}
      </div>
    </div>
  );
}

/**
 * KEYBOARD NAVIGATION EXPLAINED:
 * 
 * Arrow Keys: Move focus day by day, week by week
 * Home/End: Jump to first/last day of month
 * PageUp/PageDown: Previous/next month (Shift = year)
 * Enter/Space: Select focused date
 * 
 * FOCUS MANAGEMENT:
 * 
 * - Roving tabindex: Only focused cell is tabbable
 * - Focus never lost: Always one cell has tabindex=0
 * - aria-activedescendant: Announces focused cell to screen readers
 * - Visual focus ring: Clear indication of keyboard focus
 * 
 * ARIA GRID SEMANTICS:
 * 
 * - role="grid": Identifies as navigable grid
 * - role="row": Each week is a row
 * - role="gridcell": Each day is a cell
 * - role="columnheader": Day name headers
 * - aria-selected: Indicates selected dates
 * - aria-disabled: Indicates unavailable dates
 */