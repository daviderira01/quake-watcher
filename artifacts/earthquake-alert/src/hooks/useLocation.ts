import { useState, useEffect } from "react";

interface UserLocation {
  lat: number;
  lng: number;
  accuracy: number;
}

interface LocationState {
  location: UserLocation | null;
  error: string | null;
  loading: boolean;
  requested: boolean;
}

export function useUserLocation() {
  const [state, setState] = useState<LocationState>({
    location: null,
    error: null,
    loading: false,
    requested: false,
  });

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setState((s) => ({
        ...s,
        error: "Geolocation is not supported by your browser",
        requested: true,
      }));
      return;
    }

    setState((s) => ({ ...s, loading: true, requested: true }));

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          location: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          },
          error: null,
          loading: false,
          requested: true,
        });
      },
      (err) => {
        setState({
          location: null,
          error: err.message,
          loading: false,
          requested: true,
        });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  useEffect(() => {
    requestLocation();
  }, []);

  return { ...state, requestLocation };
}
