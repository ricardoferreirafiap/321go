import { Orcamento } from './types';

const DEFAULT_API_BASE = 'http://localhost:3001/api';

function getApiBase() {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  const base = configured && configured.length > 0 ? configured : DEFAULT_API_BASE;
  return base.replace(/\/$/, '');
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(`${getApiBase()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });

    const bodyText = await response.text();
    const contentType = response.headers.get('content-type') || '';

    if (!response.ok) {
      let message = `Erro ao consultar API (${response.status}).`;
      try {
        const body = JSON.parse(bodyText) as { error?: string; message?: string };
        message = body.error || body.message || message;
      } catch {
        // Keep default message for non-json error responses.
      }
      throw new Error(message);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    if (!contentType.includes('application/json')) {
      throw new Error('Resposta invalida da API. Era esperado JSON.');
    }

    return JSON.parse(bodyText) as T;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Tempo limite excedido ao consultar a API.');
    }

    if (error instanceof Error) {
      throw error;
    }

    throw new Error('Falha inesperada na comunicacao com a API.');
  } finally {
    clearTimeout(timeoutId);
  }
}

export function listarOrcamentos() {
  return request<Orcamento[]>('/orcamentos');
}

