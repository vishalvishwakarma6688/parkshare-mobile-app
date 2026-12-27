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
        setError('Location permission denied. Please allow location access in settings.');
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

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
          // Deduplicate adjacent labels (Android often repeats name & street)
          address = Array.from(new Set(parts)).join(', ');
          city = place.city || place.subregion || undefined;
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
