import { API_CONFIG } from "./apiConfig";

export interface LocationOption {
  code: string;
  name: string;
}

async function requestLocations(path: string, signal?: AbortSignal): Promise<LocationOption[]> {
  const response = await fetch(`${API_CONFIG.apiBase}${path}`, { signal });
  if (!response.ok) {
    throw new Error(`Não foi possível carregar as opções de localização (${response.status}).`);
  }

  const options: unknown = await response.json();
  if (
    !Array.isArray(options) ||
    !options.every(
      (option) =>
        option &&
        typeof option.code === "string" &&
        typeof option.name === "string",
    )
  ) {
    throw new Error("A API retornou opções de localização inválidas.");
  }

  return options as LocationOption[];
}

export function listarEstadosDoPais(countryCode: string, signal?: AbortSignal) {
  return requestLocations(`/locations/states?countryCode=${encodeURIComponent(countryCode)}`, signal);
}

export function listarCidadesDoEstado(countryCode: string, stateId: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ countryCode, stateId });
  return requestLocations(`/locations/cities?${query.toString()}`, signal);
}
