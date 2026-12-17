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
exports.OrcamentosService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const client_1 = require("@prisma/client");
const orcamentos_repository_1 = require("./orcamentos.repository");
let OrcamentosService = class OrcamentosService {
    orcamentosRepository;
    constructor(orcamentosRepository) {
        this.orcamentosRepository = orcamentosRepository;
    }
    formatDate(value) {
        if (!value) {
            return '';
        }
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
    }
    async withDocumentosExperienciasFallback(find) {
        try {
            return await find(true);
        }
        catch (error) {
            if (!(error instanceof client_1.Prisma.PrismaClientKnownRequestError) ||
                error.code !== 'P2022') {
                throw error;
            }
            return find(false);
        }
    }
    throwIfAttachmentColumnMissing(error, attachmentsWereSent) {
        if (attachmentsWereSent &&
            error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2022' &&
            `${error.message} ${JSON.stringify(error.meta ?? {})}`.includes('documentos_experiencias')) {
            throw new common_1.ServiceUnavailableException('O banco ainda não está preparado para salvar os anexos de experiências. Aplique a migration 20261216000000_add_experiencias_documentos.');
        }
    }
    toResponse(item) {
        return {
            id: Number(item.id),
            numero: item.numero ?? '',
            publicToken: item.publicToken ?? undefined,
            cliente: item.cliente ?? '',
            email: item.email ?? '',
            perfilViagem: Array.isArray(item.perfilViagem) ? item.perfilViagem : [],
            promptPerfilViagemIA: item.promptPerfilIa ?? '',
            promptRoteiroIA: item.promptRoteiroIa ?? '',
            passageiros: Array.isArray(item.passageiros) ? item.passageiros : [],
            formaPagamento: item.formaPagamento ?? '',
            parcelas: item.parcelas ?? null,
            destino: item.destino ?? '',
            agenteViagem: item.agenteViagem ?? '',
            status: item.status ?? 'Rascunho',
            statusViagem: item.statusViagem ?? 'Não Iniciada',
            dataCriacao: this.formatDate(item.dataCriacao ?? item.criadoEm),
            dataValidade: this.formatDate(item.dataValidade),
            itens: Array.isArray(item.itens) ? item.itens : [],
            pacotes: Array.isArray(item.pacotes) ? item.pacotes : [],
            voos: Array.isArray(item.voos) ? item.voos : [],
            hospedagem: Array.isArray(item.hospedagem) ? item.hospedagem : [],
            roteiro: item.roteiro ?? '',
            fotoRoteiro: item.fotoRoteiro ?? null,
            dayByDay: Array.isArray(item.dayByDay) ? item.dayByDay : [],
            transporte: Array.isArray(item.transporte) ? item.transporte : [],
            restaurante: Array.isArray(item.restaurante) ? item.restaurante : [],
            experiencias: Array.isArray(item.experiencias) ? item.experiencias : [],
            documentosExperiencias: Array.isArray(item.documentosExperiencias) ? item.documentosExperiencias : [],
            seguro: Array.isArray(item.seguro) ? item.seguro : [],
            observacoes: item.observacoes ?? '',
        };
    }
    toListResponse(item) {
        const clone = (value) => {
            if (value === undefined)
                return undefined;
            try {
                return JSON.parse(JSON.stringify(value));
            }
            catch {
                return value;
            }
        };
        const compactArray = (value, compacto) => Array.isArray(value) ? value.map((entry) => compacto(clone(entry))) : [];
        const response = this.toResponse(item);
        response.documentosExperiencias = response.documentosExperiencias.map((documento) => ({
            ...documento,
            arquivo: undefined,
        }));
        response.pacotes = compactArray(response.pacotes, (pacote) => {
            delete pacote.voucher;
            delete pacote.arquivo;
            delete pacote.hospedagemFoto;
            delete pacote.hospedagemFotos;
            delete pacote.foto;
            if (Array.isArray(pacote.documentos)) {
                pacote.documentos = pacote.documentos.map((documento) => ({
                    ...documento,
                    arquivo: undefined,
                }));
            }
            return pacote;
        });
        response.hospedagem = compactArray(response.hospedagem, (hospedagem) => {
            delete hospedagem.voucher;
            delete hospedagem.fotoHospedagem;
            delete hospedagem.fotosHospedagem;
            delete hospedagem.voucherTipo;
            delete hospedagem.voucherNome;
            return hospedagem;
        });
        for (const campo of ['transporte', 'restaurante', 'experiencias']) {
            response[campo] = compactArray(response[campo], (entry) => {
                delete entry.voucher;
                delete entry.voucherTipo;
                delete entry.voucherNome;
                if (Array.isArray(entry.documentos)) {
                    entry.documentos = entry.documentos.map((documento) => ({ ...documento, arquivo: undefined }));
                }
                return entry;
            });
        }
        return response;
    }
    async findAll() {
        const itens = await this.withDocumentosExperienciasFallback((includeDocumentos) => this.orcamentosRepository.findAll(includeDocumentos));
        return itens.map((item) => this.toListResponse(item));
    }
    async findOne(id) {
        const item = await this.withDocumentosExperienciasFallback((includeDocumentos) => this.orcamentosRepository.findOne(id, includeDocumentos));
        if (!item) {
            throw new common_1.NotFoundException('Orçamento não encontrado');
        }
        return this.toResponse(item);
    }
    async findByNumero(numero) {
        const normalizedNumero = String(numero || '').trim();
        const item = await this.withDocumentosExperienciasFallback((includeDocumentos) => this.orcamentosRepository.findByNumero(normalizedNumero, includeDocumentos));
        if (!item) {
            throw new common_1.NotFoundException('Orçamento não encontrado');
        }
        return this.toResponse(item);
    }
    async findByPublicToken(publicToken) {
        const normalizedPublicToken = String(publicToken || '').trim();
        const item = await this.withDocumentosExperienciasFallback((includeDocumentos) => this.orcamentosRepository.findByPublicToken(normalizedPublicToken, includeDocumentos));
        if (!item) {
            throw new common_1.NotFoundException('Orçamento não encontrado');
        }
        return this.toResponse(item);
    }
    async create(dto) {
        const payload = {
            ...dto,
            numero: dto.numero?.trim(),
            cliente: dto.cliente?.trim(),
            email: dto.email?.trim() || undefined,
            destino: dto.destino?.trim() || undefined,
            agenteViagem: dto.agenteViagem?.trim() || undefined,
            status: dto.status?.trim() || undefined,
            statusViagem: dto.statusViagem?.trim() || undefined,
            observacoes: dto.observacoes?.trim() || undefined,
            roteiro: dto.roteiro?.trim() || undefined,
            promptPerfilViagemIA: dto.promptPerfilViagemIA?.trim() || undefined,
            promptRoteiroIA: dto.promptRoteiroIA?.trim() || undefined,
            formaPagamento: dto.formaPagamento?.trim() || undefined,
            publicToken: dto.publicToken?.trim() || (0, crypto_1.randomUUID)(),
        };
        try {
            const created = await this.orcamentosRepository.create(payload);
            return this.toResponse(created);
        }
        catch (error) {
            if (error instanceof client_1.Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw new common_1.ConflictException('Já existe um orçamento com este número/token.');
            }
            this.throwIfAttachmentColumnMissing(error, dto.documentosExperiencias !== undefined);
            throw error;
        }
    }
    async update(id, dto) {
        const exists = await this.withDocumentosExperienciasFallback((includeDocumentos) => this.orcamentosRepository.findOne(id, includeDocumentos));
        if (!exists) {
            throw new common_1.NotFoundException('Orçamento não encontrado');
        }
        const payload = {
            ...dto,
            numero: dto.numero?.trim(),
            cliente: dto.cliente?.trim(),
            email: dto.email?.trim() || undefined,
            destino: dto.destino?.trim() || undefined,
            agenteViagem: dto.agenteViagem?.trim() || undefined,
            status: dto.status?.trim() || undefined,
            statusViagem: dto.statusViagem?.trim() || undefined,
            observacoes: dto.observacoes?.trim() || undefined,
            roteiro: dto.roteiro?.trim() || undefined,
            promptPerfilViagemIA: dto.promptPerfilViagemIA?.trim() || undefined,
            promptRoteiroIA: dto.promptRoteiroIA?.trim() || undefined,
            formaPagamento: dto.formaPagamento?.trim() || undefined,
            fotoRoteiro: dto.fotoRoteiro === undefined ? undefined : dto.fotoRoteiro?.trim() || null,
            publicToken: dto.publicToken?.trim() || undefined,
        };
        try {
            const updated = await this.orcamentosRepository.update(id, payload);
            return this.toResponse(updated);
        }
        catch (error) {
            if (error instanceof client_1.Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw new common_1.ConflictException('Já existe um orçamento com este número/token.');
            }
            this.throwIfAttachmentColumnMissing(error, dto.documentosExperiencias !== undefined);
            throw error;
        }
    }
    async updatePassageiros(id, dto) {
        const exists = await this.orcamentosRepository.findOne(id);
        if (!exists) {
            throw new common_1.NotFoundException('Orçamento não encontrado');
        }
        const passageiros = Array.from(new Set((dto.passageiros || [])
            .map((item) => String(item || '').trim())
            .filter(Boolean)));
        const updated = await this.orcamentosRepository.updatePassageiros(id, passageiros);
        return {
            id: Number(updated.id),
            passageiros,
            atualizadoEm: updated.atualizadoEm,
        };
    }
    async remove(id) {
        const removed = await this.orcamentosRepository.remove(id);
        if (!removed) {
            throw new common_1.NotFoundException('Orçamento não encontrado');
        }
        return { deleted: true, id: Number(removed.id) };
    }
};
exports.OrcamentosService = OrcamentosService;
exports.OrcamentosService = OrcamentosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [orcamentos_repository_1.OrcamentosRepository])
], OrcamentosService);
//# sourceMappingURL=orcamentos.service.js.map