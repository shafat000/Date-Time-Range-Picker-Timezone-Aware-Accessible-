import type { Meta, StoryObj } from '@storybook/react';
import { DateTimeRangePicker } from './DateTimeRangePicker';
import { RangeConstraints } from './types';

const meta: Meta<typeof DateTimeRangePicker> = {
  title: 'DateTimeRangePicker',
  component: DateTimeRangePicker,
  parameters: {
    layout: 'centered',
    a11y: {
      config: {
        rules: [
          {
            id: 'color-contrast',
            enabled: true,
          },
          {
            id: 'keyboard-navigation',
            enabled: true,
          },
        ],
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    onChange: { action: 'range-changed' },
    timezone: {
      control: 'select',
      options: ['America/New_York', 'America/Chicago', 'America/Los_Angeles', 'UTC'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

// Basic usage
export const Default: Story = {
  args: {
    placeholder: 'Select date and time range',
  },
};

// DST Forward Jump (Spring) - 2:00 AM becomes 3:00 AM
export const DSTForwardJump: Story = {
  args: {
    timezone: 'America/New_York',
    placeholder: 'Test DST forward jump (March 10, 2024)',
  },
  parameters: {
    docs: {
      description: {
        story: 'Tests DST forward jump where 2:00 AM becomes 3:00 AM. Try selecting March 10, 2024 at 2:30 AM - it should show a validation error.',
      },
    },
  },
};

// DST Backward Overlap (Fall) - 2:00 AM happens twice  
export const DSTBackwardOverlap: Story = {
  args: {
    timezone: 'America/New_York',
    placeholder: 'Test DST backward overlap (November 3, 2024)',
  },
  parameters: {
    docs: {
      description: {
        story: 'Tests DST backward overlap where 1:00 AM happens twice. Try selecting November 3, 2024 at 1:30 AM - it should show ambiguity warning.',
      },
    },
  },
};

// Keyboard-only navigation
export const KeyboardNavigation: Story = {
  args: {
    'aria-label': 'Keyboard navigation test picker',
  },
  parameters: {
    docs: {
      description: {
        story: 'Test complete keyboard-only workflow: Tab to open, arrow keys in calendar, type times, Tab to presets, Enter to apply, Escape to cancel.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    // Focus the trigger button for keyboard testing
    const trigger = canvasElement.querySelector('button');
    trigger?.focus();
  },
};

// Constraint failures
export const ConstraintFailures: Story = {
  args: {
    constraints: {
      minDate: new Date('2024-01-15'),
      maxDate: new Date('2024-12-31'),
      minDuration: 24 * 60 * 60 * 1000, // 1 day
      maxDuration: 7 * 24 * 60 * 60 * 1000, // 7 days
      blackoutRanges: [
        {
          start: new Date('2024-07-01'),
          end: new Date('2024-07-07'),
        },
        {
          start: new Date('2024-12-20'),
          end: new Date('2024-12-31'),
        },
      ],
    } as RangeConstraints,
    placeholder: 'Test constraint violations',
  },
  parameters: {
    docs: {
      description: {
        story: 'Tests various constraint failures: dates before min (Jan 15), blackout periods (July 1-7, Dec 20-31), duration limits (1-7 days).',
      },
    },
  },
};

// High contrast mode
export const HighContrast: Story = {
  args: {
    placeholder: 'High contrast accessibility test',
  },
  parameters: {
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#000000' },
      ],
    },
    docs: {
      description: {
        story: 'Tests high contrast mode compatibility. Focus indicators and selected states should remain visible.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ filter: 'contrast(150%) brightness(150%)' }}>
        <Story />
      </div>
    ),
  ],
};

// Disabled state
export const Disabled: Story = {
  args: {
    disabled: true,
    placeholder: 'Disabled picker',
  },
};

// With initial value
export const WithInitialValue: Story = {
  args: {
    value: {
      start: new Date('2024-03-15T10:00:00Z'),
      end: new Date('2024-03-20T15:00:00Z'),
    },
    placeholder: 'Has initial value',
  },
};

// Complex constraints scenario
export const ComplexConstraints: Story = {
  args: {
    constraints: {
      minDate: new Date(),
      maxDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days from now
      minDuration: 2 * 60 * 60 * 1000, // 2 hours
      maxDuration: 14 * 24 * 60 * 60 * 1000, // 14 days
      blackoutRanges: [
        // Weekend blackouts
        ...generateWeekendBlackouts(new Date(), 90),
      ],
    } as RangeConstraints,
    timezone: 'America/Los_Angeles',
    placeholder: 'Business hours only (no weekends)',
  },
  parameters: {
    docs: {
      description: {
        story: 'Complex business scenario: next 90 days only, 2 hours to 14 days duration, no weekends allowed.',
      },
    },
  },
};

// Screen reader test
export const ScreenReaderTest: Story = {
  args: {
    'aria-label': 'Meeting scheduler date range picker',
    placeholder: 'Schedule meeting time range',
  },
  parameters: {
    docs: {
      description: {
        story: 'Optimized for screen readers with proper ARIA labels, error announcements, and semantic structure.',
      },
    },
    a11y: {
      manual: false, // Run automatic accessibility checks
    },
  },
};

// Helper function for weekend blackouts
function generateWeekendBlackouts(startDate: Date, days: number) {
  const blackouts = [];
  const current = new Date(startDate);
  const endDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);

  while (current <= endDate) {
    const dayOfWeek = current.getDay();
    
    if (dayOfWeek === 6) { // Saturday
      const saturday = new Date(current);
      const sunday = new Date(current.getTime() + 24 * 60 * 60 * 1000);
      
      blackouts.push({
        start: saturday,
        end: sunday,
      });
    }
    
    current.setDate(current.getDate() + 1);
  }

  return blackouts;
}