import * as Location from 'expo-location';
import { useCallback, useState } from 'react';

export interface ResolvedLocation {
  lat: number;
  lng: number;
  address?: string;
  city?: string;
  pincode?: string;
}

export const useCurrentLocation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<ResolvedLocation | null>(null);

  const fetchLocation = useCallback(async (): Promise<ResolvedLocation | null> => {
    setLoading(true);
    setError(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied. Tap to enable location access.');
        return null;
      }

      // Check last known position first for an instant fix on Android/iOS indoors
      let position = await Location.getLastKnownPositionAsync({
        maxAge: 5 * 60 * 1000,
      }).catch(() => null);

      try {
        const fresh = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        position = fresh;
      } catch {
        // Keep last known position if fresh GPS fix timed out
      }

      if (!position) {
        setError('Unable to fetch GPS location. Make sure Location/GPS is turned on.');
        return null;
      }

      const lat = Number(position.coords.latitude.toFixed(6));
      const lng = Number(position.coords.longitude.toFixed(6));

      let address: string | undefined;
      let city: string | undefined;
      let pincode: string | undefined;

      try {
        const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (place) {
          const parts = [place.name, place.street, place.district, place.subregion].filter(
            (part): part is string => Boolean(part && part.trim())
          );
          address = Array.from(new Set(parts)).join(', ');
          const cityPart = place.city || place.subregion || place.region || undefined;
          const areaPart = place.district || place.name || undefined;
          city =
            cityPart && areaPart && areaPart.toLowerCase() !== cityPart.toLowerCase()
              ? `${cityPart} • ${areaPart}`
              : cityPart || areaPart;
          pincode = place.postalCode && /^\d{6}$/.test(place.postalCode) ? place.postalCode : undefined;
        }
      } catch {
        // Reverse geocoding can fail offline; coordinates are still valid
      }

      const resolved: ResolvedLocation = { lat, lng, address, city, pincode };
      setLocation(resolved);
      return resolved;
    } catch {
      setError('Unable to fetch GPS location. Make sure location services are enabled.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    location,
    loading,
    error,
    fetchLocation,
  };
};
