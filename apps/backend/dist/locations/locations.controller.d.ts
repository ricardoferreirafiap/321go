import { CitiesLocationsQueryDto, CountryLocationsQueryDto } from './dto/locations-query.dto';
import { LocationsService } from './locations.service';
export declare class LocationsController {
    private readonly locationsService;
    constructor(locationsService: LocationsService);
    findStates(query: CountryLocationsQueryDto): import("./dto/location-option.dto").LocationOptionDto[];
    findCities(query: CitiesLocationsQueryDto): import("./dto/location-option.dto").LocationOptionDto[];
}
