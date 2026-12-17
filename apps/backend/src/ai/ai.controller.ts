import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiChatRequestDto } from './dto/ai-chat-request.dto';
import { AiItineraryRequestDto } from './dto/ai-itinerary-request.dto';
import { AiDocumentAnalysisRequestDto } from './dto/ai-document-analysis-request.dto';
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

  @Post('roteiros')
  gerarRoteiro(@Body() dto: AiItineraryRequestDto) {
    return this.aiService.gerarRoteiro(dto);
  }

  @Post('documentos/analisar')
  analisarDocumento(@Body() dto: AiDocumentAnalysisRequestDto) {
    return this.aiService.analisarDocumento(dto);
  }

  @Post('wonderful/documentos/analisar')
  analisarDocumentoVoucher(@Body() dto: AiDocumentAnalysisRequestDto) {
    return this.aiService.analisarDocumentoVoucher(dto);
  }

  @Post('wonderful/conversacional')
  conversarComWonderful(@Body() dto: WonderfulConversationRequestDto): Promise<WonderfulConversationResponseDto> {
    return this.aiService.conversarComWonderful(dto);
  }
}
