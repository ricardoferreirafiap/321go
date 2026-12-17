import { PlacePhotoResponseDto } from './dto/place-photo-response.dto';
import { SearchPlacePhotoDto } from './dto/search-place-photo.dto';
import { PlacePhotosRepository } from './place-photos.repository';
export declare class PlacePhotosService {
    private readonly placePhotosRepository;
    constructor(placePhotosRepository: PlacePhotosRepository);
    search(dto: SearchPlacePhotoDto): Promise<PlacePhotoResponseDto>;
}
