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
var LeadsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeadsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const leads_repository_1 = require("./leads.repository");
let LeadsService = LeadsService_1 = class LeadsService {
    leadsRepository;
    logger = new common_1.Logger(LeadsService_1.name);
    constructor(leadsRepository) {
        this.leadsRepository = leadsRepository;
    }
    formatDate(value, withTime = false) {
        if (!value) {
            return '';
        }
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return '';
        }
        return withTime ? parsed.toISOString() : parsed.toISOString().slice(0, 10);
    }
    isSchemaDriftError(error) {
        return (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
            (error.code === 'P2021' || error.code === 'P2022'));
    }
    isRecordNotFoundError(error) {
        return error instanceof client_1.Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
    }
    toResponse(row) {
        return {
            id: Number(row.id),
            nome: String(row.nome),
            email: row.email ?? null,
            whatsapp: row.whatsapp ?? null,
            status: row.status ?? 'Novo',
            statusCrm: row.statusCrm ?? 'Novo Lead',
            viagens: Number(row.viagens ?? 0),
            criadoEm: this.formatDate(row.criadoEm),
            atendente: row.atendente ?? null,
            atualizadoEm: this.formatDate(row.atualizadoEm, true),
        };
    }
    async findAll() {
        try {
            const rows = await this.leadsRepository.findAll();
            return rows.map((row) => this.toResponse(row));
        }
        catch (error) {
            if (this.isSchemaDriftError(error)) {
                return [];
            }
            throw error;
        }
    }
    async findOne(id) {
        const item = await this.leadsRepository.findOne(id);
        if (!item) {
            throw new common_1.NotFoundException('Lead não encontrado');
        }
        return this.toResponse(item);
    }
    async create(dto) {
        const item = await this.leadsRepository.create(dto);
        return this.toResponse(item);
    }
    async update(id, dto, requestId) {
        const startedAt = Date.now();
        const requestContext = requestId ? `requestId: ${requestId}, ` : '';
        try {
            const item = await this.leadsRepository.update(id, dto, requestId);
            this.logger.log(`${requestContext}Lead ${id} atualizado em ${Date.now() - startedAt}ms`);
            return this.toResponse(item);
        }
        catch (error) {
            if (this.isRecordNotFoundError(error)) {
                throw new common_1.NotFoundException('Lead não encontrado');
            }
            const trace = error instanceof Error ? error.stack : undefined;
            this.logger.error(`${requestContext}Erro ao atualizar lead ${id} após ${Date.now() - startedAt}ms`, trace);
            throw error;
        }
    }
    async remove(id) {
        const existing = await this.leadsRepository.findOne(id);
        if (!existing) {
            throw new common_1.NotFoundException('Lead não encontrado');
        }
        await this.leadsRepository.remove(id);
        return { deleted: true, id };
    }
};
exports.LeadsService = LeadsService;
exports.LeadsService = LeadsService = LeadsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [leads_repository_1.LeadsRepository])
], LeadsService);
//# sourceMappingURL=leads.service.js.map