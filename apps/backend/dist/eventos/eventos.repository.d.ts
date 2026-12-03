import { PrismaService } from '../prisma/prisma.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
export declare class EventosRepository {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): import(".prisma/client").Prisma.PrismaPromise<{
        cliente: string | null;
        id: bigint;
        tipo: string;
        descricao: string | null;
        criadoEm: Date;
        atualizadoEm: Date;
        titulo: string;
        hora: string | null;
        agente: string | null;
        dataEvento: Date;
    }[]>;
    findOne(id: number): import(".prisma/client").Prisma.Prisma__EventoClient<{
        cliente: string | null;
        id: bigint;
        tipo: string;
        descricao: string | null;
        criadoEm: Date;
        atualizadoEm: Date;
        titulo: string;
        hora: string | null;
        agente: string | null;
        dataEvento: Date;
    }, null, import("@prisma/client/runtime/client").DefaultArgs, import(".prisma/client").Prisma.PrismaClientOptions>;
    create(dto: CreateEventoDto): import(".prisma/client").Prisma.Prisma__EventoClient<{
        cliente: string | null;
        id: bigint;
        tipo: string;
        descricao: string | null;
        criadoEm: Date;
        atualizadoEm: Date;
        titulo: string;
        hora: string | null;
        agente: string | null;
        dataEvento: Date;
    }, never, import("@prisma/client/runtime/client").DefaultArgs, import(".prisma/client").Prisma.PrismaClientOptions>;
    update(id: number, dto: UpdateEventoDto): import(".prisma/client").Prisma.Prisma__EventoClient<{
        cliente: string | null;
        id: bigint;
        tipo: string;
        descricao: string | null;
        criadoEm: Date;
        atualizadoEm: Date;
        titulo: string;
        hora: string | null;
        agente: string | null;
        dataEvento: Date;
    }, never, import("@prisma/client/runtime/client").DefaultArgs, import(".prisma/client").Prisma.PrismaClientOptions>;
    remove(id: number): import(".prisma/client").Prisma.Prisma__EventoClient<{
        cliente: string | null;
        id: bigint;
        tipo: string;
        descricao: string | null;
        criadoEm: Date;
        atualizadoEm: Date;
        titulo: string;
        hora: string | null;
        agente: string | null;
        dataEvento: Date;
    }, never, import("@prisma/client/runtime/client").DefaultArgs, import(".prisma/client").Prisma.PrismaClientOptions>;
}
