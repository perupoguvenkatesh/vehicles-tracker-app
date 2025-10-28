import type { RoutePoint } from '../types/route';

/**
 * Calculates the distance between two coordinates in Kilometers (Simplified Planar Approximation).
 * @param {number} lat1 - Latitude of the first point.
 * @param {number} lon1 - Longitude of the first point.
 * @param {number} lat2 - Latitude of the second point.
 * @param {number} lon2 - Longitude of the second point.
 * @returns {number} Distance in Kilometers.
 */
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const dLat = lat2 - lat1;
    const dLon = lon2 - lon1;
    // Simplified planar approximation based on the reference (1 degree lat ≈ 111.32 km)
    return Math.sqrt(dLat * dLat + dLon * dLon) * 111.32;
}

/**
 * Calculates the speed (km/h) between the current point and the previous point.
 * @param {number} currentIndex - The current index in the routeData array.
 * @param {RoutePoint[]} routeData - The array of route points.
 * @returns {string} The speed in km/h, formatted to two decimal places, or '0.00' / 'N/A'.
 */
export function calculateSpeedKmH(currentIndex: number, routeData: RoutePoint[]): string {
    if (currentIndex === 0 || routeData.length <= 1 || currentIndex >= routeData.length) return '0.00';

    const currPoint = routeData[currentIndex];
    const prevPoint = routeData[currentIndex - 1];

    if (!prevPoint || !currPoint) return '0.00';

    const distanceKm = calculateDistanceKm(
        prevPoint.lat, prevPoint.lng,
        currPoint.lat, currPoint.lng
    );

    // Calculate time difference in milliseconds
    const timeDeltaMs = new Date(currPoint.timestamp).getTime() - new Date(prevPoint.timestamp).getTime();
    
    // Convert ms to hours
    const timeDeltaHours = timeDeltaMs / (1000 * 60 * 60);

    if (timeDeltaHours <= 0) return 'N/A';

    const speed = distanceKm / timeDeltaHours; // Speed in km/h
    return speed.toFixed(2);
}