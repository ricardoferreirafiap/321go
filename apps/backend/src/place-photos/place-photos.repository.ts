import { Injectable, ServiceUnavailableException } from '@nestjs/common';

type WikimediaSearchResponse = {
  query?: {
    search?: Array<{ title?: string }>;
  };
};

type WikimediaImageResponse = {
  query?: {
    pages?: Record<string, {
      imageinfo?: Array<{ thumburl?: string; url?: string }>;
    }>;
  };
};

type WikipediaSummaryResponse = {
  originalimage?: { source?: string };
  thumbnail?: { source?: string };
};

@Injectable()
export class PlacePhotosRepository {
  private readonly wikimediaApiUrl = 'https://commons.wikimedia.org/w/api.php';

  async searchDestinationPhoto(place: string): Promise<string | null> {
    const candidates = this.buildDestinationCandidates(place);

    for (const candidate of candidates) {
      for (const language of ['pt', 'en']) {
        const photo = await this.searchWikipediaSummary(candidate, language);
        if (photo) return photo;
      }
    }

    for (const candidate of candidates) {
      const photo = await this.searchWikimediaCommons(candidate);
      if (photo) return photo;
    }

    return null;
  }

  private buildDestinationCandidates(place: string): string[] {
    const normalizedPlace = place.trim();
    const withoutTrailingQualifier = normalizedPlace.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const parts = withoutTrailingQualifier
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    return Array.from(new Set([normalizedPlace, withoutTrailingQualifier, parts[0]].filter(Boolean)));
  }

  private async searchWikipediaSummary(place: string, language: string): Promise<string | null> {
    const title = place.replace(/\s+/g, '_');
    const url = new URL(
      `https://${language}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    );

    try {
      const result = await this.request<WikipediaSummaryResponse>(url);
      const photo = result.originalimage?.source || result.thumbnail?.source || '';
      return photo.startsWith('https://') ? photo : null;
    } catch {
      return null;
    }
  }

  private async searchWikimediaCommons(place: string): Promise<string | null> {
    const searchUrl = new URL(this.wikimediaApiUrl);
    searchUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      list: 'search',
      srnamespace: '6',
      srlimit: '10',
      srsearch: `filetype:bitmap "${place}"`,
    }).toString();

    const searchResponse = await this.request<WikimediaSearchResponse>(searchUrl);
    const titles = (searchResponse.query?.search || [])
      .map((result) => String(result.title || '').trim())
      .filter(Boolean);

    if (titles.length === 0) {
      return null;
    }

    const imageTitles = titles.slice(0, 5);
    const imageUrl = new URL(this.wikimediaApiUrl);
    imageUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      titles: imageTitles.join('|'),
      prop: 'imageinfo',
      iiprop: 'url',
      iiurlwidth: '1600',
    }).toString();

    const imageResponse = await this.request<WikimediaImageResponse>(imageUrl);
    const pages = Object.values(imageResponse.query?.pages || {});
    const photo = pages
      .flatMap((page) => page.imageinfo || [])
      .map((image) => image.thumburl || image.url || '')
      .find((url) => url.startsWith('https://upload.wikimedia.org/'));

    return photo || null;
  }

  private async request<T>(url: URL): Promise<T> {
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': '321Go/1.0 (destination photo lookup)',
        },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new ServiceUnavailableException('Não foi possível consultar fotos de destinos.');
    }

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Imagem do destino não encontrada.');
      }
      throw new ServiceUnavailableException('O serviço de fotos de destinos está indisponível.');
    }

    return response.json() as Promise<T>;
  }
}
