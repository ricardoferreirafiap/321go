import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Link2, RefreshCw, Upload } from "lucide-react";
import { buscarFotoDestino } from "../data/placePhotoApi";

type DestinationPhotoProps = {
  destination: string;
  selectedPhoto?: string | null;
  onPhotoChange: (photo: string) => Promise<void>;
};

const photoCache = new Map<string, string | null>();
const inFlightCache = new Map<string, Promise<string | null>>();

const DEFAULT_TRAVEL_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80";
const MAX_STORED_PHOTO_LENGTH = 3_500_000;

function normalizeDestination(destination: string) {
  return String(destination || "").trim().toLowerCase();
}

async function getDestinationPhoto(destination: string, forceRefresh = false, excludedPhoto?: string | null) {
  const cacheKey = normalizeDestination(destination);
  const requestKey = `${cacheKey}|${excludedPhoto || ""}`;

  if (!cacheKey) {
    return null;
  }

  if (forceRefresh) {
    photoCache.delete(cacheKey);
  }

  if (!excludedPhoto && photoCache.has(cacheKey)) {
    return photoCache.get(cacheKey) ?? null;
  }

  const currentRequest = inFlightCache.get(requestKey);
  if (currentRequest) {
    return currentRequest;
  }

  const request = buscarFotoDestino(destination, excludedPhoto || undefined)
    .then((photoUrl) => {
      if (photoUrl) {
        photoCache.set(cacheKey, photoUrl);
      }
      inFlightCache.delete(requestKey);
      return photoUrl;
    })
    .catch((error) => {
      inFlightCache.delete(requestKey);
      throw error;
    });

  inFlightCache.set(requestKey, request);
  return request;
}

async function prepareOfflinePhoto(blob: Blob): Promise<string> {
  if (!blob.type.startsWith("image/")) {
    throw new Error("O arquivo ou link não contém uma imagem válida.");
  }

  const image = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Não foi possível preparar a imagem para acesso offline.");
    }

    for (const maxDimension of [1600, 1280, 1024, 800]) {
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      for (const quality of [0.78, 0.66, 0.54]) {
        const encodedPhoto = await new Promise<string>((resolve, reject) => {
          canvas.toBlob((compressed) => {
            if (!compressed) {
              reject(new Error("Não foi possível comprimir a imagem."));
              return;
            }

            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("Não foi possível ler a imagem comprimida."));
            reader.readAsDataURL(compressed);
          }, "image/jpeg", quality);
        });

        if (encodedPhoto.length <= MAX_STORED_PHOTO_LENGTH) {
          return encodedPhoto;
        }
      }
    }

    throw new Error("Não foi possível reduzir a imagem o suficiente para salvá-la offline.");
  } finally {
    image.close();
  }
}

