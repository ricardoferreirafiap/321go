"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacePhotosRepository = void 0;
const common_1 = require("@nestjs/common");
let PlacePhotosRepository = class PlacePhotosRepository {
    wikimediaApiUrl = 'https://commons.wikimedia.org/w/api.php';
    async searchDestinationPhoto(place) {
        const candidates = this.buildDestinationCandidates(place);
        for (const candidate of candidates) {
            for (const language of ['pt', 'en']) {
                const photo = await this.searchWikipediaSummary(candidate, language);
                if (photo)
                    return photo;
            }
        }
        for (const candidate of candidates) {
            const photo = await this.searchWikimediaCommons(candidate);
            if (photo)
                return photo;
        }
        return null;
    }
    buildDestinationCandidates(place) {
        const normalizedPlace = place.trim();
        const withoutTrailingQualifier = normalizedPlace.replace(/\s*\([^)]*\)\s*$/, '').trim();
        const parts = withoutTrailingQualifier
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean);
        return Array.from(new Set([normalizedPlace, withoutTrailingQualifier, parts[0]].filter(Boolean)));
    }
    async searchWikipediaSummary(place, language) {
        const title = place.replace(/\s+/g, '_');
        const url = new URL(`https://${language}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
        try {
            const result = await this.request(url);
            const photo = result.originalimage?.source || result.thumbnail?.source || '';
            return photo.startsWith('https://') ? photo : null;
        }
        catch {
            return null;
        }
    }
    async searchWikimediaCommons(place) {
        const searchUrl = new URL(this.wikimediaApiUrl);
        searchUrl.search = new URLSearchParams({
            action: 'query',
            format: 'json',
            list: 'search',
            srnamespace: '6',
            srlimit: '10',
            srsearch: `filetype:bitmap "${place}"`,
        }).toString();
        const searchResponse = await this.request(searchUrl);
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
        const imageResponse = await this.request(imageUrl);
        const pages = Object.values(imageResponse.query?.pages || {});
        const photo = pages
            .flatMap((page) => page.imageinfo || [])
            .map((image) => image.thumburl || image.url || '')
            .find((url) => url.startsWith('https://upload.wikimedia.org/'));
        return photo || null;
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
            if (response.status === 404) {
                throw new Error('Imagem do destino não encontrada.');
            }
            throw new common_1.ServiceUnavailableException('O serviço de fotos de destinos está indisponível.');
        }
        return response.json();
    }
};
exports.PlacePhotosRepository = PlacePhotosRepository;
exports.PlacePhotosRepository = PlacePhotosRepository = __decorate([
    (0, common_1.Injectable)()
], PlacePhotosRepository);
//# sourceMappingURL=place-photos.repository.js.map