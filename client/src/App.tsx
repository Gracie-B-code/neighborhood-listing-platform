import { useEffect, useState } from 'react';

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

  useEffect(() => {
    fetch(`${apiBase}/properties`).then((response) => response.json()).then(setProperties);
    fetch(`${apiBase}/sponsors`).then((response) => response.json()).then(setSponsor);
  }, []);

  return (
    <main style={{ fontFamily: 'sans-serif', maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <h1>Real Estate Platform</h1>
      {sponsor && (
        <aside style={{ border: '1px solid #ccc', padding: 16, marginBottom: 24 }}>
          <img src={sponsor.logoUrl} alt={sponsor.logoAlt} width={60} />
          <strong>{sponsor.businessName}</strong>
          <p>{sponsor.headline}</p>
          <a href={sponsor.targetUrl}>{sponsor.ctaText}</a>
        </aside>
      )}
      <section style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        {properties.map((property) => (
          <article key={property.id} style={{ border: '1px solid #ccc', padding: 16 }}>
            <img src={property.imageUrl} alt={property.imageAlt} style={{ width: '100%', height: 180, objectFit: 'cover' }} />
            <h2>{property.title}</h2>
            <p>{property.address.street}, {property.address.city}, {property.address.state} {property.address.zipCode}</p>
            <p>${property.price.toLocaleString()}</p>
            <p>{property.bedrooms} beds · {property.bathrooms} baths · {property.squareFeet} sq ft</p>
          </article>
        ))}
      </section>
    </main>
  );
}
