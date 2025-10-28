import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Polyline } from 'react-leaflet';
import L, {type LatLngExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css'; // Import Leaflet CSS
import { calculateSpeedKmH } from './utils/speedUtils';
import AnimatedMarker from './components/AnimatedMarker';
import type { RoutePoint, RawRoutePoint, LatLngTuple } from './types/route';

// --- Configuration Constants ---
const INITIAL_CENTER: LatLngTuple = [17.385044, 78.486671];
const SIMULATION_INTERVAL_MS = 2000;

// Define the custom vehicle icon once
const vehicleIcon: L.DivIcon = L.divIcon({
    className: 'text-2xl',
    html: '<span class="text-red-600">🚗</span>',
    iconSize: [24, 24]
});

const VehicleMap: React.FC = () => {
    // --- State Management ---
    const [routeData, setRouteData] = useState<RoutePoint[]>([]);
    const [currentIndex, setCurrentIndex] = useState<number>(0);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);
    // Specify the return type of setInterval for the ref
    const intervalRef = useRef<number | null>(null);

    // --- Data Fetching ---
    useEffect(() => {
        const loadData = async () => {
            try {
                const response = await fetch('/dummy-route.json');
                const rawData: RawRoutePoint[] = await response.json();

                // Transform raw data to RoutePoint interface
                const processedData: RoutePoint[] = rawData.map(p => ({
                    lat: p.latitude,
                    lng: p.longitude,
                    timestamp: p.timestamp
                }));

                setRouteData(processedData);
            } catch (error) {
                console.error("Error loading route data:", error);
            }
        };
        loadData();
    }, []);

    // --- Simulation Logic---
    useEffect(() => {
        const routeLength = routeData.length;
        const isSimulationRunning = isPlaying && routeLength > 0 && currentIndex < routeLength - 1;

        if (isSimulationRunning) {
            // TypeScript requires using window.setInterval to get a number back for clearing
            intervalRef.current = window.setInterval(() => {
                setCurrentIndex(prevIndex => prevIndex + 1);
            }, SIMULATION_INTERVAL_MS);
        } else {
            if (intervalRef.current !== null) {
                window.clearInterval(intervalRef.current);
            }
        }

        // Cleanup function
        return () => {
            if (intervalRef.current !== null) {
                window.clearInterval(intervalRef.current);
            }
        };
    }, [isPlaying, currentIndex, routeData]);

    // --- Derived State and Handlers ---

    // Safely get the current position or a fallback
    const currentPosition: RoutePoint = routeData[currentIndex] || routeData[0] || { 
        lat: INITIAL_CENTER[0], 
        lng: INITIAL_CENTER[1], 
        timestamp: 'N/A' 
    };
    
    // Coordinates for the full route polyline
    const fullRouteCoords: LatLngTuple[] = useMemo(() => 
        routeData.map(p => [p.lat, p.lng]), 
    [routeData]);

    // Coordinates for the traveled route polyline 
    const traveledRouteCoords: LatLngTuple[] = useMemo(() => 
        routeData.slice(0, currentIndex + 1).map(p => [p.lat, p.lng]), 
    [routeData, currentIndex]);
    
    // Handlers (using useCallback for performance)
    const togglePlay = useCallback(() => {
        // If at the end, reset and start over
        if (currentIndex >= routeData.length - 1) {
            setCurrentIndex(0);
            setIsPlaying(true);
        } else {
            setIsPlaying(prev => !prev);
        }
    }, [currentIndex, routeData.length]);

    const resetSimulation = useCallback(() => {
        setIsPlaying(false);
        setCurrentIndex(0);
    }, []);


    // --- Rendering... ---

    return (
        <div className="h-screen w-full relative">
            <h1 className="sr-only">Vehicle Tracker Simulation</h1>
            <MapContainer
                center={INITIAL_CENTER as LatLngExpression}
                zoom={15}
                scrollWheelZoom={true}
                className="h-full w-full z-0"
                
            >
                {/* Tile Layer*/}
                <TileLayer
                    attribution='&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {/* Draw the entire planned route path */}
                {routeData.length > 0 && (
                    <Polyline
                        pathOptions={{ color: 'blue', weight: 3, opacity: 0.5, dashArray: '10, 10' }}
                        positions={fullRouteCoords as LatLngExpression[]}
                    />
                )}

                {/* Show the traveled route  */}
                {traveledRouteCoords.length > 0 && (
                    <Polyline
                        pathOptions={{ color: 'red', weight: 5, opacity: 0.8 }}
                        positions={traveledRouteCoords as LatLngExpression[]}
                    />
                )}

                {/* Show the current vehicle marker - Using Animated Marker */}
                <AnimatedMarker
                    position={[currentPosition.lat, currentPosition.lng]}
                    icon={vehicleIcon}
                    duration={SIMULATION_INTERVAL_MS}
                />
            </MapContainer>

            {/* UI Controls and Metadata Display */}
            <div className="absolute top-4 right-4 z-[1000] p-4 bg-white shadow-2xl rounded-xl w-full max-w-xs md:max-w-sm">
                <h2 className="text-xl font-extrabold mb-4 text-gray-800">Vehicle Status</h2>
                <div className="space-y-2 text-sm md:text-base">
                    <p className="flex justify-between items-center">
                        <span className="font-semibold text-gray-600">Coordinate:</span>
                        <span className="font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                            {currentPosition.lat?.toFixed(6)}, {currentPosition.lng?.toFixed(6)}
                        </span>
                    </p>
                    <p className="flex justify-between items-center">
                        <span className="font-semibold text-gray-600">Timestamp:</span>
                        <span className="font-mono text-gray-700">
                            {currentPosition.timestamp !== 'N/A'
                                ? new Date(currentPosition.timestamp).toLocaleTimeString()
                                : 'N/A'}
                        </span>
                    </p>
                    <p className="flex justify-between items-center">
                        <span className="font-semibold text-gray-600">Speed:</span>
                        <span className="font-mono text-green-700">
                            {calculateSpeedKmH(currentIndex, routeData)} km/h
                        </span>
                    </p>
                    <p className="flex justify-between items-center">
                        <span className="font-semibold text-gray-600">Route Progress:</span>
                        <span className="font-mono text-purple-700">
                            {currentIndex + 1} / {routeData.length}
                        </span>
                    </p>
                </div>

                <div className="mt-6 flex gap-3">
                    <button
                        onClick={togglePlay}
                        className={`flex-1 px-4 py-3 text-white font-bold rounded-lg transition-all shadow-md hover:shadow-lg ${
                            isPlaying ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
                        }`}
                        disabled={routeData.length === 0}
                    >
                        {currentIndex >= routeData.length - 1 ? 'Replay' : (isPlaying ? 'Pause' : 'Play')}
                    </button>
                    <button
                        onClick={resetSimulation}
                        className="px-4 py-3 bg-gray-200 text-gray-800 font-bold rounded-lg hover:bg-gray-300 transition shadow-md"
                        disabled={routeData.length === 0}
                    >
                        Reset
                    </button>
                </div>
            </div>
        </div>
    );
}

export default VehicleMap;