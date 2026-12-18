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
const AGENTE_IA_SAUDACAO = 'Olá! Sou seu Agente de Viagens 321Go. Como posso ajudar?';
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
        if (this.isGreetingOnlyMessage(lastUserMessage)) {
            return {
                reply: this.buildGreetingReply(),
                provider,
            };
        }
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
    async gerarRoteiro(dto) {
        const prompt = String(dto.prompt || '').trim();
        if (!prompt) {
            throw new common_1.BadRequestException('O prompt do roteiro é obrigatório.');
        }
        try {
            const reply = await this.aiRepository.generateReply('wonderful', [{ role: 'user', content: prompt }], this.normalizeSource(dto.source || 'ai_roteiro'));
            return { reply, provider: 'wonderful' };
        }
        catch (error) {
            this.rethrowAiError(error, 'Falha ao gerar roteiro com IA.');
        }
    }
    async analisarDocumento(dto) {
        const prompt = String(dto.prompt || '').trim();
        if (!prompt) {
            throw new common_1.BadRequestException('O prompt da análise do documento é obrigatório.');
        }
        if (!dto.arquivos?.length) {
            throw new common_1.BadRequestException('Ao menos um arquivo deve ser anexado para análise.');
        }
        try {
            const reply = await this.aiRepository.analyzeDocument(prompt, dto.arquivos, 'ai_analise_documento_pacote');
            return { reply, provider: 'wonderful' };
        }
        catch (error) {
            this.rethrowAiError(error, 'Falha ao analisar o documento com IA.');
        }
    }
    async analisarDocumentoVoucher(dto) {
        const prompt = String(dto.prompt || '').trim();
        if (!prompt) {
            throw new common_1.BadRequestException('O prompt da análise do documento é obrigatório.');
        }
        if (!dto.arquivos?.length) {
            throw new common_1.BadRequestException('Ao menos um arquivo deve ser anexado para análise.');
        }
        try {
            const reply = await this.aiRepository.analyzeVoucherDocument(prompt, dto.arquivos, 'ai_analise_voucher_documentos');
            return { reply, provider: 'wonderful' };
        }
        catch (error) {
            if (error instanceof ai_repository_1.AiRepositoryError && error.code === 'WONDERFUL_MISSING_INFORMATION') {
                const detail = error.message.replace(/^A Wonderful solicitou mais informacoes:\s*/i, '').trim();
                throw new common_1.BadGatewayException({
                    message: `A análise documental não foi concluída pela Wonderful${detail ? `: ${detail}` : '.'} Confirme se o webhook encaminha tipoSolicitacao analise_arquivos_voucher.`,
                    code: 'WONDERFUL_DOCUMENT_ANALYSIS_INCOMPLETE',
                });
            }
            this.rethrowAiError(error, 'Falha ao analisar o voucher com a Wonderful.');
        }
    }
    async conversarComWonderful(dto) {
        const source = this.normalizeSource(dto.source || 'ai_conversacional');
        const mensagemUsuario = this.normalizeConversationMessage(dto.mensagem);
        const historico = String(dto.historico || '').trim();
        if (this.isFirstContactMessage(mensagemUsuario)) {
            return {
                saudacao: AGENTE_IA_SAUDACAO,
                reply: this.buildGreetingReply(),
                provider: 'wonderful',
                source,
            };
        }
        const prompt = this.buildWonderfulConversationPrompt(mensagemUsuario, historico);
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
                    reply: this.buildConversationalTravelFollowUp([historico, mensagemUsuario].filter(Boolean).join('\n')),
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
    buildWonderfulConversationPrompt(message, history = '') {
        return [
            'INSTRUCAO_PRINCIPAL: voce e o Agente 321Go conversacional, especialista em viagens, pacotes, roteiros e lugares.',
            'SAUDACAO_NO_FRONTEND: a interface ja saudou o usuario; nao repita a apresentacao.',
            'OBJETIVO: responder em portugues do Brasil, de forma amigavel, clara e pratica, como um agente de viagens que conversa para entender a necessidade antes de recomendar.',
            'REGRAS:',
            '1) mantenha tom humano e consultivo.',
            '2) primeiro identifique o objetivo da conversa: criar roteiro, estimar custos, escolher destino, encontrar hospedagem/transporte, tirar duvidas ou outro.',
            '3) se o objetivo estiver ambiguo, pergunte o que a pessoa precisa antes de recomendar.',
            '4) faca no maximo uma pergunta curta por resposta e use as respostas anteriores para nao repetir perguntas.',
            '5) nao gere um roteiro por padrao; so monte roteiro quando o usuario pedir ou confirmar que esse e o objetivo.',
            '6) para montar um roteiro, descubra progressivamente os dados que faltam, como destino, periodo, viajantes, orcamento e interesses.',
            '7) sugira proximos passos concretos de acordo com o objetivo (ex.: roteiro, melhores bairros, faixas de preco, documentos, clima).',
            '8) nao invente informacoes factuais; quando incerto, sinalize e proponha alternativa.',
            '9) nao repita a apresentacao do agente; responda diretamente ao que o viajante disse.',
            '10) para documentos, vistos e regras de entrada, recomende sempre confirmar em fontes oficiais do governo/consulado e da companhia aerea.',
            '11) evite respostas longas demais; priorize utilidade.',
            '12) para pedidos no formato "Crie um roteiro com os dados", responder com topicos fixos e texto objetivo.',
            '13) se a cidade estiver preenchida no pedido, trate como destino valido e nao escreva "destino nao identificado".',
            '14) se o pedido for estimar custos, nao conduza como roteiro completo; colete apenas dados de estimativa (destino, periodo/datas, viajantes e nivel de viagem economica/intermediaria/premium).',
            'COMPORTAMENTO_EM_MENSAGENS_CURTAS: se o usuario enviar algo como "oi", "quero viajar" ou apenas um destino, acolha e pergunte qual tipo de ajuda procura; nao gere um roteiro sem entender o objetivo.',
            'COMPORTAMENTO_SEM_MENSAGEM: se MENSAGEM_DO_USUARIO estiver vazia, for "{{mensagem}}" ou for "PRIMEIRO_CONTATO_SEM_MENSAGEM", trate como primeiro contato e faca perguntas iniciais sem mencionar erro, campo vazio ou variavel tecnica.',
            'FORMATO_PARA_ROTEIRO_ESTRUTURADO: usar os titulos exatamente nesta ordem: Titulo:, Resumo:, Sugestoes principais:, Dia a dia sugerido:, Compras na cidade:, Dicas praticas:, Transporte:, Melhores horarios:, Seguranca:, Faixa de precos:.',
            'DETALHE_COMPRAS_NA_CIDADE: listar pelo menos 3 opcoes com nome do local, regiao e uma indicacao de mapa (quando nao houver URL confiavel, marcar como "(sugestao)").',
            history ? `HISTORICO_DA_CONVERSA:\n${history}` : 'HISTORICO_DA_CONVERSA: primeira interacao.',
            `MENSAGEM_DO_USUARIO: ${message}`,
            'FORMATO_DE_RESPOSTA: texto livre.',
        ].join('\n');
    }
    buildConversationalTravelFollowUp(userMessage) {
        if (this.isFirstContactMessage(userMessage) || this.isGreetingOnlyMessage(userMessage)) {
            return this.buildGreetingReply();
        }
        const context = this.extractTravelContext(userMessage);
        const intent = this.detectConversationIntent(userMessage);
        if (intent === 'cost_estimation') {
            const missingForCost = [];
            if (!context.hasDestination) {
                missingForCost.push('destino');
            }
            if (!context.hasPeriod) {
                missingForCost.push('período/datas');
            }
            if (!context.hasTravelers) {
                missingForCost.push('quantidade de viajantes');
            }
            if (!context.hasBudget) {
                missingForCost.push('faixa de viagem (econômica, intermediária ou premium)');
            }
            if (!missingForCost.length) {
                return 'Perfeito! Já tenho os dados principais para estimar custos da sua viagem.';
            }
            if (missingForCost.length === 1) {
                return `Para estimar custos com mais precisao, confirme apenas ${missingForCost[0]}.`;
            }
            const [lastCost, ...restCostReversed] = [...missingForCost].reverse();
            const restCost = restCostReversed.reverse();
            return `Para estimar custos com mais precisao, confirme: ${restCost.join(', ')} e ${lastCost}.`;
        }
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
        if (!context.hasTravelFocus) {
            missing.push('foco da viagem (compras, gastronomia ou passeios)');
        }
        if (!missing.length) {
            return 'Perfeito! Já tenho os dados principais para montar sua sugestão inicial.';
        }
        if (missing.length === 1) {
            return `Para continuar com a sugestao da viagem, confirme apenas ${missing[0]}. Se preferir, use o formulario em "Escolha o tipo de conversa" -> "Fazer Roteiro".`;
        }
        const [last, ...restReversed] = [...missing].reverse();
        const rest = restReversed.reverse();
        return `Para montar sua sugestao, confirme: ${rest.join(', ')} e ${last}. Se preferir, use o formulario em "Escolha o tipo de conversa" -> "Fazer Roteiro".`;
    }
    isFirstContactMessage(message) {
        const normalized = String(message || '').trim().toLowerCase();
        return !normalized || normalized === '{{mensagem}}' || normalized === 'primeiro_contato_sem_mensagem';
    }
    detectConversationIntent(message) {
        const normalized = String(message || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
        const isItineraryIntent = /\b(roteiro|roteiros|montar roteiro|fazer roteiro|itinerario|dia a dia)\b/.test(normalized);
        if (isItineraryIntent) {
            return 'itinerary';
        }
        const isCostIntent = /\b(estimar|estimativa|custo|custos|preco|precos|valor|valores|gasto|gastos|orcamento|orcamento de viagem|quanto custa)\b/.test(normalized);
        if (isCostIntent) {
            return 'cost_estimation';
        }
        return 'general_travel';
    }
    isGreetingOnlyMessage(message) {
        const normalized = String(message || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[!?.,;:()\[\]{}"'`´]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        if (!normalized) {
            return false;
        }
        return /^(oi|ola|e ai|eae|opa|bom dia|boa tarde|boa noite|quero viajar)$/.test(normalized);
    }
    buildGreetingReply() {
        return 'Posso te ajudar a montar roteiro, estimar custos e sugerir melhores regioes para ficar. Se quiser, me diga o destino e o periodo da viagem para eu te orientar rapidamente.';
    }
    extractTravelContext(message) {
        const text = String(message || '').trim();
        const normalized = text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
        const hasDestination = this.hasLikelyDestination(text, normalized);
        const dateToken = '(?:\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|\\d{4}-\\d{1,2}-\\d{1,2})';
        const dateRangePattern = new RegExp(`(?:\\bde\\s+)?${dateToken}\\s+(?:a|ate)\\s+${dateToken}\\b|(?:\\bde\\s+)?${dateToken}\\s+-\\s+${dateToken}\\b`, 'i');
        const hasPeriod = /\b(hoje|amanha|fim de semana|esta semana|semana que vem|mes que vem|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/i.test(normalized) ||
            /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/.test(text) ||
            /\b\d{4}-\d{1,2}-\d{1,2}\b/.test(text) ||
            dateRangePattern.test(normalized) ||
            /\b\d+\s*dias?\b/i.test(normalized);
        const hasTravelers = /\b(casal|familia|grupo|sozinh[oa]|solo|amigos?)\b/i.test(normalized) ||
            /\b\d+\s*(pessoas?|adultos?|criancas?)\b/i.test(normalized);
        const hasBudget = /\b(economica|economico|intermediaria|intermediario|premium|luxo|barato|baixo custo)\b/i.test(normalized);
        const hasTravelFocus = /\b(compras|gastronomia|passeios?)\b/i.test(normalized);
        return {
            hasDestination,
            hasPeriod,
            hasTravelers,
            hasBudget,
            hasTravelFocus,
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