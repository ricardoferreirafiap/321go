import { Controller, Get, Query } from '@nestjs/common';
import { PlacePhotoResponseDto } from './dto/place-photo-response.dto';
import { SearchPlacePhotoDto } from './dto/search-place-photo.dto';
import { PlacePhotosService } from './place-photos.service';

@Controller('place-photo')
export class PlacePhotosController {
  constructor(private readonly placePhotosService: PlacePhotosService) {}

  @Get()
  search(@Query() dto: SearchPlacePhotoDto): Promise<PlacePhotoResponseDto> {
    return this.placePhotosService.search(dto);
  }
}
