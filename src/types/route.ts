// Define the structure of the data as it comes from the JSON file
export interface RawRoutePoint {
    latitude: number;
    longitude: number;
    timestamp: string;
}

// Define the structure of the data after it's processed for use in the app
export interface RoutePoint {
    lat: number;
    lng: number;
    timestamp: string;
}

// The data structure used by Leaflet for coordinates: [lat, lng]
export type LatLngTuple = [number, number];