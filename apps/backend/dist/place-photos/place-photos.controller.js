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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacePhotosController = void 0;
const common_1 = require("@nestjs/common");
const search_place_photo_dto_1 = require("./dto/search-place-photo.dto");
const place_photos_service_1 = require("./place-photos.service");
let PlacePhotosController = class PlacePhotosController {
    placePhotosService;
    constructor(placePhotosService) {
        this.placePhotosService = placePhotosService;
    }
    search(dto) {
        return this.placePhotosService.search(dto);
    }
};
exports.PlacePhotosController = PlacePhotosController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [search_place_photo_dto_1.SearchPlacePhotoDto]),
    __metadata("design:returntype", Promise)
], PlacePhotosController.prototype, "search", null);
exports.PlacePhotosController = PlacePhotosController = __decorate([
    (0, common_1.Controller)('place-photo'),
    __metadata("design:paramtypes", [place_photos_service_1.PlacePhotosService])
], PlacePhotosController);
//# sourceMappingURL=place-photos.controller.js.map