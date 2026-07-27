import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Circle, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { BarterItem } from '../services/mockData';

// Custom component to handle map centering programmatically
const RecenterMap: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 14); // Set zoom level 14
  }, [center, map]);
  return null;
};

interface MapViewProps {
  currentLocation: { lat: number; lng: number; name: string };
  radiusKm: number;
  items: BarterItem[];
  onSelectProduct: (item: BarterItem) => void;
}

export const MapView: React.FC<MapViewProps> = ({
  currentLocation,
  radiusKm,
  items,
  onSelectProduct,
}) => {
  const centerCoordinate: [number, number] = [currentLocation.lat, currentLocation.lng];

  // Define custom Leaflet div icon for User Location
  const userIcon = L.divIcon({
    className: 'leaflet-user-marker',
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center;">
        <div style="position: absolute; width: 24px; height: 24px; background: rgba(20, 184, 166, 0.4); border-radius: 50%; animation: pulseGlow 2s infinite;"></div>
        <div style="position: absolute; width: 12px; height: 12px; background: var(--accent-teal); border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 6px rgba(0,0,0,0.3);"></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  // Define custom icon for product markers based on category color coding
  const getItemIcon = (category: string) => {
    let color = 'var(--accent-purple)';
    if (category === 'Textbooks') color = 'var(--accent-indigo)';
    if (category === 'Tools') color = 'var(--accent-amber)';
    if (category === 'Services') color = 'var(--accent-teal)';
    if (category === 'Bicycles') color = 'var(--accent-rose)';

    return L.divIcon({
      className: 'leaflet-item-marker',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center;">
          <div style="
            width: 14px; 
            height: 14px; 
            background: ${color}; 
            border: 2px solid #fff; 
            border-radius: 50%; 
            box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
            transition: all 0.2s ease-in-out;
          "></div>
        </div>
      `,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  };

  return (
    <div className="map-panel">
      {/* Absolute overlay elements for premium visual appeal */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '50px',
        zIndex: 1000,
        pointerEvents: 'none'
      }}>
        <div className="glass-panel" style={{
          padding: '0.5rem 1rem',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.8rem',
          color: '#fff',
          fontWeight: '500',
          boxShadow: 'var(--shadow-premium)'
        }}>
          <span style={{ display: 'inline-block', width: '8px', height: '8px', background: 'var(--accent-teal)', borderRadius: '50%' }}></span>
          Coimbatore Smart Map Grid
        </div>
      </div>

      <div className="map-container-wrapper">
        <MapContainer
          center={centerCoordinate}
          zoom={14}
          zoomControl={true}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Map Tiles from CartoDB (dark matter look) */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />

          <RecenterMap center={centerCoordinate} />

          {/* User Geofence Boundary Circle */}
          <Circle
            center={centerCoordinate}
            radius={radiusKm * 1000} // meters
            pathOptions={{
              color: 'var(--accent-indigo)',
              fillColor: 'var(--accent-indigo)',
              fillOpacity: 0.08,
              weight: 1.5,
              dashArray: '5, 5'
            }}
          />

          {/* User current location pin */}
          <Marker position={centerCoordinate} icon={userIcon}>
            <Popup>
              <div style={{ fontSize: '0.8rem' }}>
                <strong>You are here</strong>
                <br />
                {currentLocation.name}
              </div>
            </Popup>
          </Marker>

          {/* Product Items pins */}
          {items.map((item) => (
            <Marker
              key={item.id}
              position={[item.lat, item.lng]}
              icon={getItemIcon(item.category)}
            >
              <Popup>
                <div style={{ fontSize: '0.8rem', minWidth: '150px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{
                      background: 'rgba(255,255,255,0.1)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '0.65rem',
                      color: 'var(--color-text-secondary)',
                      fontWeight: 600
                    }}>{item.category}</span>
                    <strong style={{ color: 'var(--accent-amber)' }}>${item.estimatedValue}</strong>
                  </div>
                  
                  <h4 style={{ margin: '4px 0', fontSize: '0.85rem', color: '#fff' }}>{item.title}</h4>
                  <p style={{ margin: '4px 0', fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.description}
                  </p>
                  {item.meetupAddress && (
                    <p style={{ margin: '6px 0 2px 0', fontSize: '0.7rem', color: '#99f6e4', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      📍 <em>Meetup: {item.meetupAddress}</em>
                    </p>
                  )}
                  
                  <div style={{ marginTop: '8px', display: 'flex', gap: '4px', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>By {item.ownerName}</span>
                    <button
                      onClick={() => onSelectProduct(item)}
                      style={{
                        background: 'var(--gradient-brand)',
                        border: 'none',
                        color: 'white',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      View Swap
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};
