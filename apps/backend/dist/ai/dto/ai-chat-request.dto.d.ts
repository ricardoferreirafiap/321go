import { AiChatMessageDto } from './ai-chat-message.dto';
export declare class AiChatRequestDto {
    messages: AiChatMessageDto[];
    provedor?: 'wonderful';
    source?: string;
}
