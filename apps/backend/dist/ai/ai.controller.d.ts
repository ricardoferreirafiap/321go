import { AiService } from './ai.service';
import { AiChatRequestDto } from './dto/ai-chat-request.dto';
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
    conversarComWonderful(dto: WonderfulConversationRequestDto): Promise<WonderfulConversationResponseDto>;
}
