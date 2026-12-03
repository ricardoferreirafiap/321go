"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const ai_repository_1 = require("./ai.repository");
const AGENTE_IA_SAUDACAO = 'Olá! Sou seu Agente de Viagens 321Go';
let AiService = class AiService {
    aiRepository;
    constructor(aiRepository) {
        this.aiRepository = aiRepository;
    }
    async chat(dto) {
        const provider = this.resolveProvider(dto.provedor);
        const messages = this.normalizeMessages(dto.messages);
        const source = this.normalizeSource(dto.source);
        const lastUserMessage = this.extractLastUserMessage(messages);
        try {
            const reply = await this.aiRepository.generateReply(provider, messages, source);
            return { reply, provider };
        }
        catch (error) {
            if (error instanceof ai_repository_1.AiRepositoryError && error.code === 'WONDERFUL_MISSING_INFORMATION') {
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
    async conversarComWonderful(dto) {
        const source = this.normalizeSource(dto.source || 'ai_conversacional');
        const mensagemUsuario = this.normalizeConversationMessage(dto.mensagem);
        const prompt = this.buildWonderfulConversationPrompt(mensagemUsuario);
        try {
            const reply = await this.aiRepository.generateReply('wonderful', [{ role: 'user', content: prompt }], source);
            return {
                saudacao: AGENTE_IA_SAUDACAO,
                reply,
                provider: 'wonderful',
                source,
            };
        }
        catch (error) {
            if (error instanceof ai_repository_1.AiRepositoryError && error.code === 'WONDERFUL_MISSING_INFORMATION') {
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
    resolveProvider(provider) {
        void provider;
        return 'wonderful';
    }
    normalizeMessages(input) {
        const normalized = input.map((message, index) => {
            const content = this.normalizeMessageContent(message.content);
            if (!content) {
                throw new common_1.BadRequestException(`Mensagem ${index + 1} sem conteudo valido.`);
            }
            return {
                role: message.role,
                content,
            };
        });
        if (!normalized.length) {
            throw new common_1.BadRequestException('Ao menos uma mensagem precisa ser enviada.');
        }
        return normalized;
    }
    extractLastUserMessage(messages) {
        for (let index = messages.length - 1; index >= 0; index--) {
            const current = messages[index];
            if (current.role === 'user' && current.content.trim()) {
                return current.content.trim();
            }
        }
        return '';
    }
    normalizeMessageContent(content) {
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
            const typedPart = part;
            if (typedPart.type === 'text' && typeof typedPart.text === 'string') {
                return typedPart.text.trim();
            }
            if (typedPart.type === 'image_url' &&
                typedPart.image_url &&
                typeof typedPart.image_url === 'object' &&
                typeof typedPart.image_url.url === 'string' &&
                typedPart.image_url.url.trim()) {
                return `[imagem: ${typedPart.image_url.url.trim()}]`;
            }
            return '';
        })
            .filter(Boolean);
        return chunks.join(' ').trim();
    }
    buildWonderfulMissingInformationReply(message) {
        const raw = String(message || '').trim();
        const marker = 'A Wonderful solicitou mais informacoes:';
        const index = raw.indexOf(marker);
        const detail = index >= 0 ? raw.slice(index + marker.length).trim() : raw;
        return detail
            ? `Para continuar, preciso de mais informacoes: ${detail}`
            : 'Para continuar, preciso de mais informacoes para concluir sua solicitacao.';
    }
    normalizeSource(source) {
        const value = String(source || '').trim();
        return value || undefined;
    }
    normalizeConversationMessage(message) {
        const value = String(message || '').trim();
        const normalized = value.toLowerCase();
        if (value &&
            value !== '{{mensagem}}' &&
            normalized !== 'primeiro_contato_sem_mensagem') {
            return value;
        }
        return 'PRIMEIRO_CONTATO_SEM_MENSAGEM';
    }
    buildWonderfulConversationPrompt(message) {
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
    buildConversationalTravelFollowUp(userMessage) {
        const context = this.extractTravelContext(userMessage);
        const missing = [];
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
    extractTravelContext(message) {
        const text = String(message || '').trim();
        const normalized = text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
        const hasDestination = this.hasLikelyDestination(text, normalized);
        const hasPeriod = /\b(hoje|amanha|fim de semana|esta semana|semana que vem|mes que vem|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i.test(normalized) ||
            /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/.test(text) ||
            /\b\d+\s*dias?\b/i.test(normalized);
        const hasTravelers = /\b(casal|familia|grupo|sozinh[oa]|solo|amigos?)\b/i.test(normalized) ||
            /\b\d+\s*(pessoas?|adultos?|criancas?)\b/i.test(normalized);
        const hasBudget = /\b(economica|economico|intermediaria|intermediario|premium|luxo|barato|baixo custo)\b/i.test(normalized);
        return {
            hasDestination,
            hasPeriod,
            hasTravelers,
            hasBudget,
        };
    }
    hasLikelyDestination(original, normalized) {
        if (!normalized) {
            return false;
        }
        const explicit = /\b(para|pra|em|ir para|viajar para)\s+[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ\s\-']{1,}/i.test(original) ||
            /\b(argentina|paraguai|uruguai|chile|peru|brasil|portugal|espanha|franca|italia|estados unidos|eua|usa|mexico)\b/i.test(normalized);
        if (explicit) {
            return true;
        }
        return /^[a-zA-ZÀ-ÿ][a-zA-ZÀ-ÿ\s\-']{2,}$/.test(original.trim());
    }
    rethrowAiError(error, fallbackMessage) {
        if (error instanceof ai_repository_1.AiRepositoryError) {
            if (error.code === 'WONDERFUL_MISSING_INFORMATION') {
                throw new common_1.BadRequestException(this.buildWonderfulMissingInformationReply(error.message));
            }
            throw new common_1.HttpException({
                message: error.message,
                code: error.code,
            }, error.statusCode);
        }
        throw new common_1.InternalServerErrorException(fallbackMessage);
    }
};
exports.AiService = AiService;
exports.AiService = AiService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_repository_1.AiRepository])
], AiService);
//# sourceMappingURL=ai.service.js.map