import { AiRepository } from './ai.repository';
import { ExperienceOption, PlaceExperiencesRepository } from './place-experiences.repository';
type SearchExperiencesOptions = {
    rodada?: number;
    evitarNomes?: string[];
};
export declare class PlaceExperiencesService {
    private readonly aiRepository;
    private readonly placeExperiencesRepository;
    private readonly maxExperiences;
    private readonly maxPromptExperiences;
    constructor(aiRepository: AiRepository, placeExperiencesRepository: PlaceExperiencesRepository);
    searchExperiences(place: string, { rodada: rodadaInput, evitarNomes: evitarNomesInput }?: SearchExperiencesOptions): Promise<{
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
    private normalizeEvitarNomes;
    private filterExcludedOptions;
    private normalizeText;
    private getNullableNumber;
}
export {};
