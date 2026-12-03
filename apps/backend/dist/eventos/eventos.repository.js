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
exports.EventosRepository = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let EventosRepository = class EventosRepository {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    findAll() {
        return this.prisma.evento.findMany({
            orderBy: [{ dataEvento: 'asc' }, { hora: 'asc' }, { id: 'asc' }],
        });
    }
    findOne(id) {
        return this.prisma.evento.findUnique({
            where: { id: BigInt(id) },
        });
    }
    create(dto) {
        return this.prisma.evento.create({
            data: {
                titulo: dto.titulo,
                descricao: dto.descricao || null,
                dataEvento: new Date(dto.data),
                hora: dto.hora || null,
                tipo: dto.tipo ?? 'Reunião',
                cliente: dto.cliente || null,
                agente: dto.agente || null,
            },
        });
    }
    update(id, dto) {
        return this.prisma.evento.update({
            where: { id: BigInt(id) },
            data: {
                titulo: dto.titulo ?? undefined,
                descricao: dto.descricao ?? undefined,
                dataEvento: dto.data ? new Date(dto.data) : undefined,
                hora: dto.hora ?? undefined,
                tipo: dto.tipo ?? undefined,
                cliente: dto.cliente ?? undefined,
                agente: dto.agente ?? undefined,
            },
        });
    }
    remove(id) {
        return this.prisma.evento.delete({
            where: { id: BigInt(id) },
        });
    }
};
exports.EventosRepository = EventosRepository;
exports.EventosRepository = EventosRepository = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], EventosRepository);
//# sourceMappingURL=eventos.repository.js.map