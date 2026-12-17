import { AiService } from './ai.service';
import { AiChatRequestDto } from './dto/ai-chat-request.dto';
import { AiItineraryRequestDto } from './dto/ai-itinerary-request.dto';
import { AiDocumentAnalysisRequestDto } from './dto/ai-document-analysis-request.dto';
import { WonderfulConversationRequestDto } from './dto/wonderful-conversation-request.dto';
import { WonderfulConversationResponseDto } from './dto/wonderful-conversation-response.dto';
export declare class AiController {
    private readonly aiService;
    constructor(aiService: AiService);
    principal(dto: WonderfulConversationRequestDto): Promise<WonderfulConversationResponseDto>;
    chat(dto: AiChatRequestDto): Promise<{
        reply: string;
        provider: import("./ai.repository").AiProvider;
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
}
