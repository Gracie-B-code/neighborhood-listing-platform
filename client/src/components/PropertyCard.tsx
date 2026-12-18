import { useState } from 'react';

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

const fallbackImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect fill='%23e2e8f0' width='800' height='450'/%3E%3Ctext fill='%23475569' font-family='sans-serif' font-size='24' x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle'%3EProperty Photo Unavailable%3C/text%3E%3C/svg%3E";

export default function PropertyCard({ property }: { property: Property }) {
  const [imgSrc, setImgSrc] = useState(property.imageUrl);
  const [favorite, setFavorite] = useState(false);
  const address = `${property.address.street}, ${property.address.city}, ${property.address.state} ${property.address.zipCode}`;

  return (
    <article style={{ border: '1px solid #ccc', borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ aspectRatio: '16 / 9', overflow: 'hidden', background: '#e2e8f0' }}>
        <img
          src={imgSrc}
          alt={property.imageAlt}
          onError={() => setImgSrc(fallbackImage)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          loading="lazy"
        />
      </div>
      <div style={{ padding: 16 }}>
        <h3>{property.title}</h3>
        <address>{address}</address>
        <p>${property.price.toLocaleString()}</p>
        <ul aria-label="Property facts">
          <li>{property.bedrooms} beds</li>
          <li>{property.bathrooms} baths</li>
          <li>{property.squareFeet.toLocaleString()} sqft</li>
        </ul>
        <button
          type="button"
          aria-pressed={favorite}
          aria-label={`${favorite ? 'Remove' : 'Save'} ${property.address.street} ${favorite ? 'from' : 'to'} favorites`}
          onClick={() => setFavorite((value) => !value)}
        >
          {favorite ? 'Saved' : 'Save'} favorite
        </button>
      </div>
    </article>
  );
}
