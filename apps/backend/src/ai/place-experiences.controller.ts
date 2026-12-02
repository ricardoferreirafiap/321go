import { Controller, Get, Query } from '@nestjs/common';
import { PlaceExperiencesQueryDto } from './dto/place-experiences-query.dto';
import { PlaceExperiencesService } from './place-experiences.service';

@Controller()
export class PlaceExperiencesController {
  constructor(private readonly placeExperiencesService: PlaceExperiencesService) {}

  @Get('place-experiences')
  searchExperiences(@Query() query: PlaceExperiencesQueryDto) {
    return this.placeExperiencesService.searchExperiences(query.place, {
      rodada: query.rodada,
      evitarNomes: query.evitarNomes,
    });
  }
}