export default function DestinationPhoto({
  destination,
  selectedPhoto,
  onPhotoChange,
}: DestinationPhotoProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoLink, setPhotoLink] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const photoUrlRef = useRef<string | null>(null);
  const photoSourceRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoMenuRef = useRef<HTMLDivElement>(null);

  const hasDestination = useMemo(() => normalizeDestination(destination).length > 0, [destination]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !photoMenuRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, [menuOpen]);

  useEffect(() => {
    let active = true;

    async function loadPhoto() {
      if (selectedPhoto) {
        setLoading(false);
        return;
      }

      if (!hasDestination) {
        photoUrlRef.current = null;
        setPhotoUrl(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const photo = await getDestinationPhoto(destination);
        if (active) {
          if (photo) {
            photoUrlRef.current = photo;
            setPhotoUrl(photo);
          } else {
            photoUrlRef.current = null;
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
  }, [destination, hasDestination, selectedPhoto]);

  async function refreshPhoto() {
    setLoading(true);
    setPhotoError(null);
    try {
      const currentPhoto = photoSourceRef.current || selectedPhoto || photoUrlRef.current;
      const photo = await getDestinationPhoto(
        destination,
        true,
        currentPhoto?.startsWith("https://") ? currentPhoto : undefined,
      );
      if (!photo) {
        return;
      }

      const response = await fetch(photo, {
        mode: "cors",
        credentials: "omit",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        setPhotoError("Não foi possível baixar a imagem da Wikipedia para salvar offline.");
        return;
      }

      const offlinePhoto = await prepareOfflinePhoto(await response.blob());
      await onPhotoChange(offlinePhoto);
      photoSourceRef.current = photo;
      photoUrlRef.current = offlinePhoto;
      setPhotoUrl(offlinePhoto);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível atualizar a foto.");
    } finally {
      setLoading(false);
    }
  }

  async function savePhoto(blob: Blob) {
    setSavingPhoto(true);
    setPhotoError(null);
    try {
      const preparedPhoto = await prepareOfflinePhoto(blob);
      await onPhotoChange(preparedPhoto);
      photoSourceRef.current = null;
      setMenuOpen(false);
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível salvar a foto.");
    } finally {
      setSavingPhoto(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void savePhoto(file);
  }

  async function handleLinkSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPhotoError(null);
    let url: URL;
    try {
      url = new URL(photoLink.trim());
    } catch {
      setPhotoError("Informe um link de imagem válido.");
      return;
    }
    if (url.protocol !== "https:") {
      setPhotoError("Use um link seguro iniciado por https://.");
      return;
    }

    setSavingPhoto(true);
    try {
      const response = await fetch(url.toString(), {
        mode: "cors",
        credentials: "omit",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        setPhotoError("Não foi possível baixar a imagem deste link.");
        return;
      }
      const blob = await response.blob();
      await savePhoto(blob);
    } catch (error) {
      setPhotoError(
        error instanceof Error && error.name !== "TypeError"
          ? error.message
          : "Este link não permite salvar a imagem offline. Envie o arquivo ou use um link público que permita download.",
      );
    } finally {
      setSavingPhoto(false);
    }
  }

  const displayedPhoto = selectedPhoto || photoUrl;

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-gray-200 shadow-sm">
      <div className="relative">
        {loading && !photoUrl ? (
          <div className="h-[208px] w-full animate-pulse bg-gradient-to-r from-gray-100 via-gray-200 to-gray-100 sm:h-[280px]" />
        ) : (
          <img
            src={displayedPhoto || DEFAULT_TRAVEL_IMAGE}
            alt={destination ? `Foto de ${destination}` : "Foto de destino"}
            className="h-[208px] w-full object-cover sm:h-[280px]"
            loading="lazy"
          />
        )}
        <div ref={photoMenuRef} className="absolute left-3 top-3">
          <button
            type="button"
            onClick={() => {
              setMenuOpen((open) => !open);
              setPhotoError(null);
            }}
            aria-expanded={menuOpen}
            aria-label={selectedPhoto ? "Alterar foto do destino" : "Adicionar foto do destino"}
            title={selectedPhoto ? "Alterar foto" : "Adicionar foto"}
            className="flex items-center gap-2 rounded-full bg-transparent px-3 py-2 text-sm font-medium text-white drop-shadow [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] hover:bg-black/20"
          >
            <ImagePlus className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="mt-2 w-72 rounded-xl border border-gray-200 bg-white p-3 text-gray-800 shadow-xl">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={savingPhoto}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-100 disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                Enviar foto do dispositivo
              </button>
              <form onSubmit={handleLinkSubmit} className="mt-2 border-t border-gray-100 pt-3">
                <label htmlFor="destination-photo-link" className="mb-1 block text-xs font-medium text-gray-600">
                  Ou importar de um link (salvo para uso offline)
                </label>
                <div className="flex gap-2">
                  <input
                    id="destination-photo-link"
                    type="url"
                    value={photoLink}
                    onChange={(event) => setPhotoLink(event.target.value)}
                    placeholder="https://..."
                    maxLength={2048}
                    className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={savingPhoto || !photoLink.trim()}
                    aria-label="Salvar foto do link"
                    className="rounded-md bg-[#0a0534] p-2 text-white disabled:opacity-50"
                  >
                    {savingPhoto ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                  </button>
                </div>
              </form>
              {photoError && <p role="alert" className="mt-2 text-xs text-red-600">{photoError}</p>}
              {savingPhoto && <p className="mt-2 text-xs text-gray-500">Otimizando e salvando a foto...</p>}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            void refreshPhoto();
          }}
          disabled={loading || !hasDestination}
          aria-label={`Atualizar foto de ${destination}`}
          title="Atualizar foto"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-transparent text-white/75 transition hover:bg-black/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>
        {photoError && !menuOpen && (
          <p
            role="status"
            className="absolute bottom-3 left-3 right-3 rounded-md bg-black/65 px-3 py-2 text-sm text-white"
          >
            {photoError}
          </p>
        )}
      </div>
    </div>
  );
}
