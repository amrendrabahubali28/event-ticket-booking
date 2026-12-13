import { useState, type FormEvent } from 'react';
import type { EventSearchFilters } from '../../services/eventService';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';

export interface EventFiltersProps {
  onSearch: (filters: EventSearchFilters) => void;
  isLoading?: boolean;
}

const EMPTY_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

/**
 * Search and filter toolbar for querying /api/events/search.
 */
export function EventFilters({ onSearch, isLoading = false }: EventFiltersProps) {
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [validationError, setValidationError] = useState<string | null>(null);

  const updateField = (field: keyof EventSearchFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    if (validationError) {
      setValidationError(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setValidationError(null);

    if (
      filters.startDate &&
      filters.endDate &&
      new Date(filters.startDate) > new Date(filters.endDate)
    ) {
      setValidationError('Start date must be on or before end date.');
      return;
    }

    if (
      filters.minPrice !== '' &&
      filters.minPrice !== undefined &&
      filters.maxPrice !== '' &&
      filters.maxPrice !== undefined &&
      Number(filters.minPrice) > Number(filters.maxPrice)
    ) {
      setValidationError('Min price must be less than or equal to max price.');
      return;
    }

    onSearch({ ...filters });
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setValidationError(null);
    onSearch({ ...EMPTY_FILTERS });
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-[#F8F9FE] px-3.5 py-2.5 text-sm text-[#242565] placeholder:text-slate-400 transition focus:border-[#5522CC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5522CC]/25';
  const labelClass =
    'block text-xs font-semibold uppercase tracking-wider text-[#242565]/80';

  return (
    <form
      role="search"
      aria-label="Filter events"
      onSubmit={handleSubmit}
      className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-md shadow-indigo-950/5 sm:p-6"
    >
      {validationError && (
        <div className="mb-4 rounded-xl bg-[#242565] p-1">
          <AlertBanner
            type="error"
            message={validationError}
            onDismiss={() => setValidationError(null)}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="filter-name" className={labelClass}>
            Event Name
          </label>
          <input
            id="filter-name"
            name="name"
            type="text"
            value={filters.name ?? ''}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Kpop Show"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-venue" className={labelClass}>
            Venue
          </label>
          <input
            id="filter-venue"
            name="venue"
            type="text"
            value={filters.venue ?? ''}
            onChange={(e) => updateField('venue', e.target.value)}
            placeholder="e.g. Olympic Hall"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-category" className={labelClass}>
            Category
          </label>
          <input
            id="filter-category"
            name="category"
            type="text"
            value={filters.category ?? ''}
            onChange={(e) => updateField('category', e.target.value)}
            placeholder="e.g. Music, Tech"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <label htmlFor="filter-min-price" className={labelClass}>
              Min Price
            </label>
            <input
              id="filter-min-price"
              name="minPrice"
              type="number"
              min="0"
              step="any"
              value={filters.minPrice ?? ''}
              onChange={(e) => updateField('minPrice', e.target.value)}
              placeholder="0"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-max-price" className={labelClass}>
              Max Price
            </label>
            <input
              id="filter-max-price"
              name="maxPrice"
              type="number"
              min="0"
              step="any"
              value={filters.maxPrice ?? ''}
              onChange={(e) => updateField('maxPrice', e.target.value)}
              placeholder="500"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-start-date" className={labelClass}>
            Start Date
          </label>
          <input
            id="filter-start-date"
            name="startDate"
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => updateField('startDate', e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="filter-end-date" className={labelClass}>
            End Date
          </label>
          <input
            id="filter-end-date"
            name="endDate"
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => updateField('endDate', e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex items-end gap-3 sm:col-span-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            loadingText="Searching..."
            className="flex-1 sm:flex-none"
          >
            Search
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={handleReset}
            disabled={isLoading}
          >
            Reset
          </Button>
        </div>
      </div>
    </form>
  );
}
