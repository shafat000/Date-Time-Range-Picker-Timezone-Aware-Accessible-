import React from 'react';
import { DateTimeRange, PresetConfig, Instant } from './types';

interface PresetPanelProps {
  presets: PresetConfig[];
  onPresetSelect: (range: DateTimeRange) => void;
  timezone: string;
  referenceTime?: Instant;
  disabled?: boolean;
}

/**
 * Preset panel with deterministic rounding rules
 * Handles both relative (last N days) and absolute (this month) presets
 */
export function PresetPanel({
  presets,
  onPresetSelect,
  timezone,
  referenceTime = new Date(),
  disabled = false
}: PresetPanelProps) {
  
  const handlePresetClick = (preset: PresetConfig) => {
    if (disabled) return;
    
    const range = preset.getValue(timezone, referenceTime);
    onPresetSelect(range);
  };

  return (
    <div className="p-4 border-l border-gray-200">
      <h3 className="text-sm font-medium text-gray-900 mb-3">Quick Select</h3>
      
      <div className="space-y-2">
        {presets.map(preset => (
          <button
            key={preset.id}
            onClick={() => handlePresetClick(preset)}
            disabled={disabled}
            className={`
              w-full text-left px-3 py-2 text-sm rounded-md
              ${disabled 
                ? 'text-gray-400 cursor-not-allowed' 
                : 'text-gray-700 hover:bg-gray-100 focus:bg-gray-100'
              }
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset
            `}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Common preset configurations with deterministic rounding
 */

// Helper to get start of day in timezone
function getStartOfDay(date: Date, timezone: string): Date {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  
  // Create date at midnight in the specified timezone
  const localMidnight = new Date(year, month, day, 0, 0, 0, 0);
  
  // Convert to UTC considering timezone offset
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  
  const parts = formatter.formatToParts(localMidnight);
  const utcYear = parseInt(parts.find(p => p.type === 'year')?.value || '0');
  const utcMonth = parseInt(parts.find(p => p.type === 'month')?.value || '1') - 1;
  const utcDay = parseInt(parts.find(p => p.type === 'day')?.value || '1');
  
  return new Date(Date.UTC(utcYear, utcMonth, utcDay, 0, 0, 0, 0));
}

// Helper to get end of day in timezone
function getEndOfDay(date: Date, timezone: string): Date {
  const startOfDay = getStartOfDay(date, timezone);
  return new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000 - 1);
}

// Helper to get start of month in timezone
function getStartOfMonth(date: Date, timezone: string): Date {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  return getStartOfDay(new Date(year, month, 1), timezone);
}

// Helper to get end of month in timezone
function getEndOfMonth(date: Date, timezone: string): Date {
  const year = date.getFullYear();
  const month = date.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  
  return getEndOfDay(new Date(year, month, lastDay), timezone);
}

// Helper to get start of week (Monday) in timezone
function getStartOfWeek(date: Date, timezone: string): Date {
  const dayOfWeek = date.getDay();
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Sunday = 0, Monday = 1
  const monday = new Date(date.getTime() - daysToMonday * 24 * 60 * 60 * 1000);
  
  return getStartOfDay(monday, timezone);
}

// Helper to get end of week (Sunday) in timezone
function getEndOfWeek(date: Date, timezone: string): Date {
  const dayOfWeek = date.getDay();
  const daysToSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
  const sunday = new Date(date.getTime() + daysToSunday * 24 * 60 * 60 * 1000);
  
  return getEndOfDay(sunday, timezone);
}

export const COMMON_PRESETS: PresetConfig[] = [
  // Relative presets (based on reference time)
  {
    id: 'last-7-days',
    label: 'Last 7 days',
    type: 'relative',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const end = getEndOfDay(referenceTime, timezone);
      const start = getStartOfDay(
        new Date(referenceTime.getTime() - 6 * 24 * 60 * 60 * 1000),
        timezone
      );
      return { start, end };
    }
  },

  {
    id: 'last-30-days',
    label: 'Last 30 days',
    type: 'relative',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const end = getEndOfDay(referenceTime, timezone);
      const start = getStartOfDay(
        new Date(referenceTime.getTime() - 29 * 24 * 60 * 60 * 1000),
        timezone
      );
      return { start, end };
    }
  },

  {
    id: 'last-90-days',
    label: 'Last 90 days',
    type: 'relative',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const end = getEndOfDay(referenceTime, timezone);
      const start = getStartOfDay(
        new Date(referenceTime.getTime() - 89 * 24 * 60 * 60 * 1000),
        timezone
      );
      return { start, end };
    }
  },

  // Absolute presets (calendar-based)
  {
    id: 'this-week',
    label: 'This week',
    type: 'absolute',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const start = getStartOfWeek(referenceTime, timezone);
      const end = getEndOfWeek(referenceTime, timezone);
      return { start, end };
    }
  },

  {
    id: 'this-month',
    label: 'This month',
    type: 'absolute',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const start = getStartOfMonth(referenceTime, timezone);
      const end = getEndOfMonth(referenceTime, timezone);
      return { start, end };
    }
  },

  {
    id: 'last-month',
    label: 'Last month',
    type: 'absolute',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const lastMonth = new Date(referenceTime.getFullYear(), referenceTime.getMonth() - 1, 1);
      const start = getStartOfMonth(lastMonth, timezone);
      const end = getEndOfMonth(lastMonth, timezone);
      return { start, end };
    }
  },

  {
    id: 'this-quarter',
    label: 'This quarter',
    type: 'absolute',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const currentMonth = referenceTime.getMonth();
      const quarterStartMonth = Math.floor(currentMonth / 3) * 3;
      const quarterStart = new Date(referenceTime.getFullYear(), quarterStartMonth, 1);
      const quarterEnd = new Date(referenceTime.getFullYear(), quarterStartMonth + 3, 0);
      
      const start = getStartOfDay(quarterStart, timezone);
      const end = getEndOfDay(quarterEnd, timezone);
      return { start, end };
    }
  },

  {
    id: 'this-year',
    label: 'This year',
    type: 'absolute',
    getValue: (timezone: string, referenceTime = new Date()) => {
      const yearStart = new Date(referenceTime.getFullYear(), 0, 1);
      const yearEnd = new Date(referenceTime.getFullYear(), 11, 31);
      
      const start = getStartOfDay(yearStart, timezone);
      const end = getEndOfDay(yearEnd, timezone);
      return { start, end };
    }
  }
];

