"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacePhotosModule = void 0;
const common_1 = require("@nestjs/common");
const place_photos_controller_1 = require("./place-photos.controller");
const place_photos_repository_1 = require("./place-photos.repository");
const place_photos_service_1 = require("./place-photos.service");
let PlacePhotosModule = class PlacePhotosModule {
};
exports.PlacePhotosModule = PlacePhotosModule;
exports.PlacePhotosModule = PlacePhotosModule = __decorate([
    (0, common_1.Module)({
        controllers: [place_photos_controller_1.PlacePhotosController],
        providers: [place_photos_repository_1.PlacePhotosRepository, place_photos_service_1.PlacePhotosService],
    })
], PlacePhotosModule);
//# sourceMappingURL=place-photos.module.js.map