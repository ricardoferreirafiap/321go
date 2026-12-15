import { LocationOptionDto } from './dto/location-option.dto';
import { LocationsRepository } from './locations.repository';
export declare class LocationsService {
    private readonly locationsRepository;
    constructor(locationsRepository: LocationsRepository);
    findStates(countryCode: string): LocationOptionDto[];
    findCities(countryCode: string, stateId: number): LocationOptionDto[];
}
