export type ExperienceOption = {
    placeId: number;
    nome: string;
    local: string;
    endereco: string | null;
    classificacao: number | null;
    totalAvaliacoes: number | null;
    descricao: string;
    priceLevel: string | number | null;
    urlMaps: string;
};
export declare class PlaceExperiencesRepository {
    private readonly googlePlacesUrl;
    searchGoogleMapsExperiences(place: string, limit: number): Promise<ExperienceOption[]>;
    buildGoogleMapsSearchUrl(name: string, reference: string): string;
    private getGoogleMapsApiKey;
    private getNullableNumber;
}
