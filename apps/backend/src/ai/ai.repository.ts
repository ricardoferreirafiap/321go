import { Injectable } from '@nestjs/common';

export type AiProvider = 'openai' | 'groq' | 'gemini' | 'cloudflare' | 'wonderful';

export type AiMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type AiDocumentAttachment = {
  nome: string;
  tipo: string;
  conteudo: string;
};

type WonderfulWebhookCreateResponse = {
  data?: {
    id?: string;
  };
  error?: {
    message?: string;
  };
};

type WonderfulTaskResponse = {
  data?: {
    task?: {
      status?: string;
      resolution_summary?: unknown;
      [key: string]: unknown;
    };
  };
  error?: {
    message?: string;
  };
};

type WonderfulResolutionSummary = {
  status?: string;
  missing_information?: unknown;
  [key: string]: unknown;
};

type WonderfulTimingProfile = {
  profile: 'default' | 'experiences' | 'itinerary' | 'voucher';
  pollIntervalEnvKey?: string;
  timeoutEnvKey?: string;
  defaultTimeoutMs?: number;
};

export class AiRepositoryError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number,
  ) {
    super(message);
  }
}

@Injectable()
export class AiRepository {
  async generateReply(provider: AiProvider, messages: AiMessage[], source?: string): Promise<string> {
    void provider;
    return this.callWonderfulAgent(messages, source);
  }

  async analyzeDocument(prompt: string, attachments: AiDocumentAttachment[], source: string): Promise<string> {
    const payload = {
      tipoSolicitacao: 'analise_voucher',
      formatoResposta: 'json',
      prompt,
      arquivos: attachments,
      source: this.normalizePayloadSource(source),
    };

    return this.callWonderfulAgent([{ role: 'user', content: prompt }], source, payload);
  }

  async analyzeVoucherDocument(prompt: string, attachments: AiDocumentAttachment[], source: string): Promise<string> {
    const webhookUrl = (
      process.env.WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_URL ||
      process.env.WONDERFUL_WEBHOOK_URL ||
      ''
    ).trim();
    if (!webhookUrl) {
      throw new AiRepositoryError(
        'Webhook da Wonderful nao configurado. Defina WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_URL ou WONDERFUL_WEBHOOK_URL.',
        'WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_MISSING',
        500,
      );
    }

    const documentAnalysisPrompt = [
      'TIPO DE SOLICITACAO: analise_arquivos_voucher.',
      'Analise todos os arquivos anexados e preencha o voucher usando exatamente o esquema JSON e os nomes de campos definidos no prompt recebido.',
      'Inclua todas as chaves do esquema, mesmo quando o valor estiver ausente; use o valor vazio definido pelo esquema e preserve os tipos dos campos.',
      'Esta tarefa e exclusivamente de leitura e extracao documental. Nao gere roteiro, nao recomende destinos, nao responda como agente conversacional e nao solicite informacoes adicionais.',
      'Use somente informacoes explicitas nos anexos. Nao invente, deduza, corrija nem complete dados. Se documentos divergirem sobre um campo, use o valor vazio desse campo.',
      'Copie moedas, valores, codigos, nomes e demais textos como aparecem no documento, exceto quando o proprio prompt definir explicitamente um formato, como datas em AAAA-MM-DD ou horarios em HH:MM.',
      'Retorne somente um objeto JSON valido com todas as chaves do esquema. Nao use Markdown, cercas de codigo, comentarios nem texto antes ou depois do JSON.',
      '',
      prompt,
    ].join('\n');

    const documentPayload = {
      tipoSolicitacao: 'analise_arquivos_voucher',
      prompt: documentAnalysisPrompt,
      arquivos: attachments,
    };

    return this.callWonderfulAgent(
      [{ role: 'user', content: documentAnalysisPrompt }],
      source,
      { payload: documentPayload },
      webhookUrl,
    );
  }

