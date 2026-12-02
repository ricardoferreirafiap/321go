import { AiRepository } from './ai.repository';
import { ExperienceOption, PlaceExperiencesRepository } from './place-experiences.repository';
export declare class PlaceExperiencesService {
    private readonly aiRepository;
    private readonly placeExperiencesRepository;
    private readonly maxExperiences;
    constructor(aiRepository: AiRepository, placeExperiencesRepository: PlaceExperiencesRepository);
    searchExperiences(place: string): Promise<{
        totalPlaces: number;
        options: ExperienceOption[];
        fallback: string;
    } | {
        totalPlaces: number;
        options: ExperienceOption[];
        fallback?: undefined;
    }>;
    private buildLocalFallbackOptions;
    private parseAiFallbackJson;
    private normalizeExperienceAiOptions;
    private extractExperienceItems;
    private normalizeText;
    private getNullableNumber;
}
