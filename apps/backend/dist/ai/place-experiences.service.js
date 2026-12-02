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
exports.PlaceExperiencesService = void 0;
const common_1 = require("@nestjs/common");
const ai_repository_1 = require("./ai.repository");
const place_experiences_repository_1 = require("./place-experiences.repository");
let PlaceExperiencesService = class PlaceExperiencesService {
    aiRepository;
    placeExperiencesRepository;
    maxExperiences = 10;
    maxPromptExperiences = 25;
    constructor(aiRepository, placeExperiencesRepository) {
        this.aiRepository = aiRepository;
        this.placeExperiencesRepository = placeExperiencesRepository;
    }
    async searchExperiences(place, { rodada: rodadaInput = 1, evitarNomes: evitarNomesInput = [] } = {}) {
        const normalizedPlace = String(place || '').trim();
        if (!normalizedPlace) {
            throw new common_1.BadRequestException('Parametro place e obrigatorio.');
        }
        const rodada = Number(rodadaInput || 1);
        const rodadaNormalizada = Number.isFinite(rodada) && rodada > 0 ? Math.floor(rodada) : 1;
        const nomesParaEvitar = this.normalizeEvitarNomes(evitarNomesInput);
        const nomesParaEvitarSet = new Set(nomesParaEvitar.map((item) => this.normalizeText(item)).filter(Boolean));
        const promptLines = [
            'ROTA_EXATA_BUSCA_EXPERIENCIAS: GET /api/place-experiences?place=<place>&rodada=<n>&evitarNomes=<nome1|nome2|...>',
            `BUSCA_EXPERIENCIAS: ${normalizedPlace}`,
            `LIMITE_EXPERIENCIAS: ${this.maxPromptExperiences}`,
            `RODADA_PESQUISA: ${rodadaNormalizada}`,
            'Retorne somente experiencias reais e relevantes ao termo pesquisado.',
            'Evite repetir nomes dentro da resposta.',
            'Se RODADA_PESQUISA for maior que 1, priorize opcoes diferentes das rodadas anteriores (ainda reais e relevantes).',
            'Retorne SOMENTE um array JSON com itens no formato:',
            '{"nome":"","local":"","endereco":"","classificacao":0,"totalAvaliacoes":0,"descricao":"","priceLevel":"$$","urlMaps":""}',
        ];
        if (nomesParaEvitar.length > 0) {
            promptLines.push(`NAO_REPETIR_NOMES: ${nomesParaEvitar.join(' | ')}`);
        }
        const messages = [{ role: 'user', content: promptLines.join('\n') }];
        let rawReply = '';
        try {
            rawReply = await this.aiRepository.generateReply('wonderful', messages, 'backend:place-experiences');
        }
        catch (error) {
            if (error instanceof ai_repository_1.AiRepositoryError) {
                if (error.code === 'WONDERFUL_MISSING_INFORMATION') {
                    return {
                        totalPlaces: 0,
                        options: [],
                        fallback: 'wonderful-missing-information',
                    };
                }
                const shouldFallbackToGoogle = error.code === 'WONDERFUL_TIMEOUT' ||
                    error.code === 'AI_PROVIDER_UNAVAILABLE' ||
                    error.code === 'WONDERFUL_REQUEST_FAILED';
                if (shouldFallbackToGoogle) {
                    const googleOptionsRaw = await this.placeExperiencesRepository.searchGoogleMapsExperiences(normalizedPlace, this.maxPromptExperiences);
                    const googleOptions = this.filterExcludedOptions(googleOptionsRaw, nomesParaEvitarSet).slice(0, this.maxExperiences);
                    if (googleOptions.length > 0) {
                        return {
                            totalPlaces: googleOptions.length,
                            options: googleOptions,
                            fallback: 'google-places',
                        };
                    }
                    const localFallback = this.filterExcludedOptions(this.buildLocalFallbackOptions(normalizedPlace), nomesParaEvitarSet).slice(0, this.maxExperiences);
                    if (localFallback.length > 0) {
                        return {
                            totalPlaces: localFallback.length,
                            options: localFallback,
                            fallback: 'local-fallback',
                        };
                    }
                }
                throw new common_1.HttpException({
                    message: error.message,
                    code: error.code,
                }, error.statusCode);
            }
            throw new common_1.InternalServerErrorException('Falha ao buscar experiencias com IA.');
        }
        const parsed = this.parseAiFallbackJson(rawReply);
        const options = this.normalizeExperienceAiOptions(parsed, normalizedPlace, nomesParaEvitarSet);
        if (options.length > 0) {
            return {
                totalPlaces: options.length,
                options,
            };
        }
        const googleOptionsRaw = await this.placeExperiencesRepository.searchGoogleMapsExperiences(normalizedPlace, this.maxPromptExperiences);
        const googleOptions = this.filterExcludedOptions(googleOptionsRaw, nomesParaEvitarSet).slice(0, this.maxExperiences);
        if (googleOptions.length > 0) {
            return {
                totalPlaces: googleOptions.length,
                options: googleOptions,
                fallback: 'google-places',
            };
        }
        const localFallback = this.filterExcludedOptions(this.buildLocalFallbackOptions(normalizedPlace), nomesParaEvitarSet).slice(0, this.maxExperiences);
        if (localFallback.length > 0) {
            return {
                totalPlaces: localFallback.length,
                options: localFallback,
                fallback: 'local-fallback',
            };
        }
        throw new common_1.InternalServerErrorException('IA retornou resposta sem experiencias utilizaveis.');
    }
    buildLocalFallbackOptions(place) {
        const normalizedPlace = String(place || '').trim() || 'Destino';
        const city = (normalizedPlace.split(',')[0] || normalizedPlace).trim();
        const normalized = this.normalizeText(normalizedPlace);
        const isShopping = ['compr', 'shopping', 'outlet', 'loja', 'eletron', 'perfume'].some((token) => normalized.includes(token));
        const isParaguay = ['paraguai', 'paraguay', 'ciudad del este', 'salto del guaira'].some((token) => normalized.includes(token));
        const shoppingParaguay = [
            { nome: 'Shopping Del Este', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Shopping com variedade de eletronicos, moda e perfumaria.', priceLevel: '$$' },
            { nome: 'Shopping Paris', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Centro comercial com lojas de marcas e importados.', priceLevel: '$$' },
            { nome: 'SAX Department Store', endereco: 'Avenida San Blas, Ciudad del Este, Paraguai', descricao: 'Loja de departamentos com eletronicos e perfumaria.', priceLevel: '$$$' },
            { nome: 'Monalisa', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Loja conhecida por perfumes, cosmeticos e luxo.', priceLevel: '$$$' },
            { nome: 'Casa Nissei', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Referencia em eletronicos e tecnologia.', priceLevel: '$$' },
            { nome: 'Cellshop', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Importados, eletronicos e itens de viagem.', priceLevel: '$$' },
            { nome: 'Shopping China', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Importados em geral e grandes marcas.', priceLevel: '$$' },
            { nome: 'Galeria Jebai Center', endereco: 'Microcentro, Ciudad del Este, Paraguai', descricao: 'Galeria com lojas variadas e oportunidades de compra.', priceLevel: '$' },
            { nome: 'Shopping Vendome', endereco: 'Centro, Ciudad del Este, Paraguai', descricao: 'Opcoes de lojas de moda, presentes e acessorios.', priceLevel: '$$' },
            { nome: 'Mega Eletronicos', endereco: 'Microcentro, Ciudad del Este, Paraguai', descricao: 'Lojas especializadas em eletronicos e acessorios.', priceLevel: '$$' },
        ];
        const genericExperiences = [
            { nome: `Roteiro cultural em ${city}`, endereco: `Centro historico, ${city}`, descricao: `Experiencia cultural alinhada a busca por ${normalizedPlace}.`, priceLevel: '$$' },
            { nome: `Passeio guiado em ${city}`, endereco: `Ponto central, ${city}`, descricao: `Passeio com foco no tema pesquisado: ${normalizedPlace}.`, priceLevel: '$$' },
            { nome: `Experiencia gastronomica em ${city}`, endereco: `Regiao gastronomica, ${city}`, descricao: 'Selecao de locais e sabores tipicos relacionados ao destino.', priceLevel: '$$' },
            { nome: `Roteiro de dia completo em ${city}`, endereco: `Area turistica, ${city}`, descricao: 'Atividades variadas de acordo com o termo pesquisado.', priceLevel: '$$' },
            { nome: `Experiencia local autentica em ${city}`, endereco: `Bairro tradicional, ${city}`, descricao: 'Vivencia local com pontos relevantes para visitantes.', priceLevel: '$$' },
            { nome: `Atividade tematica em ${city}`, endereco: `Zona urbana, ${city}`, descricao: 'Experiencia orientada pelo contexto da busca.', priceLevel: '$$' },
            { nome: `Circuito urbano em ${city}`, endereco: `Centro, ${city}`, descricao: 'Percurso por locais conhecidos e recomendados.', priceLevel: '$$' },
            { nome: `Passeio de meio periodo em ${city}`, endereco: `Regiao central, ${city}`, descricao: 'Opcao pratica para encaixar no roteiro do dia.', priceLevel: '$' },
            { nome: `Roteiro alternativo em ${city}`, endereco: `Bairros selecionados, ${city}`, descricao: 'Sugestoes alternativas com foco no interesse pesquisado.', priceLevel: '$$' },
            { nome: `Experiencia recomendada em ${city}`, endereco: `Ponto turistico, ${city}`, descricao: 'Opcao bem avaliada para complementar o roteiro.', priceLevel: '$$' },
        ];
        const base = isShopping && isParaguay ? shoppingParaguay : genericExperiences;
        return base.slice(0, this.maxExperiences).map((item, index) => ({
            placeId: index + 1,
            nome: item.nome,
            local: city,
            endereco: item.endereco,
            classificacao: 4.4,
            totalAvaliacoes: 120 + index * 19,
            descricao: item.descricao,
            priceLevel: item.priceLevel,
            urlMaps: this.placeExperiencesRepository.buildGoogleMapsSearchUrl(item.nome, item.endereco || city),
        }));
    }
    parseAiFallbackJson(raw) {
        const parseCandidate = (candidate) => {
            try {
                return JSON.parse(candidate);
            }
            catch {
                return null;
            }
        };
        const normalizeParsed = (value) => {
            if (typeof value === 'string') {
                const trimmed = value.trim();
                if (!trimmed) {
                    return null;
                }
                return parseCandidate(trimmed) ?? value;
            }
            return value;
        };
        const cleaned = String(raw || '')
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/```\s*$/i, '')
            .trim();
        if (!cleaned) {
            return null;
        }
        const direct = normalizeParsed(parseCandidate(cleaned));
        if (direct) {
            return direct;
        }
        const firstObject = cleaned.indexOf('{');
        const lastObject = cleaned.lastIndexOf('}');
        if (firstObject >= 0 && lastObject > firstObject) {
            const parsedObject = normalizeParsed(parseCandidate(cleaned.slice(firstObject, lastObject + 1)));
            if (parsedObject) {
                return parsedObject;
            }
        }
        const firstArray = cleaned.indexOf('[');
        const lastArray = cleaned.lastIndexOf(']');
        if (firstArray >= 0 && lastArray > firstArray) {
            return normalizeParsed(parseCandidate(cleaned.slice(firstArray, lastArray + 1)));
        }
        return null;
    }
    normalizeExperienceAiOptions(parsed, place, nomesParaEvitarSet) {
        const rawItems = this.extractExperienceItems(parsed);
        if (!Array.isArray(rawItems) || rawItems.length === 0) {
            return [];
        }
        const seenNames = new Set();
        const normalized = [];
        for (const [index, rawItem] of rawItems.entries()) {
            if (normalized.length >= this.maxExperiences) {
                break;
            }
            const item = (rawItem || {});
            const nome = String(item.nome || item.name || '').trim();
            if (!nome) {
                continue;
            }
            const normalizedName = this.normalizeText(nome);
            if (!normalizedName || seenNames.has(normalizedName) || nomesParaEvitarSet.has(normalizedName)) {
                continue;
            }
            seenNames.add(normalizedName);
            const local = String(item.local || item.neighborhood || place).trim() || place;
            const endereco = String(item.endereco || item.address || '').trim() || null;
            const descricao = String(item.descricao || item.description || '').trim() || `Experiencia em ${place}.`;
            const classificacao = this.getNullableNumber(item.classificacao ?? item.rating);
            const totalAvaliacoes = this.getNullableNumber(item.totalAvaliacoes ?? item.reviews);
            const priceLevelRaw = String(item.priceLevel || item.price_range || '').trim();
            const priceLevel = priceLevelRaw || null;
            const urlMapsRaw = String(item.urlMaps || item.googleMapsUrl || item.maps_url || '').trim();
            normalized.push({
                placeId: index + 1,
                nome,
                local,
                endereco,
                classificacao,
                totalAvaliacoes,
                descricao,
                priceLevel,
                urlMaps: urlMapsRaw ||
                    this.placeExperiencesRepository.buildGoogleMapsSearchUrl(nome, endereco || local || place),
            });
        }
        return normalized.map((item, index) => ({
            ...item,
            placeId: index + 1,
        }));
    }
    extractExperienceItems(parsed) {
        if (Array.isArray(parsed)) {
            return parsed;
        }
        if (!parsed || typeof parsed !== 'object') {
            return [];
        }
        const typed = parsed;
        if (Array.isArray(typed.options)) {
            return typed.options;
        }
        if (Array.isArray(typed.experiences)) {
            return typed.experiences;
        }
        if (Array.isArray(typed.attractions)) {
            return typed.attractions;
        }
        return [];
    }
    normalizeEvitarNomes(value) {
        if (!Array.isArray(value)) {
            return [];
        }
        const seen = new Set();
        const normalized = [];
        for (const rawItem of value) {
            const item = String(rawItem || '').trim();
            if (!item) {
                continue;
            }
            const key = this.normalizeText(item);
            if (!key || seen.has(key)) {
                continue;
            }
            seen.add(key);
            normalized.push(item);
            if (normalized.length >= 30) {
                break;
            }
        }
        return normalized;
    }
    filterExcludedOptions(options, nomesParaEvitarSet) {
        if (!nomesParaEvitarSet.size) {
            return options;
        }
        return options.filter((item) => {
            const normalizedName = this.normalizeText(item?.nome);
            return normalizedName ? !nomesParaEvitarSet.has(normalizedName) : true;
        });
    }
    normalizeText(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }
    getNullableNumber(value) {
        const numeric = Number(value);
        return Number.isFinite(numeric) ? numeric : null;
    }
};
exports.PlaceExperiencesService = PlaceExperiencesService;
exports.PlaceExperiencesService = PlaceExperiencesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_repository_1.AiRepository,
        place_experiences_repository_1.PlaceExperiencesRepository])
], PlaceExperiencesService);
//# sourceMappingURL=place-experiences.service.js.map