import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { buscarFotoDestino } from "../data/placePhotoApi";

type DestinationPhotoProps = {
  destination: string;
};

const photoCache = new Map<string, string | null>();
const inFlightCache = new Map<string, Promise<string | null>>();

const DEFAULT_TRAVEL_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80";

function normalizeDestination(destination: string) {
  return String(destination || "").trim().toLowerCase();
}

async function getDestinationPhoto(destination: string, forceRefresh = false) {
  const cacheKey = normalizeDestination(destination);

  if (!cacheKey) {
    return null;
  }

  if (forceRefresh) {
    photoCache.delete(cacheKey);
  }

  if (photoCache.has(cacheKey)) {
    return photoCache.get(cacheKey) ?? null;
  }

  const currentRequest = inFlightCache.get(cacheKey);
  if (currentRequest) {
    return currentRequest;
  }

  const request = buscarFotoDestino(destination)
    .then((photoUrl) => {
      if (photoUrl) {
        photoCache.set(cacheKey, photoUrl);
      }
      inFlightCache.delete(cacheKey);
      return photoUrl;
    })
    .catch((error) => {
      inFlightCache.delete(cacheKey);
      throw error;
    });

  inFlightCache.set(cacheKey, request);
  return request;
}

export default function DestinationPhoto({ destination }: DestinationPhotoProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);

  const hasDestination = useMemo(() => normalizeDestination(destination).length > 0, [destination]);

  useEffect(() => {
    let active = true;

    async function loadPhoto() {
      if (!hasDestination) {
        setPhotoUrl(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const photo = await getDestinationPhoto(destination, refreshCount > 0);
        if (active) {
          if (photo) {
            setPhotoUrl(photo);
          } else if (refreshCount === 0) {
            setPhotoUrl(null);
          }
        }
      } catch {
        // Keep the current image or the default image when the lookup fails.
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadPhoto();

    return () => {
      active = false;
    };
  }, [destination, hasDestination, refreshCount]);

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
      <div className="relative">
        {loading && !photoUrl ? (
          <div className="h-56 w-full animate-pulse bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100" />
        ) : (
          <img
            src={photoUrl || DEFAULT_TRAVEL_IMAGE}
            alt={destination ? `Foto de ${destination}` : "Foto de destino"}
            className="h-56 w-full object-cover"
            loading="lazy"
          />
        )}
        <button
          type="button"
          onClick={() => setRefreshCount((count) => count + 1)}
          disabled={loading || !hasDestination}
          aria-label={`Atualizar foto de ${destination}`}
          title="Atualizar foto"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-white/75 transition hover:bg-black/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>
    </div>
  );
}
