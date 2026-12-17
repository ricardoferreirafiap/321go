import { AiChatRequestDto } from './dto/ai-chat-request.dto';
import { AiProvider, AiRepository } from './ai.repository';
import { AiItineraryRequestDto } from './dto/ai-itinerary-request.dto';
import { AiDocumentAnalysisRequestDto } from './dto/ai-document-analysis-request.dto';
import { WonderfulConversationRequestDto } from './dto/wonderful-conversation-request.dto';
import { WonderfulConversationResponseDto } from './dto/wonderful-conversation-response.dto';
export declare class AiService {
    private readonly aiRepository;
    constructor(aiRepository: AiRepository);
    chat(dto: AiChatRequestDto): Promise<{
        reply: string;
        provider: AiProvider;
    }>;
    gerarRoteiro(dto: AiItineraryRequestDto): Promise<{
        reply: string;
        provider: "wonderful";
    }>;
    analisarDocumento(dto: AiDocumentAnalysisRequestDto): Promise<{
        reply: string;
        provider: "wonderful";
    }>;
    analisarDocumentoVoucher(dto: AiDocumentAnalysisRequestDto): Promise<{
        reply: string;
        provider: "wonderful";
    }>;
    conversarComWonderful(dto: WonderfulConversationRequestDto): Promise<WonderfulConversationResponseDto>;
    private resolveProvider;
    private normalizeMessages;
    private extractLastUserMessage;
    private normalizeMessageContent;
    private buildWonderfulMissingInformationReply;
    private normalizeSource;
    private normalizeConversationMessage;
    private buildWonderfulConversationPrompt;
    private buildConversationalTravelFollowUp;
    private isFirstContactMessage;
    private detectConversationIntent;
    private isGreetingOnlyMessage;
    private buildGreetingReply;
    private extractTravelContext;
    private hasLikelyDestination;
    private rethrowAiError;
}
