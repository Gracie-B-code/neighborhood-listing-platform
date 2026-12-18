import { useEffect, useState } from 'react';
import PropertyCard from './components/PropertyCard';
import SearchFilters, { PropertyFilters } from './components/SearchFilters';

interface Property {
  id: string;
  title: string;
  address: { street: string; city: string; state: string; zipCode: string };
  price: number;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  imageUrl: string;
  imageAlt: string;
  propertyType: string;
}

interface Sponsor {
  businessName: string;
  headline: string;
  ctaText: string;
  targetUrl: string;
  logoUrl: string;
  logoAlt: string;
}

const apiBase = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api';

export default function App() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState<PropertyFilters>({});

  const fetchProperties = async (nextFilters: PropertyFilters = filters) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (nextFilters.minPrice) params.set('minPrice', nextFilters.minPrice);
      if (nextFilters.propertyType && nextFilters.propertyType !== 'all') params.set('propertyType', nextFilters.propertyType);
      const query = params.toString();
      const res = await fetch(`${apiBase}/properties${query ? `?${query}` : ''}`);
      if (!res.ok) throw new Error(`Server responded with status ${res.status}`);
      setProperties(await res.json());
    } catch {
      setError('Unable to load property listings right now. Our database may be temporarily offline.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchProperties({});
    fetch(`${apiBase}/sponsors`).then((response) => response.json()).then(setSponsor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main id="main-content" style={{ fontFamily: 'sans-serif', maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <h1>Featured Real Estate</h1>
      {error && (
        <div role="alert" aria-live="assertive" style={{ margin: '24px 0', border: '2px solid #b91c1c', background: '#fee2e2', color: '#7f1d1d', padding: 16 }}>
          <h2>Service Temporarily Unavailable</h2>
          <p>{error}</p>
          <button type="button" onClick={() => void fetchProperties(filters)}>Retry Connection</button>
        </div>
      )}
      <section aria-label="Property search filters">
        <SearchFilters onApply={(nextFilters) => {
          setFilters(nextFilters);
          void fetchProperties(nextFilters);
        }} />
      </section>
      {sponsor && (
        <aside aria-label="Sponsored Content" style={{ border: '1px solid #ccc', padding: 16, marginBottom: 24 }}>
          <strong>Sponsored</strong>
          <img src={sponsor.logoUrl} alt={sponsor.logoAlt} width={60} />
          <strong>{sponsor.businessName}</strong>
          <p>{sponsor.headline}</p>
          <a href={sponsor.targetUrl} target="_blank" rel="noreferrer">{sponsor.ctaText}: {sponsor.businessName} (opens in a new tab)</a>
        </aside>
      )}
      {isLoading && <p role="status">Loading properties...</p>}
      <section style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {properties.map((property) => <PropertyCard key={property.id} property={property} />)}
      </section>
    </main>
  );
}
