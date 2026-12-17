import { Injectable } from '@nestjs/common';
import { PlacePhotoResponseDto } from './dto/place-photo-response.dto';
import { SearchPlacePhotoDto } from './dto/search-place-photo.dto';
import { PlacePhotosRepository } from './place-photos.repository';

@Injectable()
export class PlacePhotosService {
  constructor(private readonly placePhotosRepository: PlacePhotosRepository) {}

  async search(dto: SearchPlacePhotoDto): Promise<PlacePhotoResponseDto> {
    const place = dto.place.trim();
    const photo = await this.placePhotosRepository.searchDestinationPhoto(place, dto.exclude);

    return {
      photo,
      totalPlaces: photo ? 1 : 0,
      options: [],
    };
  }
}
