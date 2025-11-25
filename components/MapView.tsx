import React, { useEffect, useRef } from 'react';
import { Coordinates } from '../types';
import { Trash2, RotateCcw, MousePointerClick } from 'lucide-react';

// We need to declare L (Leaflet) as it's loaded via CDN in index.html
declare const L: any;

interface MapViewProps {
  coords: Coordinates;
  setCoords: (coords: Coordinates) => void;
  mode: 'marker' | 'polygon';
  polygonPoints: Coordinates[];
  setPolygonPoints: (points: Coordinates[]) => void;
  onAreaCalculated: (areaSqMeters: number) => void;
}

const MapView: React.FC<MapViewProps> = ({ 
  coords, 
  setCoords, 
  mode, 
  polygonPoints, 
  setPolygonPoints,
  onAreaCalculated 
}) => {
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<any>(null);
  const polygonLayerRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const labelsLayerRef = useRef<any>(null);

  // Helper: Convert degrees to radians
  const toRad = (value: number) => (value * Math.PI) / 180;

  // Calculate Geodesic Area (Spherical Earth)
  const calculateArea = (points: Coordinates[]) => {
    if (points.length < 3) return 0;
    
    const R = 6378137; // Earth radius in meters
    let area = 0;
    
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      
      area += (toRad(p2.lng) - toRad(p1.lng)) * 
              (2 + Math.sin(toRad(p1.lat)) + Math.sin(toRad(p2.lat)));
    }
    
    area = (area * R * R) / 2.0;
    return Math.abs(area); // Return absolute value in sq meters
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialLat = coords.lat || -34.6037; 
    const initialLng = coords.lng || -58.3816;

    mapRef.current = L.map(mapContainerRef.current).setView([initialLat, initialLng], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(mapRef.current);

    // Create layers
    polygonLayerRef.current = L.layerGroup().addTo(mapRef.current);
    markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
    labelsLayerRef.current = L.layerGroup().addTo(mapRef.current);

    // Map Click Handler
    mapRef.current.on('click', (e: any) => {
       handleMapClickRef.current(e);
    });

  }, []); // Run once

  // Mutable ref to hold the current click handler function to avoid stale closures
  const handleMapClickRef = useRef<(e: any) => void>(() => {});

  useEffect(() => {
    handleMapClickRef.current = (e: any) => {
      const { lat, lng } = e.latlng;

      if (mode === 'marker') {
        setCoords({ lat, lng });
      } else {
        // Polygon Mode
        const newPoints = [...polygonPoints, { lat, lng }];
        setPolygonPoints(newPoints);
      }
    };
  }, [mode, coords, polygonPoints, setCoords, setPolygonPoints]);


  // Effect: Handle Marker Mode Visualization
  useEffect(() => {
    if (!mapRef.current) return;

    if (mode === 'marker') {
      // Clear polygon layers
      if (polygonLayerRef.current) polygonLayerRef.current.clearLayers();
      if (markersLayerRef.current) markersLayerRef.current.clearLayers();
      if (labelsLayerRef.current) labelsLayerRef.current.clearLayers();

      const { lat, lng } = coords;
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        markerRef.current.setOpacity(1);
      } else {
        markerRef.current = L.marker([lat, lng]).addTo(mapRef.current);
      }
      // Only pan if it's a significant move or initial load
      // mapRef.current.panTo([lat, lng]); 
    } else {
      // In polygon mode, hide the main location marker
      if (markerRef.current) markerRef.current.setOpacity(0);
    }
  }, [coords, mode]);


  // Effect: Handle Polygon Mode Visualization
  useEffect(() => {
    if (!mapRef.current || mode !== 'polygon') return;

    const polyLayer = polygonLayerRef.current;
    const markerLayer = markersLayerRef.current;
    const labelsLayer = labelsLayerRef.current;

    polyLayer.clearLayers();
    markerLayer.clearLayers();
    labelsLayer.clearLayers();

    // Draw Points and Vertices
    const latLngs = polygonPoints.map(p => [p.lat, p.lng]);

    polygonPoints.forEach((p, idx) => {
      const smallMarker = L.circleMarker([p.lat, p.lng], {
        radius: 5,
        fillColor: "#10b981", // Emerald 500
        color: "#fff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.8
      });
      smallMarker.bindTooltip(`P${idx + 1}`, { offset: [0, -5], direction: "top" });
      markerLayer.addLayer(smallMarker);
    });

    // Draw Polygon shape
    if (polygonPoints.length > 0) {
      const poly = L.polygon(latLngs, {
        color: '#059669', // Emerald 600
        fillColor: '#34d399', // Emerald 400
        fillOpacity: 0.3,
        weight: 3,
        dashArray: polygonPoints.length < 3 ? '5, 10' : undefined // Dashed line if not closed
      });
      polyLayer.addLayer(poly);
    }

    // Draw Distance Labels
    if (polygonPoints.length > 1) {
      polygonPoints.forEach((p1, i) => {
        // Do not close the loop visually with a label if only 2 points (it's just a line)
        // But if >= 3 points, we assume closed polygon, so we show distance for last segment.
        if (polygonPoints.length === 2 && i === 1) return;

        const p2 = polygonPoints[(i + 1) % polygonPoints.length];
        
        // Calculate distance
        const dist = L.latLng(p1.lat, p1.lng).distanceTo(L.latLng(p2.lat, p2.lng));
        
        // Calculate midpoint
        const midLat = (p1.lat + p2.lat) / 2;
        const midLng = (p1.lng + p2.lng) / 2;
        
        // Create custom label icon
        const labelIcon = L.divIcon({
          className: '!bg-transparent', // Reset Leaflet default
          html: `<div class="bg-white/90 backdrop-blur-[2px] px-1.5 py-0.5 rounded border border-slate-300 shadow-sm text-[10px] font-bold text-slate-700 whitespace-nowrap transform -translate-x-1/2 -translate-y-1/2">${dist.toFixed(1)}m</div>`,
          iconSize: [0, 0] // Size managed by CSS/HTML content
        });

        L.marker([midLat, midLng], { icon: labelIcon, interactive: false }).addTo(labelsLayer);
      });
    }

    // Calculate Area
    const area = calculateArea(polygonPoints);
    onAreaCalculated(area);

  }, [polygonPoints, mode]);

  // Handle Resize
  useEffect(() => {
      const timer = setTimeout(() => {
          mapRef.current?.invalidateSize();
      }, 100);
      return () => clearTimeout(timer);
  });

  const removeLastPoint = () => {
    if (polygonPoints.length > 0) {
      setPolygonPoints(polygonPoints.slice(0, -1));
    }
  };

  const clearPolygon = () => {
    setPolygonPoints([]);
    onAreaCalculated(0);
  };

  return (
    <div className="relative w-full h-full min-h-[400px] rounded-xl overflow-hidden shadow-inner border border-slate-200 group">
      <div ref={mapContainerRef} className="absolute inset-0 z-0" />
      
      {/* Map Controls */}
      <div className="absolute bottom-4 right-4 z-[400] flex flex-col gap-2 items-end">
        {mode === 'polygon' && (
           <div className="flex gap-2 mb-2">
             <button 
               onClick={removeLastPoint}
               className="bg-white hover:bg-slate-50 text-slate-700 p-2 rounded-lg shadow-md border border-slate-200 transition-colors"
               title="Deshacer último punto"
             >
               <RotateCcw size={18} />
             </button>
             <button 
               onClick={clearPolygon}
               className="bg-white hover:bg-red-50 text-red-600 p-2 rounded-lg shadow-md border border-slate-200 transition-colors"
               title="Borrar todo"
             >
               <Trash2 size={18} />
             </button>
           </div>
        )}
        
        <div className="bg-white/95 backdrop-blur px-3 py-1.5 rounded-md text-xs font-mono shadow-md border border-slate-200 text-slate-600">
          {mode === 'marker' ? (
            <span>Lat: {coords.lat.toFixed(5)}, Lng: {coords.lng.toFixed(5)}</span>
          ) : (
            <span>Puntos: {polygonPoints.length} | Lat/Lng Cursor</span>
          )}
        </div>
      </div>

      {mode === 'polygon' && polygonPoints.length === 0 && (
         <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[400] bg-emerald-900/80 text-white px-4 py-2 rounded-full pointer-events-none backdrop-blur-sm flex items-center gap-2 animate-bounce">
            <MousePointerClick size={16} />
            <span className="text-sm font-medium">Haz clic en el mapa para marcar puntos</span>
         </div>
      )}
    </div>
  );
};

export default MapView;