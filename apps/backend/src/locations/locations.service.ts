import { Injectable } from '@nestjs/common';
import { LocationOptionDto } from './dto/location-option.dto';
import { LocationsRepository } from './locations.repository';

@Injectable()
export class LocationsService {
  constructor(private readonly locationsRepository: LocationsRepository) {}

  findStates(countryCode: string): LocationOptionDto[] {
    return this.locationsRepository
      .findStates(countryCode)
      .map(({ id, name }) => ({ code: String(id), name }));
  }

  findCities(countryCode: string, stateId: number): LocationOptionDto[] {
    return this.locationsRepository
      .findCities(countryCode, stateId)
      .map(({ name }) => ({ code: name, name }));
  }
}