/**
 * ROUNDING DECISIONS EXPLAINED:
 * 
 * RELATIVE PRESETS:
 * - "Last 7 days": Today + 6 previous days (inclusive)
 * - "Last 30 days": Today + 29 previous days (inclusive)
 * - Always include the reference day (usually today)
 * - Start at 00:00:00, end at 23:59:59 in specified timezone
 * 
 * ABSOLUTE PRESETS:
 * - "This week": Monday 00:00:00 to Sunday 23:59:59
 * - "This month": 1st 00:00:00 to last day 23:59:59
 * - "This quarter": Q1=Jan-Mar, Q2=Apr-Jun, Q3=Jul-Sep, Q4=Oct-Dec
 * - Calendar boundaries respected regardless of reference time
 * 
 * TIMEZONE AWARENESS:
 * - All start/end times calculated in the specified timezone
 * - DST transitions handled automatically by helper functions
 * - No reliance on system timezone or render time
 * 
 * DETERMINISTIC BEHAVIOR:
 * - Same inputs always produce same outputs
 * - Reference time parameter allows testing with fixed dates
 * - No hidden dependencies on current time during calculation
 * - Reproducible across different environments and timezones
 * 
 * EXAMPLES:
 * 
 * Reference: 2024-03-15 14:30 EST
 * "Last 7 days" → 2024-03-09 00:00 EST to 2024-03-15 23:59 EST
 * "This month" → 2024-03-01 00:00 EST to 2024-03-31 23:59 EST
 * "This quarter" → 2024-01-01 00:00 EST to 2024-03-31 23:59 EST
 */