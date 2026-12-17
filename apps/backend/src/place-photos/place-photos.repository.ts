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

@Injectable()
export class PlacePhotosRepository {
  private readonly wikimediaApiUrl = 'https://commons.wikimedia.org/w/api.php';

  async searchDestinationPhoto(place: string): Promise<string | null> {
    const searchUrl = new URL(this.wikimediaApiUrl);
    searchUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      list: 'search',
      srnamespace: '6',
      srlimit: '5',
      srsearch: `filetype:bitmap ${place} landscape travel`,
    }).toString();

    const searchResponse = await this.request<WikimediaSearchResponse>(searchUrl);
    const titles = (searchResponse.query?.search || [])
      .map((result) => String(result.title || '').trim())
      .filter(Boolean);

    if (titles.length === 0) {
      return null;
    }

    const imageUrl = new URL(this.wikimediaApiUrl);
    imageUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      titles: titles.join('|'),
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
      throw new ServiceUnavailableException('O serviço de fotos de destinos está indisponível.');
    }

    return response.json() as Promise<T>;
  }
}
