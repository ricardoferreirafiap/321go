import { Controller, Get, Query } from '@nestjs/common';
import { CitiesLocationsQueryDto, CountryLocationsQueryDto } from './dto/locations-query.dto';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get('states')
  findStates(@Query() query: CountryLocationsQueryDto) {
    return this.locationsService.findStates(query.countryCode);
  }

  @Get('cities')
  findCities(@Query() query: CitiesLocationsQueryDto) {
    return this.locationsService.findCities(query.countryCode, query.stateId);
  }
}
