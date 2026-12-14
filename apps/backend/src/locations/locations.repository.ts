import { BadRequestException, Injectable } from '@nestjs/common';
import locations from 'countries-states-cities';

@Injectable()
export class LocationsRepository {
  private findCountry(countryCode: string) {
    const normalizedCountryCode = countryCode.toUpperCase();
    const country = locations
      .getAllCountries()
      .find((item) => item.iso2.toUpperCase() === normalizedCountryCode);

    if (!country) {
      throw new BadRequestException('País inválido.');
    }

    return country;
  }

  findStates(countryCode: string) {
    const country = this.findCountry(countryCode);
    return locations.getStatesOfCountry(country.id);
  }

  findCities(countryCode: string, stateId: number) {
    const country = this.findCountry(countryCode);
    const state = this.findStates(countryCode).find((item) => item.id === stateId);
    if (!state || state.country_id !== country.id) {
      throw new BadRequestException('Estado inválido para o país selecionado.');
    }

    return locations.getCitiesOfState(state.id);
  }
}
