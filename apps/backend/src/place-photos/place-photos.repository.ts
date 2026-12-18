import {
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

type WikipediaArticleImagesResponse = {
  query?: {
    pages?: Record<string, {
      title?: string;
      pageimage?: string;
      original?: {
        source?: string;
        width?: number;
        height?: number;
      };
      thumbnail?: {
        source?: string;
        width?: number;
        height?: number;
      };
      images?: Array<{ title?: string }>;
    }>;
  };
};

type WikipediaImageInfoResponse = {
  query?: {
    pages?: Record<string, {
      title?: string;
      imageinfo?: Array<{
        thumburl?: string;
        url?: string;
        width?: number;
        height?: number;
      }>;
    }>;
  };
};

type WikipediaSearchResponse = {
  query?: {
    search?: Array<{ title?: string }>;
  };
};

type WikimediaCommonsSearchResponse = {
  query?: {
    pages?: Record<string, {
      title?: string;
      imageinfo?: Array<{
        thumburl?: string;
        url?: string;
        width?: number;
        height?: number;
      }>;
    }>;
  };
};

@Injectable()
export class PlacePhotosRepository {
  private readonly logger = new Logger(PlacePhotosRepository.name);
  private readonly photoCache = new Map<string, { expiresAt: number; photos: string[] }>();
  private readonly photoCacheTtlMs = 6 * 60 * 60 * 1000;

  async searchDestinationPhoto(place: string, excludedPhoto?: string): Promise<string | null> {
    const candidates = this.buildDestinationCandidates(place);
    const cacheKey = (candidates[0] || place).toLocaleLowerCase();
    const cached = this.photoCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.photos.find((photo) => photo !== excludedPhoto) || null;
    }

    for (const candidate of candidates) {
      for (const language of ['pt', 'es', 'en']) {
        try {
          const photos = await this.searchWikipediaArticleImages(candidate, language);
          if (photos.length > 0) {
            this.photoCache.set(cacheKey, {
              expiresAt: Date.now() + this.photoCacheTtlMs,
              photos,
            });
            return photos.find((photo) => photo !== excludedPhoto) || null;
          }

          const relatedArticles = await this.searchRelatedWikipediaArticles(candidate, language);
          for (const article of relatedArticles.slice(0, 2)) {
            const relatedPhotos = await this.searchWikipediaArticleImages(article, language);
            if (relatedPhotos.length > 0) {
              this.photoCache.set(cacheKey, {
                expiresAt: Date.now() + this.photoCacheTtlMs,
                photos: relatedPhotos,
              });
              return relatedPhotos.find((photo) => photo !== excludedPhoto) || null;
            }
          }

          const commonsPhotos = await this.searchCommonsImages(candidate);
          if (commonsPhotos.length > 0) {
            this.photoCache.set(cacheKey, {
              expiresAt: Date.now() + this.photoCacheTtlMs,
              photos: commonsPhotos,
            });
            return commonsPhotos.find((photo) => photo !== excludedPhoto) || null;
          }
        } catch (error) {
          if (error instanceof HttpException && error.getStatus() === 429) {
            this.logger.warn(`Limite de consultas da Wikipedia atingido para "${candidate}".`);
            this.photoCache.set(cacheKey, {
              expiresAt: Date.now() + 60_000,
              photos: [],
            });
            return null;
          }
          if (!(error instanceof ServiceUnavailableException)) {
            throw error;
          }

          this.logger.warn(`Wikipedia ${language} indisponível para "${candidate}".`);
        }
      }
    }

    this.photoCache.set(cacheKey, {
      expiresAt: Date.now() + 60_000,
      photos: [],
    });
    return null;
  }

  private buildDestinationCandidates(place: string): string[] {
    const normalizedPlace = place.trim();
    const withoutTrailingQualifier = normalizedPlace.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const withoutAirportCode = withoutTrailingQualifier
      .replace(/^[A-Z]{3,4}\s+(?=[\p{L}])/u, '')
      .trim();
    const parts = withoutTrailingQualifier
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    return Array.from(
      new Set([withoutAirportCode, withoutTrailingQualifier, parts[0], normalizedPlace].filter(Boolean)),
    );
  }

  private async searchWikipediaArticleImages(
    place: string,
    language: string,
  ): Promise<string[]> {
    const apiUrl = `https://${language}.wikipedia.org/w/api.php`;
    const articleTitle = place.replace(/\s+/g, '_');
    const articleUrl = new URL(apiUrl);
    articleUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      redirects: '1',
      titles: articleTitle,
      prop: 'pageimages|images',
      piprop: 'original|thumbnail',
      pithumbsize: '1600',
      imlimit: '50',
    }).toString();

    const articleResponse = await this.request<WikipediaArticleImagesResponse>(articleUrl);
    const pages = Object.values(articleResponse.query?.pages || {});
    const articleCoverImages = pages
      .map((page) => ({
        title: page.pageimage || '',
        url: page.original?.source || page.thumbnail?.source || '',
        width: page.original?.width || page.thumbnail?.width || 0,
        height: page.original?.height || page.thumbnail?.height || 0,
      }))
      .filter(({ url }) => url.startsWith('https://upload.wikimedia.org/'));
    const imageTitles = pages
      .flatMap((page) => page.images || [])
      .map((image) => String(image.title || '').trim())
      .filter(Boolean)
      .filter((title) => !articleCoverImages.some((image) => image.title === title))
      .slice(0, 20);

    if (imageTitles.length === 0) {
      return this.rankDestinationImages(articleCoverImages);
    }

    const imageInfoResults = await Promise.all(
      Array.from({ length: Math.ceil(imageTitles.length / 10) }, (_, index) =>
        this.searchWikipediaImageInfo(apiUrl, imageTitles.slice(index * 10, index * 10 + 10)),
      ),
    );

    return this.rankDestinationImages([...articleCoverImages, ...imageInfoResults.flat()]);
  }

  private async searchWikipediaImageInfo(apiUrl: string, titles: string[]) {
    const imageInfoUrl = new URL(apiUrl);
    imageInfoUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      titles: titles.join('|'),
      prop: 'imageinfo',
      iiprop: 'url|size',
      iiurlwidth: '1600',
    }).toString();

    const imageResponse = await this.request<WikipediaImageInfoResponse>(imageInfoUrl);
    return Object.values(imageResponse.query?.pages || [])
      .flatMap((page) => (page.imageinfo || []).map((image) => ({
        title: page.title || '',
        url: image.thumburl || image.url || '',
        width: image.width || 0,
        height: image.height || 0,
      })));
  }

  private async searchRelatedWikipediaArticles(place: string, language: string): Promise<string[]> {
    const searchUrl = new URL(`https://${language}.wikipedia.org/w/api.php`);
    const searchTerms: Record<string, string> = {
      pt: 'turismo praia ilha paisagem',
      es: 'turismo playa isla paisaje',
      en: 'tourism beach island landscape',
    };
    searchUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      list: 'search',
      srnamespace: '0',
      srlimit: '5',
      srsearch: `"${place}" ${searchTerms[language] || 'tourism'}`,
    }).toString();

    const response = await this.request<WikipediaSearchResponse>(searchUrl);
    const destinationWords = this.normalizeSearchText(place)
      .split(' ')
      .filter((word) => word.length > 2);

    return (response.query?.search || [])
      .map((result) => String(result.title || '').trim())
      .filter(Boolean)
      .filter((title) => {
        const normalizedTitle = this.normalizeSearchText(title);
        return destinationWords.every((word) => normalizedTitle.includes(word));
      });
  }

  private normalizeSearchText(value: string): string {
    return value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  private async searchCommonsImages(place: string): Promise<string[]> {
    const searchUrl = new URL('https://commons.wikimedia.org/w/api.php');
    searchUrl.search = new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'search',
      gsrsearch: `"${place}" filetype:bitmap`,
      gsrnamespace: '6',
      gsrlimit: '20',
      prop: 'imageinfo',
      iiprop: 'url|size',
      iiurlwidth: '1600',
    }).toString();

    const response = await this.request<WikimediaCommonsSearchResponse>(searchUrl);
    const candidates = Object.values(response.query?.pages || {}).flatMap((page) =>
      (page.imageinfo || []).map((image) => ({
        title: page.title || '',
        url: image.thumburl || image.url || '',
        width: image.width || 0,
        height: image.height || 0,
      })),
    );

    return this.rankDestinationImages(candidates);
  }

  private rankDestinationImages(
    candidates: Array<{ title: string; url: string; width: number; height: number }>,
  ): string[] {
    return candidates
      .filter(({ url }) =>
        url.startsWith('https://upload.wikimedia.org/') &&
        !url.includes('/Special:FilePath/')
      )
      .map((image) => ({
        ...image,
        score: this.scoreDestinationImage(image.title, image.width, image.height),
      }))
      .filter((image) => image.score > -10)
      .sort((left, right) => right.score - left.score)
      .map(({ url }) => url)
      .filter((url, index, photos) => photos.indexOf(url) === index);
  }

  private scoreDestinationImage(title: string, width: number, height: number): number {
    const normalizedTitle = title.toLowerCase();
    const tourismTerms = [
      'panorama', 'landscape', 'cityscape', 'skyline', 'beach', 'coast',
      'waterfall', 'mountain', 'historic center', 'old town', 'landmark',
      'view of', 'aerial view', 'national park', ' unesco',
    ];
    const nonPhotoTerms = [
      'map', 'locator', 'flag', 'coat of arms', 'logo', 'diagram',
      'chart', 'icon', 'screenshot', 'route map', 'disambig',
    ];
    const aspectRatio = height > 0 ? width / height : 0;
    const megapixels = (width * height) / 1_000_000;
    const hasTerm = (term: string) =>
      new RegExp(`(^|[^a-z])${term.replace(/\s+/g, '[^a-z]+')}([^a-z]|$)`).test(normalizedTitle);

    let score = Math.min(megapixels, 12);
    if (aspectRatio >= 1.2 && aspectRatio <= 2.2) score += 4;
    else if (aspectRatio > 2.2 && aspectRatio <= 3) score += 2;
    score += tourismTerms.reduce(
      (total, term) => total + (hasTerm(term) ? 3 : 0),
      0,
    );
    score -= nonPhotoTerms.reduce(
      (total, term) => total + (hasTerm(term) ? 20 : 0),
      0,
    );

    return score;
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
      if (response.status === 429) {
        throw new HttpException('A Wikipedia limitou temporariamente as consultas.', 429);
      }
      if (response.status === 404) {
        throw new Error('Imagem do destino não encontrada.');
      }
      throw new ServiceUnavailableException('O serviço de fotos de destinos está indisponível.');
    }

    return response.json() as Promise<T>;
  }
}
