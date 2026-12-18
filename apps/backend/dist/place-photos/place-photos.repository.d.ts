export declare class PlacePhotosRepository {
    private readonly logger;
    private readonly photoCache;
    private readonly photoCacheTtlMs;
    searchDestinationPhoto(place: string, excludedPhoto?: string): Promise<string | null>;
    private buildDestinationCandidates;
    private searchWikipediaArticleImages;
    private searchWikipediaImageInfo;
    private searchRelatedWikipediaArticles;
    private normalizeSearchText;
    private searchCommonsImages;
    private rankDestinationImages;
    private scoreDestinationImage;
    private request;
}
