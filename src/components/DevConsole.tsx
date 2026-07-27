import React from 'react';
import { Compass, Key, ListFilter, Activity, RefreshCw } from 'lucide-react';
import { COIMBATORE_LOCATIONS, LocationPreset } from '../services/mockData';

interface DevConsoleProps {
  currentLocation: { lat: number; lng: number; name: string };
  onLocationChange: (loc: LocationPreset) => void;
  radiusKm: number;
  onRadiusChange: (radius: number) => void;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  logs: { time: string; text: string; type: 'geo' | 'ai' | 'trade' | 'sys' }[];
  onClearLogs: () => void;
}

export const DevConsole: React.FC<DevConsoleProps> = ({
  currentLocation,
  onLocationChange,
  radiusKm,
  onRadiusChange,
  apiKey,
  onApiKeyChange,
  logs,
  onClearLogs,
}) => {
  return (
    <div className="dev-console">
      {/* Title */}
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: '#fff', marginBottom: '0.25rem' }}>
          🔄 Barter DevCenter
        </h2>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
          Hyper-local simulation & AI monitoring panel
        </p>
      </div>

      {/* Geolocation Mock Simulator */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-teal)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Compass size={16} /> GPS Location Simulator
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {COIMBATORE_LOCATIONS.map((loc) => {
            const isActive = currentLocation.name === loc.name;
            return (
              <button
                key={loc.name}
                onClick={() => onLocationChange(loc)}
                className="btn-secondary"
                style={{
                  justifyContent: 'flex-start',
                  fontSize: '0.75rem',
                  padding: '0.5rem 0.75rem',
                  borderColor: isActive ? 'var(--accent-teal)' : 'var(--border-glass)',
                  background: isActive ? 'rgba(20, 184, 166, 0.1)' : 'var(--bg-tertiary)',
                  color: isActive ? '#fff' : 'var(--color-text-secondary)',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 'bold' }}>{loc.name}</div>
                  <div style={{ fontSize: '0.65rem', opacity: 0.7 }}>{loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Geofence Radius Selector */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-indigo)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ListFilter size={16} /> Geofence Range
        </h3>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <input
            type="range"
            min="0.2"
            max="8.0"
            step="0.1"
            value={radiusKm}
            onChange={(e) => onRadiusChange(parseFloat(e.target.value))}
            style={{ flexGrow: 1, accentColor: 'var(--accent-indigo)' }}
          />
          <span style={{ fontSize: '0.9rem', fontWeight: 'bold', minWidth: '50px', textAlign: 'right' }}>
            {radiusKm} km
          </span>
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.7rem', marginTop: '-0.25rem' }}>
          Adjust the radius circle on the map to filter products instantly.
        </p>
      </div>

      {/* OpenAI Config */}
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Key size={16} /> OpenAI API Keys
        </h3>
        
        <input
          type="password"
          className="input-field"
          placeholder="sk-proj-... (Optional)"
          value={apiKey}
          onChange={(e) => onApiKeyChange(e.target.value)}
          style={{ fontSize: '0.8rem' }}
        />
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.7rem', marginTop: '-0.25rem', lineHeight: '1.3' }}>
          {apiKey ? (
            <span style={{ color: 'var(--accent-teal)' }}>✓ Actual OpenAI engine active (GPT-4o-mini).</span>
          ) : (
            <span>Running in Local Heuristic AI Mock mode. Enter key to make real calls.</span>
          )}
        </p>
      </div>

      {/* Real-time Logs Console */}
      <div className="glass-panel" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: '200px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--color-text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Activity size={16} /> Real-Time AI & Geofence Logs
          </h3>
          <button 
            onClick={onClearLogs}
            style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
            title="Clear logs"
          >
            <RefreshCw size={12} />
          </button>
        </div>

        <div className="log-list" style={{ flexGrow: 1 }}>
          {logs.length === 0 ? (
            <div style={{ color: 'var(--color-text-muted)', fontStyle: 'italic', padding: '1rem', textAlign: 'center' }}>
              No system logs recorded yet...
            </div>
          ) : (
            logs.map((log, index) => (
              <div key={index} className="log-item">
                <span className="log-time">[{log.time}]</span>
                <span className={`log-type-${log.type}`}>
                  {log.type === 'geo' && '📡 [GEOFENCE] '}
                  {log.type === 'ai' && '🤖 [LLM-AI] '}
                  {log.type === 'trade' && '🤝 [TRADE] '}
                  {log.type === 'sys' && '⚙️ [SYSTEM] '}
                </span>
                <span style={{ color: '#e5e7eb' }}>{log.text}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
