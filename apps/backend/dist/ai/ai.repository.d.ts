export type AiProvider = 'openai' | 'groq' | 'gemini' | 'cloudflare' | 'wonderful';
export type AiMessage = {
    role: 'user' | 'assistant';
    content: string;
};
export declare class AiRepositoryError extends Error {
    readonly code: string;
    readonly statusCode: number;
    constructor(message: string, code: string, statusCode: number);
}
export declare class AiRepository {
    generateReply(provider: AiProvider, messages: AiMessage[], source?: string): Promise<string>;
    private callWonderfulAgent;
    private buildWonderfulPayload;
    private isStructuredTravelRequestPrompt;
    private getStructuredTravelMissingFields;
    private normalizePayloadSource;
    private isVoucherAnalysisPrompt;
    private extractWonderfulDestination;
    private extractStructuredTravelRequest;
    private splitDestinationParts;
    private extractUserMessageFromPrompt;
    private computeTripDays;
    private parseTravelDate;
    private normalizeDateToIso;
    private resolveWonderfulBaseUrl;
    private normalizeDestinationCandidate;
    private extractLineValue;
    private extractBlockValue;
    private detectBudget;
    private detectTravelers;
    private mapPriceRangeToBudget;
    private extractRestaurantReference;
    private normalizeWonderfulSummary;
    private parseWonderfulSummary;
    private normalizeMissingInformation;
    private extractWonderfulFailureReason;
    private sleep;
    private resolveWonderfulPollIntervalMs;
    private resolveWonderfulMaxAttempts;
    private resolveWonderfulTimingProfile;
    private readPayload;
    private sanitizePayloadForLog;
}
