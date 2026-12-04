import { API_CONFIG } from './apiConfig';

export type StatusLead = 'Novo' | 'Em Contato' | 'Qualificado' | 'Perdido' | 'Vendido';
export type StatusCrm = 'Novo Lead' | 'Qualificação' | 'Reunião' | 'Follow-ups' | 'Pagos' | 'Nutrição' | 'Finalizados';

export interface Lead {
  id: number;
  nome: string;
  email: string;
  whatsapp: string;
  status: StatusLead;
  statusCrm: StatusCrm;
  viagens: number;
  criadoEm: string;
  atendente: string;
}

export type LeadPayload = Omit<Lead, 'id'>;

export class LeadsApiError extends Error {
  constructor(
    message: string,
    public readonly details: {
      requestId: string;
      method: string;
      url: string;
      elapsedMs: number;
      status?: number;
      responseSnippet?: string;
    },
  ) {
    super(message);
    this.name = 'LeadsApiError';
  }
}

const API_BASE_URL = API_CONFIG.apiBase;
const REQUEST_TIMEOUT_MS = 15000;
const LOCAL_FALLBACK_API_BASE = 'http://localhost:3001/api';

console.log(`[leadsApi] API base configurada: ${API_BASE_URL}`);

async function request<T>(path: string, options?: RequestInit, baseUrl = API_BASE_URL): Promise<T> {
  const method = options?.method ?? 'GET';
  const url = `${baseUrl}${path}`;
  const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  console.info('[leadsApi] Request start', {
    requestId,
    method,
    url,
    timeoutMs: REQUEST_TIMEOUT_MS,
    apiBase: baseUrl,
  });

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Id': requestId,
        ...(options?.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });
  } catch (error) {
    window.clearTimeout(timeoutId);

    if (error instanceof DOMException && error.name === 'AbortError') {
      const elapsedMs = Date.now() - startedAt;
      const apiError = new LeadsApiError('A requisição demorou demais para responder. Tente novamente em alguns segundos.', {
        requestId,
        method,
        url,
        elapsedMs,
      });
      console.error('[leadsApi] Timeout', apiError.details);
      throw apiError;
    }

    const elapsedMs = Date.now() - startedAt;
    const apiError = new LeadsApiError('Não foi possível conectar ao backend. Verifique se o servidor está rodando e se a URL da API está correta.', {
      requestId,
      method,
      url,
      elapsedMs,
    });
    console.error('[leadsApi] Falha de conexão', apiError.details);
    throw apiError;
  }

  window.clearTimeout(timeoutId);

  console.info('[leadsApi] Response headers received', {
    requestId,
    method,
    url,
    status: response.status,
    elapsedMs: Date.now() - startedAt,
  });

  const contentType = response.headers.get('content-type') || '';
  const responseText = await response.text();
  const isLikelyHtml = responseText.trimStart().startsWith('<!DOCTYPE') || responseText.trimStart().startsWith('<html');

  let parsedBody: any = null;
  if (responseText) {
    try {
      parsedBody = JSON.parse(responseText);
    } catch {
      parsedBody = null;
    }
  }

  if (!response.ok) {
    const elapsedMs = Date.now() - startedAt;
    const responseSnippet = responseText.slice(0, 400);
    console.warn(`[leadsApi] ${method} ${url} retornou ${response.status} em ${elapsedMs}ms`);
    if (isLikelyHtml) {
      const apiError = new LeadsApiError('A rota da API retornou HTML. No Vercel, configure VITE_API_URL para o backend e exclua /api do rewrite para index.html.', {
        requestId,
        method,
        url,
        elapsedMs,
        status: response.status,
        responseSnippet,
      });
      console.error('[leadsApi] Resposta HTML inesperada', apiError.details);
      throw apiError;
    }

    const apiError = new LeadsApiError(parsedBody?.error || `Erro ao comunicar com o servidor (${response.status}).`, {
      requestId,
      method,
      url,
      elapsedMs,
      status: response.status,
      responseSnippet,
    });
    console.error('[leadsApi] Erro de resposta', apiError.details);
    throw apiError;
  }

  console.log(`[leadsApi] ${method} ${url} concluido em ${Date.now() - startedAt}ms (requestId: ${requestId})`);

  if (response.status === 204) {
    return undefined as T;
  }

  if (isLikelyHtml || !contentType.includes('application/json')) {
    throw new Error('Resposta inválida da API: esperado JSON. Verifique a configuração de deploy do backend.');
  }

  console.info('[leadsApi] Request finished', {
    requestId,
    method,
    url,
    elapsedMs: Date.now() - startedAt,
  });

  return parsedBody as T;
}

function canUseLocalFallback(baseUrl: string, method: string): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1])$/.test(host);
  const isMutation = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  return isLocalHost && isMutation && !baseUrl.startsWith(LOCAL_FALLBACK_API_BASE);
}

async function requestWithFallback<T>(path: string, options?: RequestInit): Promise<T> {
  const method = options?.method ?? 'GET';

  try {
    return await request<T>(path, options, API_BASE_URL);
  } catch (error) {
    if (!(error instanceof LeadsApiError) || !canUseLocalFallback(API_BASE_URL, method)) {
      throw error;
    }

    console.warn('[leadsApi] Tentando fallback local para mutation', {
      method,
      path,
      originalBase: API_BASE_URL,
      fallbackBase: LOCAL_FALLBACK_API_BASE,
      erroOriginal: error.message,
    });

    return request<T>(path, options, LOCAL_FALLBACK_API_BASE);
  }
}

export function listarLeads() {
  return request<Lead[]>('/leads');
}

export function criarLead(payload: LeadPayload) {
  return requestWithFallback<Lead>('/leads', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function atualizarLead(id: number, payload: LeadPayload) {
  return requestWithFallback<Lead>(`/leads/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function removerLead(id: number) {
  return request<void>(`/leads/${id}`, {
    method: 'DELETE',
  });
}