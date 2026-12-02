import { API_CONFIG } from './apiConfig';

export interface DestinationApiResponseItem {
  id: number;
  data: Record<string, unknown>;
}

export interface HospedagemDestinoResultado {
  placeId: number;
  nome: string;
  local: string;
  endereco: string;
  classificacao: number;
  totalAvaliacoes: number;
  tiposQuarto: string[];
  amenidades: string[];
  precoBase: number;
  photos: string | null;
  linkOperadora: string;
}

export interface HospedagemBuscaResponse {
  itens: HospedagemDestinoResultado[];
  fallback: boolean;
  fallbackReason?: string;
}

export interface ExperienciaDestinoResultado {
  placeId: number;
  nome: string;
  local: string;
  endereco: string | null;
  classificacao: number | null;
  totalAvaliacoes: number | null;
  descricao: string;
  priceLevel: number | string | null;
  urlMaps?: string | null;
}

export interface RestauranteDestinoResultado {
  placeId: number;
  nome: string;
  local: string;
  endereco: string;
  classificacao: number;
  totalAvaliacoes: number;
  telefone: string;
  website: string;
  priceLevel: string | number;
  urlMaps: string;
}

export interface RestauranteBuscaResponse {
  itens: RestauranteDestinoResultado[];
  fallback: boolean;
  fallbackReason?: string;
  missingInformation?: string[];
}

export interface RestauranteBuscaFiltros {
  tipoCozinha?: string;
  faixaPreco?: string;
}

function buildRestauranteFallbackItens(query: string, filtros: RestauranteBuscaFiltros = {}): RestauranteDestinoResultado[] {
  const normalizedQuery = String(query || '').trim() || 'Destino';
  const city = (normalizedQuery.split(',')[0] || normalizedQuery).trim();
  const tipoCozinha = String(filtros?.tipoCozinha || '').trim();
  const faixaPreco = String(filtros?.faixaPreco || '').trim() || '$$';

  const baseNames = [
    'Restaurante Sabor da Cidade',
    'Bistro Panorama',
    'Cantina Bella Notte',
    'Casa Gourmet',
    'Cozinha Raizes',
  ];

  const buildMapsUrl = (name: string, reference: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${reference}`.trim())}`;

  return baseNames.map((baseName, index) => ({
    placeId: index + 1,
    nome: `${baseName} ${city}`,
    local: city,
    endereco: `${city}, Brasil`,
    classificacao: 4.2,
    totalAvaliacoes: 110 + index * 25,
    telefone: '',
    website: '',
    priceLevel: faixaPreco,
    urlMaps: buildMapsUrl(`${baseName} ${city}`, `${city}, Brasil`),
    ...(tipoCozinha ? { tipoCozinha } : {}),
  }));
}

export interface ExperienciaBuscaResponse {
  itens: ExperienciaDestinoResultado[];
  fallback: boolean;
  fallbackReason?: string;
}

export interface BuscarExperienciasDestinoOptions {
  rodada?: number;
  evitarNomes?: string[];
}

const API_BASE_URL = API_CONFIG.apiBase;
const ENABLE_LEGACY_DESTINATIONS_FALLBACK = false;

async function request<T>(path: string): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch {
    throw new Error('Não foi possível conectar ao backend de destinos.');
  }

  const contentType = response.headers.get('content-type') || '';
  const responseText = await response.text();
  const isLikelyHtml = responseText.trimStart().startsWith('<!DOCTYPE') || responseText.trimStart().startsWith('<html');

  let parsedBody: Record<string, unknown> | null = null;
  if (responseText) {
    try {
      parsedBody = JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      parsedBody = null;
    }
  }

  const parsedBodyData = parsedBody ?? {};

  if (!response.ok) {
    if (isLikelyHtml) {
      throw new Error('A rota da API de destinos retornou HTML. Verifique a configuração do backend NestJS.');
    }

    const apiMessage = Array.isArray(parsedBodyData.message)
      ? parsedBodyData.message.join(', ')
      : parsedBodyData.message;

    throw new Error(String(apiMessage || parsedBodyData.error || `Erro ao comunicar com o servidor (${response.status}).`));
  }

  if (isLikelyHtml || !contentType.includes('application/json')) {
    throw new Error('Resposta inválida da API de destinos: esperado JSON.');
  }

  return parsedBody as T;
}

function normalizeText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function getString(data: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return '';
}

function getNumber(data: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const value = data[key];
    const numeric = Number(value);
    if (Number.isFinite(numeric) && numeric > 0) {
      return numeric;
    }
  }

  return 0;
}

