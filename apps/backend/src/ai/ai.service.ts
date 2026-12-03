import { BadRequestException, HttpException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { AiChatRequestDto } from './dto/ai-chat-request.dto';
import { AiProvider, AiRepository, AiRepositoryError } from './ai.repository';
import { WonderfulConversationRequestDto } from './dto/wonderful-conversation-request.dto';
import { WonderfulConversationResponseDto } from './dto/wonderful-conversation-response.dto';

const AGENTE_IA_SAUDACAO = 'Olá! Sou seu Agente de Viagens 321Go';

@Injectable()
export class AiService {
  constructor(private readonly aiRepository: AiRepository) {}

  async chat(dto: AiChatRequestDto) {
    const provider = this.resolveProvider(dto.provedor);
    const messages = this.normalizeMessages(dto.messages);
    const source = this.normalizeSource(dto.source);
    const lastUserMessage = this.extractLastUserMessage(messages);

    try {
      const reply = await this.aiRepository.generateReply(provider, messages, source);
      return { reply, provider };
    } catch (error) {
      if (error instanceof AiRepositoryError && error.code === 'WONDERFUL_MISSING_INFORMATION') {
        const conversational = await this.conversarComWonderful({
          mensagem: lastUserMessage,
          source: source || 'ai_chat_fallback_conversacional',
        });

        return {
          reply: conversational.reply,
          provider,
        };
      }

      this.rethrowAiError(error, 'Falha ao processar o chat de IA.');
    }
  }

  async conversarComWonderful(
    dto: WonderfulConversationRequestDto,
  ): Promise<WonderfulConversationResponseDto> {
    const source = this.normalizeSource(dto.source || 'ai_conversacional');
    const mensagemUsuario = this.normalizeConversationMessage(dto.mensagem);
    const prompt = this.buildWonderfulConversationPrompt(mensagemUsuario);

    try {
      const reply = await this.aiRepository.generateReply(
        'wonderful',
        [{ role: 'user', content: prompt }],
        source,
      );

      return {
        saudacao: AGENTE_IA_SAUDACAO,
        reply,
        provider: 'wonderful',
        source,
      };
    } catch (error) {
      if (error instanceof AiRepositoryError && error.code === 'WONDERFUL_MISSING_INFORMATION') {
        return {
          saudacao: AGENTE_IA_SAUDACAO,
          reply: this.buildConversationalTravelFollowUp(mensagemUsuario),
          provider: 'wonderful',
          source,
        };
      }

      this.rethrowAiError(error, 'Falha ao iniciar a conversa com o Agente 321Go.');
    }
  }

  private resolveProvider(provider?: AiProvider): AiProvider {
    void provider;
    return 'wonderful';
  }

  private normalizeMessages(input: Array<{ role: 'user' | 'assistant'; content: unknown }>) {
    const normalized = input.map((message, index) => {
      const content = this.normalizeMessageContent(message.content);
      if (!content) {
        throw new BadRequestException(`Mensagem ${index + 1} sem conteudo valido.`);
      }

      return {
        role: message.role,
        content,
      };
    });

    if (!normalized.length) {
      throw new BadRequestException('Ao menos uma mensagem precisa ser enviada.');
    }

    return normalized;
  }

  private extractLastUserMessage(messages: Array<{ role: 'user' | 'assistant'; content: string }>): string {
    for (let index = messages.length - 1; index >= 0; index--) {
      const current = messages[index];
      if (current.role === 'user' && current.content.trim()) {
        return current.content.trim();
      }
    }

    return '';
  }

  private normalizeMessageContent(content: unknown): string {
    if (typeof content === 'string') {
      return content.trim();
    }

    if (!Array.isArray(content)) {
      return '';
    }

    const chunks = content
      .map((part) => {
        if (!part || typeof part !== 'object') {
          return '';
        }

        const typedPart = part as { type?: unknown; text?: unknown; image_url?: { url?: unknown } };
        if (typedPart.type === 'text' && typeof typedPart.text === 'string') {
          return typedPart.text.trim();
        }

        if (
          typedPart.type === 'image_url' &&
          typedPart.image_url &&
          typeof typedPart.image_url === 'object' &&
          typeof typedPart.image_url.url === 'string' &&
          typedPart.image_url.url.trim()
        ) {
          return `[imagem: ${typedPart.image_url.url.trim()}]`;
        }

        return '';
      })
      .filter(Boolean);

    return chunks.join(' ').trim();
  }

  private buildWonderfulMissingInformationReply(message: string): string {
    const raw = String(message || '').trim();
    const marker = 'A Wonderful solicitou mais informacoes:';
    const index = raw.indexOf(marker);
    const detail = index >= 0 ? raw.slice(index + marker.length).trim() : raw;

    return detail
      ? `Para continuar, preciso de mais informacoes: ${detail}`
      : 'Para continuar, preciso de mais informacoes para concluir sua solicitacao.';
  }

  private normalizeSource(source?: string): string | undefined {
    const value = String(source || '').trim();
    return value || undefined;
  }

  private normalizeConversationMessage(message?: string): string {
    const value = String(message || '').trim();
    const normalized = value.toLowerCase();

    if (
      value &&
      value !== '{{mensagem}}' &&
      normalized !== 'primeiro_contato_sem_mensagem'
    ) {
      return value;
    }

    return 'PRIMEIRO_CONTATO_SEM_MENSAGEM';
  }

  private buildWonderfulConversationPrompt(message: string): string {
    return [
      'INSTRUCAO_PRINCIPAL: voce e o Agente 321Go conversacional, especialista em viagens, pacotes, roteiros e lugares.',
      `SAUDACAO_OBRIGATORIA: ${AGENTE_IA_SAUDACAO}`,
      'OBJETIVO: responder em portugues do Brasil, de forma amigavel, clara e pratica, ajudando o usuario a planejar viagens.',
      'REGRAS:',
      '1) mantenha tom humano e consultivo.',
      '2) se faltar contexto, faca perguntas curtas e objetivas.',
      '3) para pedidos de viagem, sempre coletar no minimo: destino, periodo/datas, quantidade de viajantes e faixa de orcamento (economica/intermediaria/premium).',
      '4) sugira proximos passos concretos (ex.: roteiro, melhores bairros, faixas de preco, documentos, clima).',
      '5) nao invente informacoes factuais; quando incerto, sinalize e proponha alternativa.',
      '6) use a saudacao obrigatoria apenas na primeira mensagem da conversa; nas proximas respostas, nao repetir a saudacao.',
      '7) para documentos, vistos e regras de entrada, recomende sempre confirmar em fontes oficiais do governo/consulado e da companhia aerea.',
      '8) evite respostas longas demais; priorize utilidade.',
      'COMPORTAMENTO_EM_MENSAGENS_CURTAS: se o usuario enviar algo como "oi", "quero viajar" ou apenas um destino, responda com acolhimento + perguntas de qualificacao necessarias para montar a sugestao.',
      'COMPORTAMENTO_SEM_MENSAGEM: se MENSAGEM_DO_USUARIO estiver vazia, for "{{mensagem}}" ou for "PRIMEIRO_CONTATO_SEM_MENSAGEM", trate como primeiro contato e faca perguntas iniciais sem mencionar erro, campo vazio ou variavel tecnica.',
      `MENSAGEM_DO_USUARIO: ${message}`,
      'FORMATO_DE_RESPOSTA: texto livre.',
    ].join('\n');
  }

  private buildConversationalTravelFollowUp(userMessage: string): string {
    const context = this.extractTravelContext(userMessage);
    const missing: string[] = [];

    if (!context.hasDestination) {
      missing.push('destino');
    }
    if (!context.hasPeriod) {
      missing.push('período/datas');
    }
    if (!context.hasTravelers) {
      missing.push('quantidade de viajantes');
    }
    if (!context.hasBudget) {
      missing.push('faixa de orçamento (econômica, intermediária ou premium)');
    }

    if (!missing.length) {
      return 'Perfeito! Já tenho os dados principais. Você prefere foco em compras, gastronomia ou passeios para eu montar sua sugestão inicial?';
    }

    if (missing.length === 1) {
      return `Perfeito, já entendi boa parte da viagem. Para continuar, confirme apenas ${missing[0]}.`;
    }

    const [last, ...restReversed] = [...missing].reverse();
    const rest = restReversed.reverse();
    return `Perfeito, já captei parte do contexto. Para montar sua sugestão, confirme: ${rest.join(', ')} e ${last}.`;
  }

  private extractTravelContext(message: string): {
    hasDestination: boolean;
    hasPeriod: boolean;
    hasTravelers: boolean;
    hasBudget: boolean;
  } {
    const text = String(message || '').trim();
    const normalized = text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const hasDestination = this.hasLikelyDestination(text, normalized);
    const hasPeriod =
      /\b(hoje|amanha|fim de semana|esta semana|semana que vem|mes que vem|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i.test(normalized) ||
      /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/.test(text) ||
      /\b\d+\s*dias?\b/i.test(normalized);
    const hasTravelers =
      /\b(casal|familia|grupo|sozinh[oa]|solo|amigos?)\b/i.test(normalized) ||
      /\b\d+\s*(pessoas?|adultos?|criancas?)\b/i.test(normalized);
    const hasBudget = /\b(economica|economico|intermediaria|intermediario|premium|luxo|barato|baixo custo)\b/i.test(normalized);

    return {
      hasDestination,
      hasPeriod,
      hasTravelers,
      hasBudget,
    };
  }

  private hasLikelyDestination(original: string, normalized: string): boolean {
    if (!normalized) {
      return false;
    }

    const explicit =
      /\b(para|pra|em|ir para|viajar para)\s+[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ\s\-']{1,}/i.test(original) ||
      /\b(argentina|paraguai|uruguai|chile|peru|brasil|portugal|espanha|franca|italia|estados unidos|eua|usa|mexico)\b/i.test(normalized);

    if (explicit) {
      return true;
    }

    // Mensagens curtas com um local isolado tambem contam como destino.
    return /^[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ\s\-']{2,}$/.test(original.trim());
  }

  private rethrowAiError(error: unknown, fallbackMessage: string): never {
    if (error instanceof AiRepositoryError) {
      if (error.code === 'WONDERFUL_MISSING_INFORMATION') {
        throw new BadRequestException(this.buildWonderfulMissingInformationReply(error.message));
      }

      throw new HttpException(
        {
          message: error.message,
          code: error.code,
        },
        error.statusCode,
      );
    }

    throw new InternalServerErrorException(fallbackMessage);
  }
}

