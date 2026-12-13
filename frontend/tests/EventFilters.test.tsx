import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventFilters } from '../src/components/events/EventFilters';

describe('EventFilters', () => {
  it('renders accessible search inputs for name, venue, category, date range, and price range', () => {
    render(<EventFilters onSearch={vi.fn()} />);

    expect(screen.getByRole('search', { name: /filter events/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/event name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/end date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/min price/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/max price/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset/i })).toBeInTheDocument();
  });

  it('submits filter values and resets all fields when Reset is clicked', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(<EventFilters onSearch={onSearch} />);

    await user.type(screen.getByLabelText(/event name/i), 'Jazz');
    await user.type(screen.getByLabelText(/venue/i), 'Jakarta');
    await user.type(screen.getByLabelText(/category/i), 'Music');
    await user.type(screen.getByLabelText(/min price/i), '20');
    await user.type(screen.getByLabelText(/max price/i), '150');

    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(onSearch).toHaveBeenCalledWith({
      name: 'Jazz',
      venue: 'Jakarta',
      category: 'Music',
      startDate: '',
      endDate: '',
      minPrice: '20',
      maxPrice: '150',
    });

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(screen.getByLabelText(/event name/i)).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith({
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    });
  });

  it('shows validation alert when minPrice exceeds maxPrice', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(<EventFilters onSearch={onSearch} />);

    await user.type(screen.getByLabelText(/min price/i), '200');
    await user.type(screen.getByLabelText(/max price/i), '50');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/min price.*max price/i);
    expect(onSearch).not.toHaveBeenCalled();
  });
});
