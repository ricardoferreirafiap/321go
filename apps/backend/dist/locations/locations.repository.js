"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LocationsRepository = void 0;
const common_1 = require("@nestjs/common");
const countries_states_cities_1 = __importDefault(require("countries-states-cities"));
let LocationsRepository = class LocationsRepository {
    findCountry(countryCode) {
        const normalizedCountryCode = countryCode.toUpperCase();
        const country = countries_states_cities_1.default
            .getAllCountries()
            .find((item) => item.iso2.toUpperCase() === normalizedCountryCode);
        if (!country) {
            throw new common_1.BadRequestException('País inválido.');
        }
        return country;
    }
    findStates(countryCode) {
        const country = this.findCountry(countryCode);
        return countries_states_cities_1.default.getStatesOfCountry(country.id);
    }
    findCities(countryCode, stateId) {
        const country = this.findCountry(countryCode);
        const state = this.findStates(countryCode).find((item) => item.id === stateId);
        if (!state || state.country_id !== country.id) {
            throw new common_1.BadRequestException('Estado inválido para o país selecionado.');
        }
        return countries_states_cities_1.default.getCitiesOfState(state.id);
    }
};
exports.LocationsRepository = LocationsRepository;
exports.LocationsRepository = LocationsRepository = __decorate([
    (0, common_1.Injectable)()
], LocationsRepository);
//# sourceMappingURL=locations.repository.js.map