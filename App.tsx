import React, { useState, useEffect } from 'react';
import { Coordinates } from './types';
import MapView from './components/MapView';
import { MapPin, LocateFixed, Ruler, SquareDashedMousePointer, Calculator, ArrowRightLeft } from 'lucide-react';

// Default to Mexico City as an initial center if no geo available
const DEFAULT_COORDS: Coordinates = { lat: 19.4326, lng: -99.1332 };

const App: React.FC = () => {
  const [coords, setCoords] = useState<Coordinates>(DEFAULT_COORDS);
  const [error, setError] = useState<string | null>(null);

  // Geometry State
  const [mapMode, setMapMode] = useState<'marker' | 'polygon'>('marker');
  const [polygonPoints, setPolygonPoints] = useState<Coordinates[]>([]);
  const [calculatedArea, setCalculatedArea] = useState<number>(0);

  // Get User Location on Load
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (err) => {
          console.warn("Geolocation denied or error:", err);
        }
      );
    }
  }, []);

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (err) => {
          setError("No se pudo obtener tu ubicación actual.");
        }
      );
    }
  };

  // Helper to calculate distance between two points (Haversine formula)
  const getDistance = (p1: Coordinates, p2: Coordinates) => {
    const R = 6378137; // Earth’s mean radius in meters
    const dLat = (p2.lat - p1.lat) * Math.PI / 180;
    const dLng = (p2.lng - p1.lng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(p1.lat * Math.PI / 180) * Math.cos(p2.lat * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Format Area
  const formatArea = (sqMeters: number) => {
    if (sqMeters >= 10000) {
      return `${(sqMeters / 10000).toFixed(4)} ha`; // More precision for hectares
    }
    return `${sqMeters.toFixed(2)} m²`;
  };

  // Calculate Perimeter
  const calculatePerimeter = () => {
    if (polygonPoints.length < 2) return 0;
    let perimeter = 0;
    for (let i = 0; i < polygonPoints.length; i++) {
      // If we have 3 or more points, we close the loop (polygon), else just line distance
      if (polygonPoints.length < 3 && i === polygonPoints.length - 1) continue;
      
      const p1 = polygonPoints[i];
      const p2 = polygonPoints[(i + 1) % polygonPoints.length];
      perimeter += getDistance(p1, p2);
    }
    return perimeter;
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Header */}
      <header className="bg-emerald-800 text-white p-4 shadow-lg sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Ruler size={32} className="text-emerald-200" />
          <h1 className="text-2xl font-bold tracking-tight">GeoMeasure <span className="font-light opacity-80">Calculator</span></h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-6">
        
        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center justify-center">
            {error}
          </div>
        )}

        {/* Map Section */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
          
          {/* Map Controls Toolbar */}
          <div className="p-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
              <button
                onClick={() => setMapMode('marker')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  mapMode === 'marker' 
                    ? 'bg-emerald-100 text-emerald-800 shadow-sm' 
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <MapPin size={16} /> Ubicación
              </button>
              <button
                onClick={() => setMapMode('polygon')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  mapMode === 'polygon' 
                    ? 'bg-emerald-100 text-emerald-800 shadow-sm' 
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <SquareDashedMousePointer size={16} /> Medir Área
              </button>
            </div>

            <button 
              onClick={handleLocateMe}
              className="flex items-center gap-2 text-sm text-slate-600 bg-white hover:bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-colors"
            >
              <LocateFixed size={16} /> Mi Ubicación
            </button>
          </div>

          <div className="h-[500px] md:h-[600px]">
            <MapView 
              coords={coords} 
              setCoords={setCoords} 
              mode={mapMode}
              polygonPoints={polygonPoints}
              setPolygonPoints={setPolygonPoints}
              onAreaCalculated={setCalculatedArea}
            />
          </div>

          {/* Map Statistics Panel */}
          <div className="p-6 bg-white">
            
            {/* Polygon Statistics */}
            {mapMode === 'polygon' ? (
               <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 animate-fade-in">
                 <div className="flex items-start gap-4">
                    <div className="bg-emerald-200 p-2 rounded-lg text-emerald-800 mt-1">
                      <Calculator size={24} />
                    </div>
                    <div className="w-full">
                      <h3 className="text-emerald-900 font-bold text-lg mb-1">Medidas Geométricas</h3>
                      
                      {/* Main Stats Grid */}
                      <div className="grid grid-cols-2 gap-4 mt-3">
                        <div className="bg-white p-3 rounded-lg border border-emerald-100/50 shadow-sm">
                           <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wider">Área Total</p>
                           <p className="text-2xl font-bold text-emerald-800 mt-1">{formatArea(calculatedArea)}</p>
                        </div>
                        <div className="bg-white p-3 rounded-lg border border-emerald-100/50 shadow-sm">
                           <p className="text-xs text-emerald-600 font-semibold uppercase tracking-wider">Perímetro</p>
                           <p className="text-2xl font-bold text-emerald-800 mt-1">{calculatePerimeter().toFixed(2)} m</p>
                        </div>
                      </div>

                      {/* Side Measurements List */}
                      {polygonPoints.length > 1 && (
                        <div className="mt-4 bg-white/60 rounded-lg p-4 border border-emerald-100">
                          <h4 className="text-xs font-bold text-emerald-700 uppercase mb-3 flex items-center gap-1.5">
                            <ArrowRightLeft size={14} /> Detalle de Lados (Metros)
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                             {polygonPoints.map((p, i) => {
                                // If not closed loop (line), skip last segment if it would connect start to end
                                if (polygonPoints.length < 3 && i === polygonPoints.length - 1) return null;
                                
                                const nextP = polygonPoints[(i + 1) % polygonPoints.length];
                                const dist = getDistance(p, nextP);
                                return (
                                  <div key={i} className="flex flex-col justify-center bg-white px-3 py-2 rounded border border-emerald-100/80 shadow-sm">
                                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wide">Lado {i + 1}</span>
                                    <span className="text-sm font-medium text-slate-700">{dist.toFixed(2)} m</span>
                                  </div>
                                );
                             })}
                          </div>
                        </div>
                      )}
                      
                      {polygonPoints.length === 0 && (
                        <p className="mt-4 text-sm text-emerald-700 italic">
                          Haz clic en el mapa para comenzar a dibujar tu polígono.
                        </p>
                      )}
                    </div>
                 </div>
               </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                 <MapPin className="text-slate-300 mb-2" size={48} />
                 <h3 className="text-slate-600 font-medium">Modo Ubicación</h3>
                 <p className="text-slate-400 text-sm mt-1 max-w-xs">
                   Cambia al modo "Medir Área" arriba para trazar polígonos y calcular superficies.
                 </p>
                 <div className="mt-4 p-3 bg-white rounded border border-slate-200 shadow-sm">
                    <p className="text-xs text-slate-500 font-mono">
                      Lat: {coords.lat.toFixed(6)} <br/>
                      Lng: {coords.lng.toFixed(6)}
                    </p>
                 </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;