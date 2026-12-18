"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var PlacePhotosRepository_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacePhotosRepository = void 0;
const common_1 = require("@nestjs/common");
let PlacePhotosRepository = PlacePhotosRepository_1 = class PlacePhotosRepository {
    logger = new common_1.Logger(PlacePhotosRepository_1.name);
    photoCache = new Map();
    photoCacheTtlMs = 6 * 60 * 60 * 1000;
    async searchDestinationPhoto(place, excludedPhoto) {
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
                }
                catch (error) {
                    if (error instanceof common_1.HttpException && error.getStatus() === 429) {
                        this.logger.warn(`Limite de consultas da Wikipedia atingido para "${candidate}".`);
                        this.photoCache.set(cacheKey, {
                            expiresAt: Date.now() + 60_000,
                            photos: [],
                        });
                        return null;
                    }
                    if (!(error instanceof common_1.ServiceUnavailableException)) {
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
    buildDestinationCandidates(place) {
        const normalizedPlace = place.trim();
        const withoutTrailingQualifier = normalizedPlace.replace(/\s*\([^)]*\)\s*$/, '').trim();
        const withoutAirportCode = withoutTrailingQualifier
            .replace(/^[A-Z]{3,4}\s+(?=[\p{L}])/u, '')
            .trim();
        const parts = withoutTrailingQualifier
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean);
        return Array.from(new Set([withoutAirportCode, withoutTrailingQualifier, parts[0], normalizedPlace].filter(Boolean)));
    }
    async searchWikipediaArticleImages(place, language) {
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
        const articleResponse = await this.request(articleUrl);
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
        const imageInfoResults = await Promise.all(Array.from({ length: Math.ceil(imageTitles.length / 10) }, (_, index) => this.searchWikipediaImageInfo(apiUrl, imageTitles.slice(index * 10, index * 10 + 10))));
        return this.rankDestinationImages([...articleCoverImages, ...imageInfoResults.flat()]);
    }
    async searchWikipediaImageInfo(apiUrl, titles) {
        const imageInfoUrl = new URL(apiUrl);
        imageInfoUrl.search = new URLSearchParams({
            action: 'query',
            format: 'json',
            titles: titles.join('|'),
            prop: 'imageinfo',
            iiprop: 'url|size',
            iiurlwidth: '1600',
        }).toString();
        const imageResponse = await this.request(imageInfoUrl);
        return Object.values(imageResponse.query?.pages || [])
            .flatMap((page) => (page.imageinfo || []).map((image) => ({
            title: page.title || '',
            url: image.thumburl || image.url || '',
            width: image.width || 0,
            height: image.height || 0,
        })));
    }
    async searchRelatedWikipediaArticles(place, language) {
        const searchUrl = new URL(`https://${language}.wikipedia.org/w/api.php`);
        const searchTerms = {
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
        const response = await this.request(searchUrl);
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
    normalizeSearchText(value) {
        return value
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .toLocaleLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, ' ')
            .trim();
    }
    async searchCommonsImages(place) {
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
        const response = await this.request(searchUrl);
        const candidates = Object.values(response.query?.pages || {}).flatMap((page) => (page.imageinfo || []).map((image) => ({
            title: page.title || '',
            url: image.thumburl || image.url || '',
            width: image.width || 0,
            height: image.height || 0,
        })));
        return this.rankDestinationImages(candidates);
    }
    rankDestinationImages(candidates) {
        return candidates
            .filter(({ url }) => url.startsWith('https://upload.wikimedia.org/') &&
            !url.includes('/Special:FilePath/'))
            .map((image) => ({
            ...image,
            score: this.scoreDestinationImage(image.title, image.width, image.height),
        }))
            .filter((image) => image.score > -10)
            .sort((left, right) => right.score - left.score)
            .map(({ url }) => url)
            .filter((url, index, photos) => photos.indexOf(url) === index);
    }
    scoreDestinationImage(title, width, height) {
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
        const hasTerm = (term) => new RegExp(`(^|[^a-z])${term.replace(/\s+/g, '[^a-z]+')}([^a-z]|$)`).test(normalizedTitle);
        let score = Math.min(megapixels, 12);
        if (aspectRatio >= 1.2 && aspectRatio <= 2.2)
            score += 4;
        else if (aspectRatio > 2.2 && aspectRatio <= 3)
            score += 2;
        score += tourismTerms.reduce((total, term) => total + (hasTerm(term) ? 3 : 0), 0);
        score -= nonPhotoTerms.reduce((total, term) => total + (hasTerm(term) ? 20 : 0), 0);
        return score;
    }
    async request(url) {
        let response;
        try {
            response = await fetch(url, {
                headers: {
                    Accept: 'application/json',
                    'User-Agent': '321Go/1.0 (destination photo lookup)',
                },
                signal: AbortSignal.timeout(10000),
            });
        }
        catch {
            throw new common_1.ServiceUnavailableException('Não foi possível consultar fotos de destinos.');
        }
        if (!response.ok) {
            if (response.status === 429) {
                throw new common_1.HttpException('A Wikipedia limitou temporariamente as consultas.', 429);
            }
            if (response.status === 404) {
                throw new Error('Imagem do destino não encontrada.');
            }
            throw new common_1.ServiceUnavailableException('O serviço de fotos de destinos está indisponível.');
        }
        return response.json();
    }
};
exports.PlacePhotosRepository = PlacePhotosRepository;
exports.PlacePhotosRepository = PlacePhotosRepository = PlacePhotosRepository_1 = __decorate([
    (0, common_1.Injectable)()
], PlacePhotosRepository);
//# sourceMappingURL=place-photos.repository.js.map