function getNullableNumber(value: unknown): number | null {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function getNullableString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function getStringArray(data: Record<string, unknown>, keys: string[]): string[] {
  for (const key of keys) {
    const value = data[key];
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
  }

  return [];
}

function buildSearchableText(data: Record<string, unknown>): string {
  return normalizeText(
    [
      data['nome'],
      data['name'],
      data['titulo'],
      data['title'],
      data['local'],
      data['cidade'],
      data['estado'],
      data['pais'],
      data['endereco'],
      data['descricao'],
      data['tipo'],
      data['categoria'],
    ]
      .filter(Boolean)
      .join(' '),
  );
}

async function fetchDestinations(query: string, limit = 200): Promise<DestinationApiResponseItem[]> {
  const items = await request<DestinationApiResponseItem[]>(`/destinations?limit=${limit}&offset=0`);
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return items;
  }

  return items.filter((item) => buildSearchableText(item.data).includes(normalizedQuery));
}

function buildHospedagemFallbackItens(query: string): HospedagemDestinoResultado[] {
  const normalizedQuery = String(query || '').trim() || 'Destino';
  const city = (normalizedQuery.split(',')[0] || normalizedQuery).trim();

  const baseNames = [
    'Hotel Central',
    'Pousada Vista Mar',
    'Resort Premium',
    'Hotel Boutique',
    'Suítes Executivas',
  ];

  return baseNames.map((baseName, index) => ({
    placeId: index + 1,
    nome: `${baseName} ${city}`,
    local: city,
    endereco: `${city}, Brasil`,
    classificacao: 4.2,
    totalAvaliacoes: 120 + index * 35,
    tiposQuarto: ['Standard', 'Superior', 'Suíte'],
    amenidades: ['Wi-Fi', 'Café da manhã', 'Recepção 24h'],
    precoBase: 320 + index * 40,
    photos: null,
    linkOperadora: '',
  }));
}

