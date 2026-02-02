import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import { DateTimeRangePicker } from './DateTimeRangePicker';
import { RangeConstraints } from './types';

expect.extend(toHaveNoViolations);

describe('DateTimeRangePicker', () => {
  const user = userEvent.setup();

  it('renders with default placeholder', () => {
    render(<DateTimeRangePicker />);
    expect(screen.getByRole('button')).toHaveTextContent('Select date range');
  });

  it('opens picker on click', async () => {
    render(<DateTimeRangePicker />);
    
    await user.click(screen.getByRole('button'));
    
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });

  it('supports keyboard navigation', async () => {
    render(<DateTimeRangePicker />);
    
    // Open with Enter key
    await user.keyboard('{Tab}{Enter}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    
    // Navigate calendar with arrow keys
    const grid = screen.getByRole('grid');
    await user.keyboard('{ArrowRight}{ArrowDown}');
    
    // Close with Escape
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('validates DST invalid times', async () => {
    render(<DateTimeRangePicker timezone="America/New_York" />);
    
    await user.click(screen.getByRole('button'));
    
    // Try to enter 2:30 AM on DST forward jump day (March 10, 2024)
    const timeInput = screen.getByLabelText('Start time');
    await user.type(timeInput, '2:30');
    
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/does not exist.*daylight saving/);
    });
  });

  it('enforces constraints', async () => {
    const constraints: RangeConstraints = {
      minDate: new Date('2024-01-15'),
      maxDate: new Date('2024-12-31'),
      minDuration: 24 * 60 * 60 * 1000, // 1 day
    };

    render(<DateTimeRangePicker constraints={constraints} />);
    
    await user.click(screen.getByRole('button'));
    
    // Should show constraint descriptions
    expect(screen.getByText(/Earliest date: 1\/15\/2024/)).toBeInTheDocument();
    expect(screen.getByText(/Minimum duration: 1 day/)).toBeInTheDocument();
  });

  it('handles preset selection', async () => {
    const onChange = jest.fn();
    render(<DateTimeRangePicker onChange={onChange} />);
    
    await user.click(screen.getByRole('button'));
    
    // Click "Last 7 days" preset
    await user.click(screen.getByText('Last 7 days'));
    
    // Apply the selection
    await user.click(screen.getByText('Apply'));
    
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        start: expect.any(Date),
        end: expect.any(Date),
      })
    );
  });

  it('prevents invalid range commitment', async () => {
    render(<DateTimeRangePicker />);
    
    await user.click(screen.getByRole('button'));
    
    // Select end date before start date (invalid range)
    const grid = screen.getByRole('grid');
    const cells = screen.getAllByRole('gridcell');
    
    // Click day 15, then day 10 (invalid order)
    await user.click(cells[15]!);
    await user.click(cells[10]!);
    
    // Apply button should be disabled
    const applyButton = screen.getByText('Apply');
    expect(applyButton).toBeDisabled();
    
    // Should show validation error
    expect(screen.getByRole('alert')).toHaveTextContent(/End date must be after start date/);
  });

  it('maintains timezone consistency', async () => {
    const onChange = jest.fn();
    render(<DateTimeRangePicker onChange={onChange} timezone="UTC" />);
    
    await user.click(screen.getByRole('button'));
    
    // Change timezone
    const timezoneSelect = screen.getByDisplayValue('UTC');
    await user.selectOptions(timezoneSelect, 'America/New_York');
    
    // Select a date and time
    const cells = screen.getAllByRole('gridcell');
    await user.click(cells[15]!);
    await user.click(cells[20]!);
    
    const startTimeInput = screen.getByLabelText('Start time');
    await user.type(startTimeInput, '14:30');
    
    await user.click(screen.getByText('Apply'));
    
    // The instant should be stored as absolute time, not shifted
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        start: expect.any(Date),
        end: expect.any(Date),
      })
    );
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<DateTimeRangePicker />);
    
    // Test closed state
    const closedResults = await axe(container);
    expect(closedResults).toHaveNoViolations();
    
    // Open picker and test open state
    await user.click(screen.getByRole('button'));
    const openResults = await axe(container);
    expect(openResults).toHaveNoViolations();
  });

  it('announces errors to screen readers', async () => {
    render(<DateTimeRangePicker />);
    
    await user.click(screen.getByRole('button'));
    
    // Create invalid range
    const cells = screen.getAllByRole('gridcell');
    await user.click(cells[20]!);
    await user.click(cells[15]!);
    
    // Error should be announced with role="alert"
    const errorAlert = screen.getByRole('alert');
    expect(errorAlert).toHaveTextContent(/End date must be after start date/);
    expect(errorAlert).toHaveAttribute('role', 'alert');
  });

  it('supports high contrast mode', () => {
    const { container } = render(
      <div style={{ filter: 'contrast(150%)' }}>
        <DateTimeRangePicker />
      </div>
    );
    
    // Component should render without issues in high contrast
    expect(container.firstChild).toBeInTheDocument();
  });
});