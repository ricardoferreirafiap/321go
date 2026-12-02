"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaceExperiencesRepository = void 0;
const common_1 = require("@nestjs/common");
let PlaceExperiencesRepository = class PlaceExperiencesRepository {
    googlePlacesUrl = 'https://places.googleapis.com/v1/places:searchText';
    async searchGoogleMapsExperiences(place, limit) {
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
                    'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.priceLevel,places.editorialSummary,places.googleMapsUri',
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
            const payload = (await response.json());
            const places = Array.isArray(payload.places) ? payload.places : [];
            return places.slice(0, limit).map((item, index) => {
                const nome = String(item.displayName?.text || place).trim() || place;
                const endereco = String(item.formattedAddress || '').trim() || null;
                const local = String((endereco || place).split(',')[0] || place).trim() || place;
                const descricao = String(item.editorialSummary?.text || '').trim() ||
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
                    urlMaps: String(item.googleMapsUri || '').trim() || this.buildGoogleMapsSearchUrl(nome, endereco || local || place),
                };
            });
        }
        catch {
            return [];
        }
    }
    buildGoogleMapsSearchUrl(name, reference) {
        const query = [String(name || '').trim(), String(reference || '').trim()].filter(Boolean).join(' ').trim();
        if (!query) {
            return '';
        }
        return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    }
    getGoogleMapsApiKey() {
        return String(process.env.GOOGLE_MAPS_API_KEY || '').trim();
    }
    getNullableNumber(value) {
        const numeric = Number(value);
        return Number.isFinite(numeric) ? numeric : null;
    }
};
exports.PlaceExperiencesRepository = PlaceExperiencesRepository;
exports.PlaceExperiencesRepository = PlaceExperiencesRepository = __decorate([
    (0, common_1.Injectable)()
], PlaceExperiencesRepository);
//# sourceMappingURL=place-experiences.repository.js.map