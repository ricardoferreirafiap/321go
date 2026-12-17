export declare class PlacePhotosRepository {
    private readonly wikimediaApiUrl;
    searchDestinationPhoto(place: string): Promise<string | null>;
    private buildDestinationCandidates;
    private searchWikipediaSummary;
    private searchWikimediaCommons;
    private request;
}
