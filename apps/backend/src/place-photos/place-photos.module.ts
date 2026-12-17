import { Module } from '@nestjs/common';
import { PlacePhotosController } from './place-photos.controller';
import { PlacePhotosRepository } from './place-photos.repository';
import { PlacePhotosService } from './place-photos.service';

@Module({
  controllers: [PlacePhotosController],
  providers: [PlacePhotosRepository, PlacePhotosService],
})
export class PlacePhotosModule {}
