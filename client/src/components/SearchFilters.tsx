import { FormEvent, useState } from 'react';

export interface PropertyFilters {
  minPrice?: string;
  propertyType?: string;
}

export default function SearchFilters({ onApply }: { onApply: (filters: PropertyFilters) => void }) {
  const [minPrice, setMinPrice] = useState('');
  const [propertyType, setPropertyType] = useState('all');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply({ minPrice, propertyType });
  }

  return (
    <form aria-label="Property search filters" onSubmit={submit}>
      <label htmlFor="min-price">Min Price</label>
      <input id="min-price" name="minPrice" type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} />
      <label htmlFor="property-type">Property Type</label>
      <select id="property-type" name="propertyType" value={propertyType} onChange={(event) => setPropertyType(event.target.value)}>
        <option value="all">All</option>
        <option value="single-family">Single-family</option>
        <option value="condo">Condo</option>
        <option value="townhouse">Townhouse</option>
      </select>
      <button type="submit">Apply filters</button>
    </form>
  );
}
