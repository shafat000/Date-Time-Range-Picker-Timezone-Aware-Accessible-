# Date & Time Range Picker

A timezone-safe, DST-aware date and time range picker built with React 18+, TypeScript, and Tailwind CSS. Features full keyboard navigation, screen reader support, and comprehensive constraint handling.

## Features

- ✅ **Timezone-safe**: Stores absolute instants, displays in selected timezone
- ✅ **DST-aware**: Handles forward jumps and backward overlaps correctly
- ✅ **Keyboard-first**: Complete keyboard-only workflows
- ✅ **Accessible**: Full ARIA grid semantics, screen reader support
- ✅ **Constraint validation**: Min/max dates, blackout periods, duration limits
- ✅ **Presets**: Relative (last 7 days) and absolute (this month) presets
- ✅ **No silent coercion**: Explicit validation errors, no auto-correction

## Tech Stack

- **React 18+** with TypeScript (strict mode)
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Storybook** for component development
- **Testing Library** for interaction tests
- **axe-core** for accessibility testing

## Installation

```bash
npm install
```

## Development

```bash
# Start Storybook
npm run storybook

# Run tests
npm test

# Lint and format
npm run lint
npm run format
```

## Usage

```tsx
import { DateTimeRangePicker } from './DateTimeRangePicker';

function App() {
  const [range, setRange] = useState({ start: null, end: null });

  return (
    <DateTimeRangePicker
      value={range}
      onChange={setRange}
      timezone="America/New_York"
      constraints={{
        minDate: new Date('2024-01-01'),
        maxDate: new Date('2024-12-31'),
        minDuration: 60 * 60 * 1000, // 1 hour
      }}
    />
  );
}
```

## API Reference

### Props

| Prop | Type | Description |
|------|------|-------------|
| `value` | `DateTimeRange` | Current selected range |
| `onChange` | `(range: DateTimeRange) => void` | Called when range is committed |
| `constraints` | `RangeConstraints` | Min/max dates, blackouts, duration limits |
| `timezone` | `string` | Display timezone (e.g., "America/New_York") |
| `disabled` | `boolean` | Disable all interactions |
| `placeholder` | `string` | Text shown when no range selected |
| `aria-label` | `string` | Accessibility label |

### Types

```tsx
interface DateTimeRange {
  start: Date | null;
  end: Date | null;
}

interface RangeConstraints {
  minDate?: Date;
  maxDate?: Date;
  blackoutRanges?: DateTimeRange[];
  minDuration?: number; // milliseconds
  maxDuration?: number; // milliseconds
}
```

## Keyboard Navigation

| Key | Action |
|-----|--------|
| `Tab` | Navigate between elements |
| `Enter/Space` | Open picker, select dates |
| `Arrow Keys` | Navigate calendar grid |
| `Home/End` | First/last day of month |
| `PageUp/PageDown` | Previous/next month |
| `Shift + PageUp/PageDown` | Previous/next year |
| `Escape` | Cancel and close |
| `Ctrl + Enter` | Apply from anywhere in picker |

## DST Handling

### Forward Jump (Spring)
- Times like 2:30 AM that don't exist show validation errors
- No silent rounding or auto-correction
- User sees explicit message: "2:30 does not exist on this date"

### Backward Overlap (Fall)
- Times like 1:30 AM that occur twice show ambiguity warnings
- First occurrence is used (standard behavior)
- Could be enhanced with disambiguation UI

### Timezone Switching
- Selected instants remain unchanged
- Only display format changes
- No data loss or unexpected shifts

## Accessibility

- **ARIA Grid**: Full grid semantics with proper roles
- **Keyboard Navigation**: Roving tabindex, focus management
- **Screen Readers**: Error announcements, semantic structure
- **High Contrast**: Compatible with contrast enhancement
- **Focus Indicators**: Clear visual focus throughout

## Testing

Run the test suite:

```bash
npm test
```

Accessibility testing:

```bash
npm run storybook
# Navigate to stories and check a11y addon panel
```

## Storybook Stories

- **Default**: Basic usage
- **DST Forward Jump**: Test spring DST transition
- **DST Backward Overlap**: Test fall DST transition  
- **Keyboard Navigation**: Complete keyboard workflow
- **Constraint Failures**: Various validation scenarios
- **High Contrast**: Accessibility testing
- **Screen Reader Test**: Optimized for assistive technology

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License

MIT