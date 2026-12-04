import { API_CONFIG } from './apiConfig';

export interface Cliente {
  id: number;
  nome: string;
  sobrenome: string;
  nomeCompleto: string;
  email: string;
  telefone: string;
  cep: string;
  endereco: string;
  numero: string;
  complemento: string;
  cidade: string;
  estado: string;
  status: 'Ativo' | 'Inativo';
  cpfCnpj: string;
  rg: string;
  dataNascimento: string;
  documentoNome: string;
}

export type ClientePayload = Omit<Cliente, 'id'>;

const API_BASE_URL = API_CONFIG.apiBase;
const REQUEST_TIMEOUT_MS = 30000;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });
  } catch (error) {
    window.clearTimeout(timeoutId);
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`A requisição excedeu ${REQUEST_TIMEOUT_MS / 1000}s. Tente novamente.`);
    }
    throw new Error('Não foi possível conectar ao backend. Verifique se o servidor está rodando e se a URL da API está correta.');
  }

  window.clearTimeout(timeoutId);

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
    if (isLikelyHtml) {
      throw new Error('A rota da API retornou HTML. Verifique a rota do app/api no Vercel.');
    }

    throw new Error(parsedBody?.error || `Erro ao comunicar com o servidor (${response.status}).`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (isLikelyHtml || !contentType.includes('application/json')) {
    throw new Error('Resposta inválida da API: esperado JSON. Verifique a configuração do endpoint /api.');
  }

  return parsedBody as T;
}

export function listarClientes() {
  return request<Cliente[]>('/clientes');
}

export function criarCliente(payload: ClientePayload) {
  return request<Cliente>('/clientes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function atualizarCliente(id: number, payload: ClientePayload) {
  return request<Cliente>(`/clientes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}