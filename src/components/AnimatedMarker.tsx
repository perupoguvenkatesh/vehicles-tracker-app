import React, { useEffect, useRef } from 'react';
import { Marker, useMap } from 'react-leaflet';
import L, {type  LatLngExpression, Marker as LeafletMarker, DivIcon } from 'leaflet';
import type { LatLngTuple } from '../types/route';

// Define the component's props with strong typing
interface AnimatedMarkerProps {
    position: LatLngTuple;
    icon: DivIcon;
    duration?: number;
}

const AnimatedMarker: React.FC<AnimatedMarkerProps> = ({ position, icon, duration = 2000 }) => {
    // Specify the type for the marker reference
    const markerRef = useRef<LeafletMarker>(null);
    const map = useMap();

    useEffect(() => {
        const marker = markerRef.current;
        if (!marker || !position) return;

        const startLatLng = marker.getLatLng();
        // Ensure the position array is treated as a Leaflet LatLng object
        const endLatLng = L.latLng(position[0], position[1]);

        // Optimization: If positions are the same, don't animate
        if (startLatLng.equals(endLatLng)) return;

        // If it's the first move (initial position might be [0,0] if not set explicitly), set it instantly
        if (startLatLng.lat === 0 && startLatLng.lng === 0) {
            marker.setLatLng(endLatLng);
            return;
        }

        const startTime = performance.now();

        const animate = (currentTime: number) => {
            const elapsedTime = currentTime - startTime;
            const progress = Math.min(1, elapsedTime / duration); // 0 to 1

            // Linear interpolation of coordinates
            const lat = startLatLng.lat + (endLatLng.lat - startLatLng.lat) * progress;
            const lng = startLatLng.lng + (endLatLng.lng - startLatLng.lng) * progress;

            // Set the new interpolated position
            marker.setLatLng([lat, lng] as LatLngExpression);

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                // Ensure the marker is exactly at the final point
                marker.setLatLng(endLatLng);
            }
        };

        requestAnimationFrame(animate);

        //Pan the map to follow the vehicle
        map.panTo(endLatLng, { animate: true, duration: 1 });

    }, [position, duration, map]);

    // Marker component requires LatLngExpression, which LatLngTuple satisfies
    return <Marker ref={markerRef} position={position as LatLngExpression} icon={icon} />;
};

export default AnimatedMarker;