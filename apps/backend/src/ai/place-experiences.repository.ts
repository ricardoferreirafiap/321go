import { Injectable } from '@nestjs/common';

export type ExperienceOption = {
  placeId: number;
  nome: string;
  local: string;
  endereco: string | null;
  classificacao: number | null;
  totalAvaliacoes: number | null;
  descricao: string;
  priceLevel: string | number | null;
  urlMaps: string;
};

@Injectable()
export class PlaceExperiencesRepository {
  private readonly googlePlacesUrl = 'https://places.googleapis.com/v1/places:searchText';

  async searchGoogleMapsExperiences(place: string, limit: number): Promise<ExperienceOption[]> {
    const apiKey = this.getGoogleMapsApiKey();
    if (!apiKey) {
      return [];
    }

    const query = `experiencias turisticas em ${place}`;

    try {
      const response = await fetch(this.googlePlacesUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.priceLevel,places.editorialSummary,places.googleMapsUri',
        },
        body: JSON.stringify({
          textQuery: query,
          languageCode: 'pt-BR',
          pageSize: Math.min(Math.max(limit, 1), 10),
        }),
      });

      if (!response.ok) {
        return [];
      }

      const payload = (await response.json()) as { places?: Array<Record<string, unknown>> };
      const places = Array.isArray(payload.places) ? payload.places : [];

      return places.slice(0, limit).map((item, index) => {
        const nome = String((item.displayName as { text?: string } | undefined)?.text || place).trim() || place;
        const endereco = String(item.formattedAddress || '').trim() || null;
        const local = String((endereco || place).split(',')[0] || place).trim() || place;
        const descricao =
          String((item.editorialSummary as { text?: string } | undefined)?.text || '').trim() ||
          `Experiencia recomendada em ${place}.`;

        return {
          placeId: index + 1,
          nome,
          local,
          endereco,
          classificacao: this.getNullableNumber(item.rating),
          totalAvaliacoes: this.getNullableNumber(item.userRatingCount),
          descricao,
          priceLevel: String(item.priceLevel || '').replace('PRICE_LEVEL_', '') || null,
          urlMaps:
            String(item.googleMapsUri || '').trim() || this.buildGoogleMapsSearchUrl(nome, endereco || local || place),
        };
      });
    } catch {
      return [];
    }
  }

  buildGoogleMapsSearchUrl(name: string, reference: string): string {
    const query = [String(name || '').trim(), String(reference || '').trim()].filter(Boolean).join(' ').trim();
    if (!query) {
      return '';
    }

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  private getGoogleMapsApiKey(): string {
    return String(process.env.GOOGLE_MAPS_API_KEY || '').trim();
  }

  private getNullableNumber(value: unknown): number | null {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
  }
}