function buildExperienciaFallbackItens(query: string): ExperienciaDestinoResultado[] {
  const normalizedQuery = String(query || '').trim() || 'Destino';
  const city = (normalizedQuery.split(',')[0] || normalizedQuery).trim();
  const normalized = normalizeText(normalizedQuery);
  const isCompras = ['compr', 'shopping', 'outlet', 'loja', 'eletron', 'perfume'].some((token) => normalized.includes(token));
  const isParaguai = ['paraguai', 'paraguay', 'ciudad del este', 'salto del guaira'].some((token) => normalized.includes(token));

  const buildMapsUrl = (name: string, reference: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${reference}`.trim())}`;

  const comprasParaguai = [
    { nome: 'Shopping Del Este', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Shopping com variedade de eletrônicos, moda e perfumaria.', priceLevel: '$$' },
    { nome: 'Shopping Paris', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Centro comercial com lojas de marcas e importados.', priceLevel: '$$' },
    { nome: 'SAX Department Store', endereco: 'Avenida San Blas, Ciudad del Este, Paraguai', descricao: 'Loja de departamentos com eletrônicos e perfumaria.', priceLevel: '$$$' },
    { nome: 'Monalisa', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Loja conhecida por perfumes, cosméticos e luxo.', priceLevel: '$$$' },
    { nome: 'Casa Nissei', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Referência em eletrônicos e tecnologia.', priceLevel: '$$' },
    { nome: 'Cellshop', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Importados, eletrônicos e itens de viagem.', priceLevel: '$$' },
    { nome: 'Shopping China', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Importados em geral e grandes marcas.', priceLevel: '$$' },
    { nome: 'Mega Eletrônicos', endereco: 'Microcentro, Ciudad del Este, Paraguai', descricao: 'Lojas especializadas em eletrônicos e acessórios.', priceLevel: '$$' },
    { nome: 'Galeria Jebai Center', endereco: 'Microcentro, Ciudad del Este, Paraguai', descricao: 'Galeria com lojas variadas e oportunidades de compra.', priceLevel: '$' },
    { nome: 'Shopping Vendome', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Opções de lojas de moda, presentes e acessórios.', priceLevel: '$$' },
  ];

  const comprasGenericas = [
    { nome: `Shopping principal de ${city}`, endereco: `Centro, ${city}`, descricao: 'Shopping com lojas de moda, eletrônicos e presentes.', priceLevel: '$$' },
    { nome: `Rua comercial central de ${city}`, endereco: `Centro, ${city}`, descricao: 'Região de lojas populares e comércio de rua.', priceLevel: '$' },
    { nome: `Galeria de importados de ${city}`, endereco: `Área central, ${city}`, descricao: 'Lojas de importados, tecnologia e utilidades.', priceLevel: '$$' },
    { nome: `Outlet de ${city}`, endereco: `Zona comercial, ${city}`, descricao: 'Lojas outlet com promoções e ponta de estoque.', priceLevel: '$$' },
    { nome: `Centro de eletrônicos de ${city}`, endereco: `Distrito comercial, ${city}`, descricao: 'Foco em eletrônicos, celulares e acessórios.', priceLevel: '$$' },
    { nome: `Lojas de perfumaria em ${city}`, endereco: `Centro, ${city}`, descricao: 'Perfumaria e cosméticos com marcas variadas.', priceLevel: '$$$' },
    { nome: `Shopping premium de ${city}`, endereco: `Área nobre, ${city}`, descricao: 'Marcas premium, moda e gastronomia.', priceLevel: '$$$' },
    { nome: `Galeria popular de ${city}`, endereco: `Centro, ${city}`, descricao: 'Lojas populares para compras do dia a dia.', priceLevel: '$' },
    { nome: `Centro de atacado em ${city}`, endereco: `Zona comercial, ${city}`, descricao: 'Compras em volume e preços competitivos.', priceLevel: '$' },
    { nome: `Feira comercial de ${city}`, endereco: `Região central, ${city}`, descricao: 'Variedade de produtos, lembranças e presentes.', priceLevel: '$' },
  ];

  const experienciasGerais = [
    { nome: `Roteiro cultural em ${city}`, endereco: `Centro histórico, ${city}`, descricao: `Experiência cultural alinhada à busca por ${normalizedQuery}.`, priceLevel: '$$' },
    { nome: `Passeio guiado em ${city}`, endereco: `Ponto central, ${city}`, descricao: `Passeio com foco no tema pesquisado: ${normalizedQuery}.`, priceLevel: '$$' },
    { nome: `Experiência gastronômica em ${city}`, endereco: `Região gastronômica, ${city}`, descricao: `Seleção de locais e sabores típicos relacionados ao destino.`, priceLevel: '$$' },
    { nome: `Roteiro de dia completo em ${city}`, endereco: `Área turística, ${city}`, descricao: `Atividades variadas de acordo com o termo pesquisado.`, priceLevel: '$$' },
    { nome: `Experiência local autêntica em ${city}`, endereco: `Bairro tradicional, ${city}`, descricao: `Vivência local com pontos relevantes para visitantes.`, priceLevel: '$$' },
    { nome: `Atividade temática em ${city}`, endereco: `Zona urbana, ${city}`, descricao: `Experiência orientada pelo contexto da busca.`, priceLevel: '$$' },
    { nome: `Circuito urbano em ${city}`, endereco: `Centro, ${city}`, descricao: `Percurso por locais conhecidos e recomendados.`, priceLevel: '$$' },
    { nome: `Passeio de meio período em ${city}`, endereco: `Região central, ${city}`, descricao: `Opção prática para encaixar no roteiro do dia.`, priceLevel: '$' },
    { nome: `Roteiro alternativo em ${city}`, endereco: `Bairros selecionados, ${city}`, descricao: `Sugestões alternativas com foco no interesse pesquisado.`, priceLevel: '$$' },
    { nome: `Experiência recomendada em ${city}`, endereco: `Ponto turístico, ${city}`, descricao: `Opção bem avaliada para complementar o roteiro.`, priceLevel: '$$' },
  ];

  const base = isCompras
    ? (isParaguai ? comprasParaguai : comprasGenericas)
    : experienciasGerais;

  return base.slice(0, 10).map((item, index) => ({
    placeId: index + 1,
    nome: item.nome,
    local: city,
    endereco: item.endereco,
    classificacao: 4.4,
    totalAvaliacoes: 120 + index * 19,
    descricao: item.descricao,
    priceLevel: item.priceLevel,
    urlMaps: buildMapsUrl(item.nome, item.endereco || city),
  }));
}

function completarExperienciasAteDez(itens: ExperienciaDestinoResultado[], query: string): ExperienciaDestinoResultado[] {
  const lista = Array.isArray(itens) ? [...itens] : [];
  if (lista.length >= 10) return lista.slice(0, 10);

  const fallback = buildExperienciaFallbackItens(query);
  const nomes = new Set(lista.map((item) => normalizeText(String(item?.nome || ''))));

  for (const candidato of fallback) {
    const chave = normalizeText(String(candidato.nome || ''));
    if (!chave || nomes.has(chave)) continue;
    nomes.add(chave);
    lista.push(candidato);
    if (lista.length >= 10) break;
  }

  return lista.slice(0, 10);
}

export async function buscarHospedagensDestino(query: string): Promise<HospedagemBuscaResponse> {
  const normalizedQuery = String(query || '').trim();
  if (!normalizedQuery) {
    return { itens: [], fallback: false };
  }

  try {
    const response = await request<{ totalPlaces?: number; options?: HospedagemDestinoResultado[]; fallback?: string }>(
      `/place-lodging?place=${encodeURIComponent(normalizedQuery)}`,
    );

    const options = Array.isArray(response?.options) ? response.options : [];
    const itens = options.slice(0, 10).map((item, index) => ({
      placeId: Number(item?.placeId) || index + 1,
      nome: String(item?.nome || normalizedQuery),
      local: String(item?.local || normalizedQuery),
      endereco: String(item?.endereco || normalizedQuery),
      classificacao: Number(item?.classificacao || 0),
      totalAvaliacoes: Number(item?.totalAvaliacoes || 0),
      tiposQuarto: Array.isArray(item?.tiposQuarto) && item.tiposQuarto.length ? item.tiposQuarto : ['Standard', 'Superior', 'Suíte'],
      amenidades: Array.isArray(item?.amenidades) && item.amenidades.length ? item.amenidades : ['WiFi Grátis', 'Café da Manhã'],
      precoBase: Number(item?.precoBase || 150),
      photos: item?.photos || null,
      linkOperadora: String(item?.linkOperadora || ''),
    }));

    return {
      itens,
      fallback: typeof response?.fallback === 'string' && response.fallback.length > 0,
      fallbackReason: typeof response?.fallback === 'string' ? response.fallback : undefined,
    };
  } catch {
    if (ENABLE_LEGACY_DESTINATIONS_FALLBACK) {
      try {
        const items = await fetchDestinations(normalizedQuery);

        const itens = items.slice(0, 10).map((item) => {
          const nome = getString(item.data, ['nome', 'name', 'titulo', 'title']) || normalizedQuery;
          const local = getString(item.data, ['local', 'cidade', 'destino', 'nome', 'name']) || normalizedQuery;
          const endereco = getString(item.data, ['endereco', 'formattedAddress', 'address']) || local;
          const classificacao = getNumber(item.data, ['classificacao', 'rating', 'score']);
          const totalAvaliacoes = getNumber(item.data, ['totalAvaliacoes', 'userRatingCount', 'avaliacoes']);
          const amenidades = getStringArray(item.data, ['amenidades', 'amenities', 'facilidades']);
          const precoBase = getNumber(item.data, ['precoBase', 'preco', 'price']) || 150;
          const tiposQuarto = getStringArray(item.data, ['tiposQuarto', 'roomTypes']);

          return {
            placeId: item.id,
            nome,
            local,
            endereco,
            classificacao,
            totalAvaliacoes,
            tiposQuarto: tiposQuarto.length ? tiposQuarto : ['Standard', 'Superior', 'Suíte'],
            amenidades: amenidades.length ? amenidades : ['WiFi Grátis', 'Café da Manhã'],
            precoBase,
            photos: null,
            linkOperadora: getString(item.data, ['linkOperadora', 'website', 'url']),
          };
        });

        if (itens.length > 0) {
          return {
            itens,
            fallback: true,
            fallbackReason: 'legacy-dataset',
          };
        }
      } catch {
        // segue para fallback local em memória
      }
    }

    return {
      itens: buildHospedagemFallbackItens(normalizedQuery),
      fallback: true,
      fallbackReason: 'local-fallback',
    };
  }
}

export async function buscarExperienciasDestino(
  query: string,
  options: BuscarExperienciasDestinoOptions = {},
): Promise<ExperienciaBuscaResponse> {
  const normalizedQuery = String(query || '').trim();
  if (!normalizedQuery) {
    return { itens: [], fallback: false };
  }

  const params = new URLSearchParams({ place: normalizedQuery });
  const rodada = Number(options?.rodada || 1);
  if (Number.isFinite(rodada) && rodada > 1) {
    params.set('rodada', String(Math.floor(rodada)));
  }

  const evitarNomes = (Array.isArray(options?.evitarNomes) ? options.evitarNomes : [])
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .slice(0, 30);

  if (evitarNomes.length > 0) {
    params.set('evitarNomes', evitarNomes.join('|'));
  }

  try {
    const response = await request<{ options?: ExperienciaDestinoResultado[]; fallback?: string }>(
      `/place-experiences?${params.toString()}`,
    );

    const options = Array.isArray(response?.options) ? response.options : [];
    const itens = options.slice(0, 10).map((item, index) => ({
      placeId: Number(item?.placeId) || index + 1,
      nome: String(item?.nome || normalizedQuery),
      local: String(item?.local || normalizedQuery),
      endereco: getNullableString(item?.endereco),
      classificacao: getNullableNumber(item?.classificacao),
      totalAvaliacoes: getNullableNumber(item?.totalAvaliacoes),
      descricao: String(item?.descricao || ''),
      priceLevel: getNullableNumber(item?.priceLevel) ?? getNullableString(item?.priceLevel),
      urlMaps: getNullableString(item?.urlMaps),
    }));

    return {
      itens: completarExperienciasAteDez(itens, normalizedQuery),
      fallback: typeof response?.fallback === 'string' && response.fallback.length > 0,
      fallbackReason: typeof response?.fallback === 'string' ? response.fallback : undefined,
    };
  } catch {
    if (ENABLE_LEGACY_DESTINATIONS_FALLBACK) {
      try {
        const items = await fetchDestinations(normalizedQuery);
        const itens = items.slice(0, 10).map((item) => ({
          placeId: item.id,
          nome: getString(item.data, ['nome', 'name', 'titulo', 'title']) || normalizedQuery,
          local: getString(item.data, ['local', 'cidade', 'destino', 'nome', 'name']) || normalizedQuery,
          endereco: getString(item.data, ['endereco', 'formattedAddress', 'address']) || null,
          classificacao: getNullableNumber(item.data['classificacao'] ?? item.data['rating'] ?? item.data['score']),
          totalAvaliacoes: getNullableNumber(item.data['totalAvaliacoes'] ?? item.data['userRatingCount'] ?? item.data['avaliacoes']),
          descricao: getString(item.data, ['descricao', 'description', 'resumo']),
          priceLevel:
            getNullableNumber(item.data['priceLevel'] ?? item.data['price']) ??
            (getString(item.data, ['priceLevel', 'faixaPreco']) || null),
          urlMaps: getString(item.data, ['urlMaps', 'mapsUrl', 'maps', 'googleMapsUrl', 'linkMaps']) || null,
        }));

        return {
          itens: completarExperienciasAteDez(itens, normalizedQuery),
          fallback: true,
          fallbackReason: 'legacy-dataset',
        };
      } catch {
        // segue para fallback local em memória
      }
    }

    return {
      itens: completarExperienciasAteDez(buildExperienciaFallbackItens(normalizedQuery), normalizedQuery),
      fallback: true,
      fallbackReason: 'local-fallback',
    };
  }
}

export async function buscarRestaurantesDestino(
  query: string,
  filtros: RestauranteBuscaFiltros = {},
): Promise<RestauranteBuscaResponse> {
  const normalizedQuery = String(query || '').trim();
  if (!normalizedQuery) {
    return { itens: [], fallback: false };
  }

  const cuisine = String(filtros?.tipoCozinha || '').trim();
  const priceRange = String(filtros?.faixaPreco || '').trim();
  const params = new URLSearchParams({ place: normalizedQuery });
  if (cuisine) params.set('cuisine', cuisine);
  if (priceRange) params.set('priceRange', priceRange);

  try {
    const response = await request<{ options?: RestauranteDestinoResultado[]; fallback?: string; missingInformation?: string[] }>(
      `/place-restaurants?${params.toString()}`,
    );

    const options = Array.isArray(response?.options) ? response.options : [];
    const itens = options.slice(0, 10).map((item, index) => ({
      placeId: Number(item?.placeId) || index + 1,
      nome: String(item?.nome || normalizedQuery),
      local: String(item?.local || normalizedQuery),
      endereco: String(item?.endereco || normalizedQuery),
      classificacao: Number(item?.classificacao || 0),
      totalAvaliacoes: Number(item?.totalAvaliacoes || 0),
      telefone: String(item?.telefone || ''),
      website: String(item?.website || ''),
      priceLevel: String(item?.priceLevel || ''),
      urlMaps:
        String((item as Record<string, unknown>)?.urlMaps || '') ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${String(item?.nome || normalizedQuery)} ${String(item?.endereco || item?.local || normalizedQuery)}`.trim())}`,
    }));

    return {
      itens,
      fallback: typeof response?.fallback === 'string' && response.fallback.length > 0,
      fallbackReason: typeof response?.fallback === 'string' ? response.fallback : undefined,
      missingInformation: Array.isArray(response?.missingInformation)
        ? response.missingInformation.map((item) => String(item || '').trim()).filter(Boolean)
        : undefined,
    };
  } catch {
    return {
      itens: buildRestauranteFallbackItens(normalizedQuery, filtros),
      fallback: true,
      fallbackReason: 'local-fallback',
    };
  }
}