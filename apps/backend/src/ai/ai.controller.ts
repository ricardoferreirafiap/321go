import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiChatRequestDto } from './dto/ai-chat-request.dto';
import { WonderfulConversationRequestDto } from './dto/wonderful-conversation-request.dto';
import { WonderfulConversationResponseDto } from './dto/wonderful-conversation-response.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post()
  principal(@Body() dto: WonderfulConversationRequestDto): Promise<WonderfulConversationResponseDto> {
    return this.aiService.conversarComWonderful(dto);
  }

  @Post('chat')
  chat(@Body() dto: AiChatRequestDto) {
    return this.aiService.chat(dto);
  }

  @Post('wonderful/conversacional')
  conversarComWonderful(@Body() dto: WonderfulConversationRequestDto): Promise<WonderfulConversationResponseDto> {
    return this.aiService.conversarComWonderful(dto);
  }
}

