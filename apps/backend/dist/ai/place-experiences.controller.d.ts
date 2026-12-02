import { PlaceExperiencesQueryDto } from './dto/place-experiences-query.dto';
import { PlaceExperiencesService } from './place-experiences.service';
export declare class PlaceExperiencesController {
    private readonly placeExperiencesService;
    constructor(placeExperiencesService: PlaceExperiencesService);
    searchExperiences(query: PlaceExperiencesQueryDto): Promise<{
        totalPlaces: number;
        options: import("./place-experiences.repository").ExperienceOption[];
        fallback: string;
    } | {
        totalPlaces: number;
        options: import("./place-experiences.repository").ExperienceOption[];
        fallback?: undefined;
    }>;
}
