import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiRepository } from './ai.repository';
import { AiService } from './ai.service';
import { PlaceRestaurantsController } from './place-restaurants.controller';
import { PlaceRestaurantsService } from './place-restaurants.service';
import { PlaceExperiencesController } from './place-experiences.controller';
import { PlaceExperiencesService } from './place-experiences.service';
import { PlaceExperiencesRepository } from './place-experiences.repository';

@Module({
  controllers: [AiController, PlaceRestaurantsController, PlaceExperiencesController],
  providers: [AiRepository, AiService, PlaceRestaurantsService, PlaceExperiencesService, PlaceExperiencesRepository],
})
export class AiModule {}

