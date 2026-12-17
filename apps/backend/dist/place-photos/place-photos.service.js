"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacePhotosService = void 0;
const common_1 = require("@nestjs/common");
const place_photos_repository_1 = require("./place-photos.repository");
let PlacePhotosService = class PlacePhotosService {
    placePhotosRepository;
    constructor(placePhotosRepository) {
        this.placePhotosRepository = placePhotosRepository;
    }
    async search(dto) {
        const place = dto.place.trim();
        const photo = await this.placePhotosRepository.searchDestinationPhoto(place, dto.exclude);
        return {
            photo,
            totalPlaces: photo ? 1 : 0,
            options: [],
        };
    }
};
exports.PlacePhotosService = PlacePhotosService;
exports.PlacePhotosService = PlacePhotosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [place_photos_repository_1.PlacePhotosRepository])
], PlacePhotosService);
//# sourceMappingURL=place-photos.service.js.map