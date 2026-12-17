import { PlacePhotoResponseDto } from './dto/place-photo-response.dto';
import { SearchPlacePhotoDto } from './dto/search-place-photo.dto';
import { PlacePhotosService } from './place-photos.service';
export declare class PlacePhotosController {
    private readonly placePhotosService;
    constructor(placePhotosService: PlacePhotosService);
    search(dto: SearchPlacePhotoDto): Promise<PlacePhotoResponseDto>;
}
