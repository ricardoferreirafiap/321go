import { API_CONFIG } from './apiConfig';

export type StatusTarefa = 'Pendente' | 'Em andamento' | 'Concluída' | 'Cancelada';
export type PrioridadeTarefa = 'Alta' | 'Média' | 'Baixa';

export interface Tarefa {
  id: number;
  titulo: string;
  descricao: string;
  responsavel: string;
  prioridade: PrioridadeTarefa;
  status: StatusTarefa;
  prazo: string;
  categoria: string;
}

export type TarefaPayload = Omit<Tarefa, 'id'>;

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
      throw new Error('A rota da API retornou HTML. No Vercel, configure VITE_API_URL para o backend e exclua /api do rewrite para index.html.');
    }

    throw new Error(parsedBody?.error || `Erro ao comunicar com o servidor (${response.status}).`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (isLikelyHtml || !contentType.includes('application/json')) {
    throw new Error('Resposta inválida da API: esperado JSON. Verifique a configuração de deploy do backend.');
  }

  return parsedBody as T;
}

export function listarTarefas() {
  return request<Tarefa[]>('/tarefas');
}

export function criarTarefa(payload: TarefaPayload) {
  return request<Tarefa>('/tarefas', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function atualizarTarefa(id: number, payload: TarefaPayload) {
  return request<Tarefa>(`/tarefas/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function removerTarefa(id: number) {
  return request<void>(`/tarefas/${id}`, {
    method: 'DELETE',
  });
}