  private async callWonderfulAgent(
    messages: AiMessage[],
    source?: string,
    payloadOverride?: Record<string, unknown>,
    webhookUrlOverride?: string,
  ): Promise<string> {
    const webhookUrl = (webhookUrlOverride || process.env.WONDERFUL_WEBHOOK_URL || '').trim();
    const webhookSecret = (
      (webhookUrlOverride && process.env.WONDERFUL_DOCUMENT_ANALYSIS_WEBHOOK_SECRET) ||
      process.env.WONDERFUL_WEBHOOK_SECRET ||
      ''
    ).trim();
    const baseUrl = this.resolveWonderfulBaseUrl(webhookUrl);
    const apiKey = (process.env.WONDERFUL_API_KEY || '').trim();
    const workspaceId = (process.env.WONDERFUL_WORKSPACE_ID || '').trim();

    if (!webhookUrl || !baseUrl || !apiKey || !workspaceId) {
      throw new AiRepositoryError(
        'Configuracao da Wonderful incompleta. Verifique WONDERFUL_WEBHOOK_URL, WONDERFUL_BASE_URL (ou URL valida no webhook), WONDERFUL_API_KEY e WONDERFUL_WORKSPACE_ID.',
        'WONDERFUL_CONFIG_MISSING',
        500,
      );
    }

    const payload = payloadOverride || this.buildWonderfulPayload(messages, source);
    const requestPayload =
      payload.payload && typeof payload.payload === 'object' && !Array.isArray(payload.payload)
        ? (payload.payload as Record<string, unknown>)
        : payload;
    const timingProfile = this.resolveWonderfulTimingProfile(source, payload);
    const shouldLogWebhookDebug = String(process.env.WONDERFUL_DEBUG_PAYLOAD || '').trim() === '1';
    const serializedPayload = JSON.stringify(payload);

    if (requestPayload.tipoSolicitacao === 'analise_arquivos_voucher') {
      const attachments = Array.isArray(requestPayload.arquivos) ? requestPayload.arquivos : [];
      console.log('[Wonderful][DocumentAnalysis][RequestMetadata]', {
        contentType: 'application/json',
        payloadBytes: Buffer.byteLength(serializedPayload),
        envelopeKeys: Object.keys(payload),
        payloadKeys: Object.keys(requestPayload),
        tipoSolicitacao: requestPayload.tipoSolicitacao,
        attachmentCount: attachments.length,
        attachmentCharacters: attachments.map((attachment) => {
          if (!attachment || typeof attachment !== 'object') {
            return 0;
          }
          const content = (attachment as Record<string, unknown>).conteudo;
          return typeof content === 'string' ? content.length : 0;
        }),
      });
    }

    if (shouldLogWebhookDebug) {
      console.log('[Wonderful][Webhook][Request]', {
        webhookUrl,
        source: source || null,
        payload: this.sanitizePayloadForLog(payload),
      });
    }

    let createResponse: Response;
    try {
      createResponse = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(webhookSecret ? { 'X-Webhook-Secret': webhookSecret } : {}),
        },
        body: serializedPayload,
      });
    } catch (error) {
      const cause = error instanceof Error ? error.cause : undefined;
      const causeDetails =
        cause && typeof cause === 'object'
          ? {
              name: 'name' in cause && typeof cause.name === 'string' ? cause.name : undefined,
              code: 'code' in cause && typeof cause.code === 'string' ? cause.code : undefined,
              syscall: 'syscall' in cause && typeof cause.syscall === 'string' ? cause.syscall : undefined,
            }
          : {};
      console.error('[Wonderful][Webhook][NetworkError]', {
        name: error instanceof Error ? error.name : 'UnknownError',
        ...causeDetails,
      });
      throw new AiRepositoryError('Falha ao conectar ao webhook da Wonderful.', 'AI_PROVIDER_UNAVAILABLE', 502);
    }

    const createParsed = await this.readPayload<WonderfulWebhookCreateResponse>(createResponse);
    if (requestPayload.tipoSolicitacao === 'analise_arquivos_voucher') {
      console.log('[Wonderful][DocumentAnalysis][CreateTaskMetadata]', {
        status: createResponse.status,
        ok: createResponse.ok,
        responseBytes: Buffer.byteLength(createParsed.text),
      });
    }
    if (shouldLogWebhookDebug) {
      console.log('[Wonderful][Webhook][CreateTask]', {
        status: createResponse.status,
        ok: createResponse.ok,
        response: this.sanitizePayloadForLog(createParsed.json || createParsed.text),
      });
    }

    if (!createResponse.ok) {
      throw new AiRepositoryError(
        createParsed.json?.error?.message || createParsed.text || 'Falha ao iniciar tarefa na Wonderful.',
        'WONDERFUL_REQUEST_FAILED',
        createResponse.status || 502,
      );
    }

    const taskId = String(createParsed.json?.data?.id || '').trim();
    if (!taskId) {
      throw new AiRepositoryError('Wonderful nao retornou o id da tarefa.', 'WONDERFUL_INVALID_RESPONSE', 502);
    }

    if (shouldLogWebhookDebug) {
      console.log('[Wonderful][Webhook][TaskId]', { taskId });
    }

    const pollIntervalMs = this.resolveWonderfulPollIntervalMs(timingProfile.pollIntervalEnvKey);
    const maxAttempts = this.resolveWonderfulMaxAttempts(
      pollIntervalMs,
      timingProfile.timeoutEnvKey,
      timingProfile.defaultTimeoutMs,
      timingProfile.profile === 'itinerary',
    );
    const taskUrl = `${baseUrl}/api/v1/tasks/${encodeURIComponent(taskId)}`;
    const pollingTimeoutMs =
      timingProfile.profile === 'itinerary'
        ? this.resolveWonderfulTimeoutMs(timingProfile.timeoutEnvKey, timingProfile.defaultTimeoutMs)
        : maxAttempts * pollIntervalMs;
    const pollingDeadline = Date.now() + pollingTimeoutMs;

    for (let attempt = 0; attempt < maxAttempts && Date.now() < pollingDeadline; attempt++) {
      if (attempt > 0) {
        const remainingMs = pollingDeadline - Date.now();
        if (remainingMs <= 0) break;
        await this.sleep(Math.min(pollIntervalMs, remainingMs));
      }

      const remainingMs = pollingDeadline - Date.now();
      if (remainingMs <= 0) break;

      let taskResponse: Response;
      try {
        taskResponse = await fetch(taskUrl, {
          method: 'GET',
          headers: {
            'x-api-key': apiKey,
            'x-workspace-id': workspaceId,
          },
          ...(timingProfile.profile === 'itinerary'
            ? { signal: AbortSignal.timeout(remainingMs) }
            : {}),
        });
      } catch {
        if (timingProfile.profile === 'itinerary' && Date.now() >= pollingDeadline) {
          break;
        }
        throw new AiRepositoryError('Falha ao consultar tarefa na Wonderful.', 'AI_PROVIDER_UNAVAILABLE', 502);
      }

      const taskParsed = await this.readPayload<WonderfulTaskResponse>(taskResponse);
      if (shouldLogWebhookDebug) {
        console.log('[Wonderful][Webhook][Poll]', {
          attempt: attempt + 1,
          status: taskResponse.status,
          ok: taskResponse.ok,
          response: this.sanitizePayloadForLog(taskParsed.json || taskParsed.text),
        });
      }

      if (!taskResponse.ok) {
        throw new AiRepositoryError(
          taskParsed.json?.error?.message || taskParsed.text || 'Falha ao consultar status da tarefa na Wonderful.',
          'WONDERFUL_REQUEST_FAILED',
          taskResponse.status || 502,
        );
      }

      const status = String(taskParsed.json?.data?.task?.status || '').toLowerCase();
      if (status === 'completed') {
        const summary = taskParsed.json?.data?.task?.resolution_summary;
        const parsedSummary = this.parseWonderfulSummary(summary);
        if (requestPayload.tipoSolicitacao === 'analise_arquivos_voucher') {
          console.log('[Wonderful][DocumentAnalysis][TaskResultMetadata]', {
            httpStatus: taskResponse.status,
            taskStatus: status,
            summaryType: Array.isArray(summary) ? 'array' : typeof summary,
            summaryCharacters: typeof summary === 'string' ? summary.length : undefined,
            summaryKeys:
              parsedSummary && typeof parsedSummary === 'object' ? Object.keys(parsedSummary) : [],
            resolutionStatus: String(parsedSummary?.status || '').toLowerCase() || null,
            hasMissingInformation: Boolean(parsedSummary?.missing_information),
          });
        }
        if (String(parsedSummary?.status || '').toLowerCase() === 'missing_information') {
          const details = this.normalizeMissingInformation(parsedSummary.missing_information);
          throw new AiRepositoryError(
            `A Wonderful solicitou mais informacoes: ${details || 'dados obrigatorios ausentes.'}`,
            'WONDERFUL_MISSING_INFORMATION',
            400,
          );
        }

        const content = this.normalizeWonderfulSummary(summary);
        if (!content) {
          throw new AiRepositoryError('Tarefa concluida sem resolution_summary.', 'WONDERFUL_INVALID_RESPONSE', 502);
        }
        if (requestPayload.tipoSolicitacao === 'analise_arquivos_voucher' && !this.isJsonObject(content)) {
          throw new AiRepositoryError(
            'A Wonderful concluiu a tarefa, mas retornou texto em vez do objeto JSON do voucher.',
            'WONDERFUL_DOCUMENT_ANALYSIS_NOT_JSON',
            502,
          );
        }
        return content;
      }

      if (status === 'failed' || status === 'cancelled' || status === 'error') {
        const task = taskParsed.json?.data?.task;
        const reason = this.extractWonderfulFailureReason(task);

        const parsedReasonSummary = this.parseWonderfulSummary(reason);
        if (String(parsedReasonSummary?.status || '').toLowerCase() === 'missing_information') {
          const details = this.normalizeMissingInformation(parsedReasonSummary?.missing_information);
          throw new AiRepositoryError(
            `A Wonderful solicitou mais informacoes: ${details || 'dados obrigatorios ausentes.'}`,
            'WONDERFUL_MISSING_INFORMATION',
            400,
          );
        }

        const detail = reason ? ` Detalhe: ${reason}` : '';
        throw new AiRepositoryError(
          `A tarefa da Wonderful falhou.${detail}`,
          'WONDERFUL_REQUEST_FAILED',
          502,
        );
      }
    }

    throw new AiRepositoryError('Tempo limite ao aguardar resposta da Wonderful.', 'WONDERFUL_TIMEOUT', 504);
  }

  private buildWonderfulPayload(messages: AiMessage[], technicalSource?: string): Record<string, unknown> {
    const userMessages = messages.filter((message) => message.role === 'user').map((message) => message.content);
    const promptSource = userMessages[userMessages.length - 1] || messages[messages.length - 1]?.content || '';
    const payloadSource = this.normalizePayloadSource(technicalSource);

    if (this.isVoucherAnalysisPrompt(promptSource)) {
      return {
        tipoSolicitacao: 'analise_voucher',
        formatoResposta: 'json',
        prompt: promptSource,
        ...(payloadSource ? { source: payloadSource } : {}),
      };
    }

    const buscaRestaurante = this.extractLineValue(promptSource, /BUSCA_RESTAURANTE\s*:\s*(.+)/i);
    if (buscaRestaurante) {
      const tipoCozinha = this.extractLineValue(promptSource, /COZINHA\s*:\s*(.+)/i) || 'nao informada';
      const faixaPreco = this.extractLineValue(promptSource, /FAIXA_PRECO\s*:\s*(.+)/i) || 'nao informada';
      const referenciaExplita = this.extractLineValue(promptSource, /REFERENCIA_RESTAURANTE\s*:\s*(.+)/i);
      const referenciaRestaurante = referenciaExplita || this.extractRestaurantReference(buscaRestaurante) || 'nao informada';
      const modoBusca = referenciaRestaurante !== 'nao informada' ? 'nome-restaurante' : 'local-cidade';
      const diasBuscaRaw = this.extractLineValue(promptSource, /\b(\d+)\s*dias?\b|dias?\s*[:=]\s*(\d+)/i, true);
      const diasBusca = diasBuscaRaw ? Number(diasBuscaRaw) : 1;

      return {
        perfil: {
          estilo: 'roteiro gastronomico',
          orcamento: this.mapPriceRangeToBudget(faixaPreco) || this.detectBudget(promptSource),
          viajantes: 'casal',
        },
        destino: buscaRestaurante,
        dias: Number.isFinite(diasBusca) && diasBusca > 0 ? diasBusca : 1,
        preferencias: {
          tipoCozinha,
          faixaPreco,
          referenciaRestaurante,
          modoBusca,
          consultaOriginal: buscaRestaurante,
        },
        ...(payloadSource ? { source: payloadSource } : {}),
      };
    }

    const buscaExperiencias = this.extractLineValue(promptSource, /BUSCA_EXPERIENCIAS?\s*:\s*(.+)/i);
    if (buscaExperiencias) {
      const referenciaAtracao = this.extractLineValue(promptSource, /REFERENCIA_ATRACAO\s*:\s*(.+)/i);

      return {
        perfil: {
          estilo: 'experiencias turisticas',
          orcamento: this.detectBudget(promptSource),
          viajantes: this.detectTravelers(promptSource),
        },
        destino: buscaExperiencias,
        dias: 1,
        preferencias: {
          modoBusca: 'local-cidade-atracao',
          referenciaAtracao: referenciaAtracao || 'nao informada',
          consultaOriginal: buscaExperiencias,
        },
        ...(payloadSource ? { source: payloadSource } : {}),
      };
    }

    if (payloadSource.includes('ai-chat') && !payloadSource.includes('roteiro')) {
      return {
        tipoSolicitacao: 'conversa_viagem',
        mensagem:
          this.extractLineValue(
            promptSource,
            /MENSAGEM_DO_USUARIO:\s*([\s\S]*?)(?:\nFORMATO_DE_RESPOSTA:|$)/i,
          ) || promptSource,
        contexto: promptSource,
        prompt: promptSource,
        ...(payloadSource ? { source: payloadSource } : {}),
      };
    }

    if (this.isStructuredTravelRequestPrompt(promptSource)) {
      const missingFields = this.getStructuredTravelMissingFields(promptSource);
      if (missingFields.length) {
        const [last, ...restReversed] = [...missingFields].reverse();
        const rest = restReversed.reverse();
        const fieldsText = rest.length ? `${rest.join(', ')} e ${last}` : last;

        throw new AiRepositoryError(
          `Para montar o roteiro, preencha no formulario: ${fieldsText}.`,
          'WONDERFUL_MISSING_INFORMATION',
          400,
        );
      }
    }

    const structuredTravelRequest = this.extractStructuredTravelRequest(promptSource);
    if (structuredTravelRequest) {
      const styleParts = [structuredTravelRequest.profile, structuredTravelRequest.focus]
        .map((item) => String(item || '').trim())
        .filter(Boolean);
      const requestProfile = styleParts.join(' - ') || 'nao informado';
      const requestTravelers = structuredTravelRequest.travelers || this.detectTravelers(promptSource);
      const requestBudget = structuredTravelRequest.budget || this.detectBudget(promptSource);
      const requestMessage = this.extractUserMessageFromPrompt(promptSource) || promptSource;
      const webhookContext = {
        pais: structuredTravelRequest.country || 'nao informado',
        estado: structuredTravelRequest.state || 'nao informado',
        cidade: structuredTravelRequest.city || structuredTravelRequest.destination || 'nao informado',
        dataInicio: structuredTravelRequest.startDate || 'nao informado',
        dataFim: structuredTravelRequest.endDate || 'nao informado',
        viajantes: requestTravelers,
        orcamento: requestBudget,
        perfil: requestProfile,
      };

      return {
        ...webhookContext,
        tipoSolicitacao: 'montar_roteiro',
        payload: webhookContext,
        mensagem: [
          requestMessage,
          `Use exatamente as datas informadas: início ${structuredTravelRequest.startDate} e fim ${structuredTravelRequest.endDate}. Preserve o ano; não substitua por datas do ano atual.`,
        ].join('\n\n'),
        prompt: [
          requestMessage,
          `Use exatamente as datas informadas: início ${structuredTravelRequest.startDate} e fim ${structuredTravelRequest.endDate}. Preserve o ano; não substitua por datas do ano atual.`,
        ].join('\n\n'),
        perfilDetalhado: {
          estilo: requestProfile,
          orcamento: requestBudget,
          viajantes: requestTravelers,
        },
        destino: structuredTravelRequest.destination || 'nao informado',
        dias: structuredTravelRequest.days ?? 3,
        ...(payloadSource ? { source: payloadSource } : {}),
      };
    }

    if (payloadSource.includes('roteiro')) {
      const destino = this.extractWonderfulDestination(promptSource);
      const diasRaw = this.extractLineValue(promptSource, /\b(\d+)\s*dias?\b|dias?\s*[:=]\s*(\d+)/i, true);
      const dias = diasRaw ? Number(diasRaw) : 3;
      const perfil = this.extractBlockValue(
        promptSource,
        /-\s*Perfil da viagem selecionado:\s*([\s\S]*?)(?:\n\s*-\s*Diretrizes adicionais|$)/i,
      );
      const datas = Array.from(
        promptSource.matchAll(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/g),
        (match) => this.normalizeDateToIso(match[1]),
      )
        .filter(Boolean)
        .sort();
      const contextoViagem = {
        destino: destino || 'nao informado',
        dataInicio: datas[0] || 'nao informado',
        dataFim: datas[datas.length - 1] || 'nao informado',
        viajantes: this.detectTravelers(promptSource),
        orcamento: this.detectBudget(promptSource),
        perfil: perfil || 'nao informado',
        preferencias: { instrucoes: promptSource },
      };

      return {
        ...contextoViagem,
        tipoSolicitacao: 'montar_roteiro',
        mensagem: promptSource,
        prompt: promptSource,
        payload: contextoViagem,
        perfilDetalhado: {
          estilo: contextoViagem.perfil,
          orcamento: contextoViagem.orcamento,
          viajantes: contextoViagem.viajantes,
        },
        dias: Number.isFinite(dias) && dias > 0 ? dias : 3,
        ...(payloadSource ? { source: payloadSource } : {}),
      };
    }

    const destino = this.extractWonderfulDestination(promptSource);
    const diasRaw = this.extractLineValue(promptSource, /\b(\d+)\s*dias?\b|dias?\s*[:=]\s*(\d+)/i, true);
    const dias = diasRaw ? Number(diasRaw) : null;
    const perfil = this.extractBlockValue(promptSource, /-\s*Perfil da viagem selecionado:\s*([\s\S]*?)(?:\n\s*-\s*Diretrizes adicionais|$)/i);

    return {
      perfil: {
        estilo: perfil || 'nao informado',
        orcamento: this.detectBudget(promptSource),
        viajantes: this.detectTravelers(promptSource),
      },
      destino: destino || 'nao informado',
      dias: Number.isFinite(dias) && (dias as number) > 0 ? dias : 3,
      ...(payloadSource ? { source: payloadSource } : {}),
    };
  }

  private isStructuredTravelRequestPrompt(source: string): boolean {
    return /crie\s+um\s+roteiro\s+com\s+os\s+dados/i.test(source) || /data\s+da\s+viagem\s*[:=]/i.test(source);
  }

  private getStructuredTravelMissingFields(source: string): string[] {
    const destinationRaw = this.extractLineValue(source, /destino\s*[:=]?\s*([^;\n]+)/i);
    const destination = this.normalizeDestinationCandidate(destinationRaw);
    const destinationParts = this.splitDestinationParts(destination);
    const dateRangeMatch = source.match(
      /data\s+da\s+viagem\s*[:=]?\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:a|ate|-)\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i,
    );
    const startDate = this.normalizeDateToIso(String(dateRangeMatch?.[1] || '').trim());
    const endDate = this.normalizeDateToIso(String(dateRangeMatch?.[2] || '').trim());
    const travelers = String(this.extractLineValue(source, /viajantes?\s*[:=]?\s*([^;\n]+)/i) || '').trim();
    const budget = String(this.extractLineValue(source, /faixa\s+de\s+or[cç]amento\s*[:=]?\s*([^;\n]+)/i) || '').trim();
    const profile = String(this.extractLineValue(source, /perfil\s+da\s+viagem\s*[:=]?\s*([^;\n]+)/i) || '').trim();
    const focus = String(this.extractLineValue(source, /foco\s+da\s+viagem\s*[:=]?\s*([^;\n]+)/i) || '').trim();

    const missing: string[] = [];

    if (!destinationParts.country || !destinationParts.state || !destinationParts.city) {
      missing.push('destino (pais, estado e cidade)');
    }
    if (!startDate || !endDate) {
      missing.push('data da viagem (inicio e fim)');
    }
    if (!travelers) {
      missing.push('viajantes');
    }
    if (!budget) {
      missing.push('faixa de orcamento');
    }
    if (!profile) {
      missing.push('perfil da viagem');
    }
    if (!focus) {
      missing.push('foco da viagem');
    }

    return missing;
  }

  private normalizePayloadSource(source?: string): string {
    return String(source || '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 120);
  }

  private isVoucherAnalysisPrompt(source: string): boolean {
    const normalized = String(source || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    return (
      normalized.includes('formato json esperado') ||
      normalized.includes('retorne apenas o objeto json') ||
      normalized.includes('analise o contexto de um arquivo') ||
      normalized.includes('extraia todas as informacoes disponiveis no documento')
    );
  }

  private extractWonderfulDestination(source: string): string {
    const fromRestaurantSearch = this.extractLineValue(source, /BUSCA_RESTAURANTE\s*:\s*(.+)/i);
    const fromPacotes = this.extractLineValue(
      source,
      /-\s*Destino\(s\)\s*priorizados\s*dos\s*pacotes[^:]*:\s*(.+)/i,
    );
    const fromPrincipal = this.extractLineValue(source, /-\s*Destino principal:\s*(.+)/i);
    const fromVoos = this.extractLineValue(source, /-\s*Destino\(s\)\s*dos\s*voos:\s*(.+)/i);
    const fromIdaArrow = this.extractLineValue(
      source,
      /\bIda:\s*[^\n|]*?->\s*([^\n|]+?)(?:\s+em\s+\d{2}\/\d{2}\/\d{4}|\||$)/i,
    );

    const candidates = [fromRestaurantSearch, fromPacotes, fromPrincipal, fromVoos, fromIdaArrow]
      .map((item) => this.normalizeDestinationCandidate(item))
      .filter(Boolean);

    return candidates[0] || '';
  }

  private extractStructuredTravelRequest(source: string): {
    country: string;
    state: string;
    city: string;
    destination: string;
    startDate: string;
    endDate: string;
    travelers: string;
    budget: string;
    profile: string;
    focus: string;
    days: number | null;
  } | null {
    const destinationRaw = this.extractLineValue(source, /destino\s*[:=]?\s*([^;\n]+)/i);
    const dateRangeMatch = source.match(
      /data\s+da\s+viagem\s*[:=]?\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\s*(?:a|ate|-)\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i,
    );
    const startDateRaw = String(dateRangeMatch?.[1] || '').trim();
    const endDateRaw = String(dateRangeMatch?.[2] || '').trim();
    const travelersRaw = this.extractLineValue(source, /viajantes?\s*[:=]?\s*([^;\n]+)/i);
    const budgetRaw = this.extractLineValue(source, /faixa\s+de\s+or[cç]amento\s*[:=]?\s*([^;\n]+)/i);
    const profileRaw = this.extractLineValue(source, /perfil\s+da\s+viagem\s*[:=]?\s*([^;\n]+)/i);
    const focusRaw = this.extractLineValue(source, /foco\s+da\s+viagem\s*[:=]?\s*([^;\n]+)/i);

    const destination = this.normalizeDestinationCandidate(destinationRaw);
    const destinationParts = this.splitDestinationParts(destination);
    const travelers = String(travelersRaw || '').trim();
    const profile = String(profileRaw || '').trim();
    const focus = String(focusRaw || '').trim();
    const budget = this.detectBudget(budgetRaw || source);
    const days = this.computeTripDays(startDateRaw, endDateRaw);
    const startDate = this.normalizeDateToIso(startDateRaw);
    const endDate = this.normalizeDateToIso(endDateRaw);

    const hasStructuredMarker = /crie\s+um\s+roteiro\s+com\s+os\s+dados/i.test(source) || /data\s+da\s+viagem\s*[:=]/i.test(source);
    const hasUsefulData = !!(destination || travelers || budgetRaw || profile || focus || days);

    if (!hasStructuredMarker || !hasUsefulData) {
      return null;
    }

    return {
      country: destinationParts.country,
      state: destinationParts.state,
      city: destinationParts.city,
      destination,
      startDate,
      endDate,
      travelers,
      budget,
      profile,
      focus,
      days,
    };
  }

  private splitDestinationParts(destination: string): {
    country: string;
    state: string;
    city: string;
  } {
    const cleaned = String(destination || '').trim();
    if (!cleaned) {
      return { country: '', state: '', city: '' };
    }

    const slashParts = cleaned
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean);

    if (slashParts.length >= 3) {
      return {
        country: slashParts[0],
        state: slashParts[1],
        city: slashParts[2],
      };
    }

    if (slashParts.length === 2) {
      return {
        country: slashParts[0],
        state: slashParts[1],
        city: slashParts[1],
      };
    }

    return {
      country: '',
      state: '',
      city: cleaned,
    };
  }

  private extractUserMessageFromPrompt(prompt: string): string {
    const match = String(prompt || '').match(/MENSAGEM_DO_USUARIO:\s*([\s\S]*)$/i);
    return String(match?.[1] || '').trim();
  }

  private computeTripDays(startRaw: string, endRaw: string): number | null {
    const start = this.parseTravelDate(startRaw);
    const end = this.parseTravelDate(endRaw);

    if (!start || !end || end < start) {
      return null;
    }

    const diffMs = end.getTime() - start.getTime();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const diffDays = Math.floor(diffMs / oneDayMs) + 1;

    return Number.isFinite(diffDays) && diffDays > 0 ? diffDays : null;
  }

  private parseTravelDate(value: string): Date | null {
    const raw = String(value || '').trim();
    if (!raw) return null;

    const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
      const year = Number(isoMatch[1]);
      const month = Number(isoMatch[2]) - 1;
      const day = Number(isoMatch[3]);
      const date = new Date(Date.UTC(year, month, day));
      if (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month &&
        date.getUTCDate() === day
      ) {
        return date;
      }
      return null;
    }

    const brMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!brMatch) return null;

    const day = Number(brMatch[1]);
    const month = Number(brMatch[2]) - 1;
    const year = Number(brMatch[3].length === 2 ? `20${brMatch[3]}` : brMatch[3]);
    const date = new Date(Date.UTC(year, month, day));

    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month &&
      date.getUTCDate() === day
    ) {
      return date;
    }

    return null;
  }

  private normalizeDateToIso(value: string): string {
    const date = this.parseTravelDate(value);
    if (!date) {
      return '';
    }

    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private resolveWonderfulBaseUrl(webhookUrl: string): string {
    const configured = (process.env.WONDERFUL_BASE_URL || '').trim().replace(/\/+$/g, '');
    if (configured) {
      return configured;
    }

    const rawWebhook = String(webhookUrl || '').trim();
    if (!rawWebhook) {
      return '';
    }

    try {
      const parsed = new URL(rawWebhook);
      return parsed.origin.replace(/\/+$/g, '');
    } catch {
      return '';
    }
  }

  private normalizeDestinationCandidate(value: string): string {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';

    const cleaned = trimmed
      .replace(/^destino\s*[:\-]\s*/i, '')
      .replace(/^\*+|\*+$/g, '')
      .trim();

    const normalized = cleaned
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    if (
      normalized === 'nao informado' ||
      normalized === 'nao informada' ||
      normalized === 'destino nao informado' ||
      normalized === 'destino nao informada'
    ) {
      return '';
    }

    return cleaned;
  }

  private extractLineValue(input: string, pattern: RegExp, captureAnyGroup = false): string {
    const match = input.match(pattern);
    if (!match) return '';
    if (captureAnyGroup) {
      const group = match.slice(1).find((item) => item && item.trim());
      return (group || '').trim();
    }
    return String(match[1] || '').trim();
  }

  private extractBlockValue(input: string, pattern: RegExp): string {
    const match = input.match(pattern);
    if (!match) return '';
    return String(match[1] || '').replace(/\s+/g, ' ').trim();
  }

  private detectBudget(input: string): string {
    const normalized = input.toLowerCase();
    if (normalized.includes('economic')) return 'economico';
    if (normalized.includes('econ')) return 'economico';
    if (normalized.includes('luxo')) return 'luxo';
    if (normalized.includes('premium')) return 'premium';
    return 'intermediario';
  }

  private detectTravelers(input: string): string {
    const normalized = input.toLowerCase();
    if (normalized.includes('crianca') || normalized.includes('crian')) return 'familia com criancas';
    if (normalized.includes('casal')) return 'casal';
    if (normalized.includes('grupo')) return 'grupo';
    if (normalized.includes('solo')) return 'viajante solo';
    return 'nao informado';
  }

  private mapPriceRangeToBudget(priceRange: string): string {
    const normalized = String(priceRange || '').trim();
    if (normalized === '$') return 'economico';
    if (normalized === '$$$') return 'luxo';
    if (normalized === '$$') return 'intermediario';
    return '';
  }

  private extractRestaurantReference(query: string): string {
    const normalizedQuery = String(query || '').trim();
    if (!normalizedQuery) return '';

    const quoted = normalizedQuery.match(/"([^"]+)"/) || normalizedQuery.match(/'([^']+)'/);
    if (quoted?.[1]) {
      return String(quoted[1]).trim();
    }

    const prefixed = normalizedQuery.match(
      /\b(?:restaurante|bistro|bistrô|cantina|churrascaria|pizzaria|bar)\s+([a-zA-ZÀ-ÿ0-9 .&'\-]{3,})/i,
    );
    if (prefixed?.[1]) {
      return String(prefixed[1]).trim();
    }

    return '';
  }

  private normalizeWonderfulSummary(summary: unknown): string {
    if (!summary) return '';
    if (typeof summary === 'string') return summary.trim();
    try {
      return JSON.stringify(summary, null, 2);
    } catch {
      return String(summary);
    }
  }

  private parseWonderfulSummary(summary: unknown): WonderfulResolutionSummary | null {
    if (!summary) return null;

    if (typeof summary === 'object') {
      return summary as WonderfulResolutionSummary;
    }

    if (typeof summary !== 'string') {
      return null;
    }

    const trimmed = summary.trim();
    if (!trimmed) {
      return null;
    }

    try {
      const parsed = JSON.parse(trimmed) as WonderfulResolutionSummary;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }

  private isJsonObject(value: string): boolean {
    try {
      const parsed: unknown = JSON.parse(value);
      return Boolean(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
    } catch {
      return false;
    }
  }

  private normalizeMissingInformation(missing: unknown): string {
    if (!missing) return '';
    if (Array.isArray(missing)) {
      return missing.map((item) => String(item).trim()).filter(Boolean).join(', ');
    }
    if (typeof missing === 'string') return missing.trim();
    try {
      return JSON.stringify(missing);
    } catch {
      return String(missing);
    }
  }

  private extractWonderfulFailureReason(task: Record<string, unknown> | undefined): string {
    if (!task) return '';

    const possibleKeys = [
      'failure_reason',
      'fail_reason',
      'error_message',
      'error',
      'message',
      'last_error',
      'status_detail',
      'status_message',
      'resolution_summary',
    ];

    for (const key of possibleKeys) {
      const value = task[key];
      if (!value) continue;
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }
      try {
        const serialized = JSON.stringify(value);
        if (serialized && serialized !== '{}') {
          return serialized;
        }
      } catch {
        // Ignore serialization issues and continue with next key.
      }
    }

    return '';
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private resolveWonderfulPollIntervalMs(profileEnvKey?: string): number {
    const profileRaw = profileEnvKey ? Number(process.env[profileEnvKey] || 0) : 0;
    const raw = profileRaw > 0 ? profileRaw : Number(process.env.WONDERFUL_POLL_INTERVAL_MS || 2000);
    if (!Number.isFinite(raw)) return 2000;
    return Math.min(10000, Math.max(1000, Math.floor(raw)));
  }

  private resolveWonderfulMaxAttempts(
    intervalMs: number,
    timeoutProfileEnvKey?: string,
    defaultTimeoutMs?: number,
    ignoreGlobalMaxAttempts = false,
  ): number {
    const raw = ignoreGlobalMaxAttempts ? 0 : Number(process.env.WONDERFUL_MAX_ATTEMPTS || 0);
    if (Number.isFinite(raw) && raw > 0) {
      return Math.max(1, Math.floor(raw));
    }

    const timeoutMs = this.resolveWonderfulTimeoutMs(timeoutProfileEnvKey, defaultTimeoutMs);

    return Math.max(1, Math.ceil(timeoutMs / intervalMs));
  }

  private resolveWonderfulTimeoutMs(timeoutProfileEnvKey?: string, defaultTimeoutMs?: number): number {
    const timeoutProfileRaw = timeoutProfileEnvKey ? Number(process.env[timeoutProfileEnvKey] || 0) : 0;
    const fallbackTimeoutMs = defaultTimeoutMs || Number(process.env.WONDERFUL_TIMEOUT_MS || 30000);
    const timeoutMsRaw = timeoutProfileRaw > 0 ? timeoutProfileRaw : fallbackTimeoutMs;
    const resolvedTimeoutMs = Number.isFinite(timeoutMsRaw) && timeoutMsRaw > 0 ? Math.floor(timeoutMsRaw) : 30000;
    return defaultTimeoutMs ? Math.min(resolvedTimeoutMs, defaultTimeoutMs) : resolvedTimeoutMs;
  }

  private resolveWonderfulTimingProfile(
    source: string | undefined,
    payload: Record<string, unknown>,
  ): WonderfulTimingProfile {
    const normalizedSource = String(source || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const requestPayload =
      payload.payload && typeof payload.payload === 'object' && !Array.isArray(payload.payload)
        ? (payload.payload as Record<string, unknown>)
        : payload;
    const requestType = String(requestPayload.tipoSolicitacao || payload.tipoSolicitacao || '').toLowerCase();

    if (
      requestType === 'analise_voucher' ||
      requestType === 'analise_arquivos_voucher' ||
      normalizedSource.includes('voucher') ||
      normalizedSource.includes('analise_documento')
    ) {
      return {
        profile: 'voucher',
        pollIntervalEnvKey: 'WONDERFUL_POLL_INTERVAL_MS_VOUCHER',
        timeoutEnvKey: 'WONDERFUL_TIMEOUT_MS_VOUCHER',
      };
    }

    if (
      normalizedSource.includes('place-experiences') ||
      normalizedSource.includes('experiencias') ||
      normalizedSource.includes('busca_ia_fallback')
    ) {
      return {
        profile: 'experiences',
        pollIntervalEnvKey: 'WONDERFUL_POLL_INTERVAL_MS_EXPERIENCES',
        timeoutEnvKey: 'WONDERFUL_TIMEOUT_MS_EXPERIENCES',
      };
    }

    if (requestType === 'montar_roteiro' || normalizedSource.includes('roteiro')) {
      return {
        profile: 'itinerary',
        pollIntervalEnvKey: 'WONDERFUL_POLL_INTERVAL_MS_ITINERARY',
        timeoutEnvKey: 'WONDERFUL_TIMEOUT_MS_ITINERARY',
        defaultTimeoutMs: 20 * 60 * 1000,
      };
    }

    return { profile: 'default' };
  }

  private async readPayload<T>(response: Response): Promise<{ json: T | null; text: string }> {
    const raw = await response.text();
    if (!raw) {
      return { json: null, text: '' };
    }

    try {
      return { json: JSON.parse(raw) as T, text: raw };
    } catch {
      return { json: null, text: raw };
    }
  }

  private sanitizePayloadForLog(input: unknown): unknown {
    if (!input || typeof input !== 'object') {
      return input;
    }

    try {
      const clone = JSON.parse(JSON.stringify(input)) as Record<string, unknown>;
      const sensitiveKeys = ['x-api-key', 'apiKey', 'authorization', 'token', 'secret', 'conteudo', 'arquivo'];

      const walk = (value: unknown): unknown => {
        if (!value || typeof value !== 'object') {
          return value;
        }

        if (Array.isArray(value)) {
          return value.map((item) => walk(item));
        }

        const obj = value as Record<string, unknown>;
        for (const key of Object.keys(obj)) {
          const lowerKey = key.toLowerCase();
          if (sensitiveKeys.some((sensitive) => lowerKey.includes(sensitive))) {
            obj[key] = '[redacted]';
            continue;
          }
          obj[key] = walk(obj[key]);
        }
        return obj;
      };

      return walk(clone);
    } catch {
      return '[unserializable]';
    }
  }

}
