import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';

@Injectable()
export class EventosRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.evento.findMany({
      orderBy: [{ dataEvento: 'asc' }, { hora: 'asc' }, { id: 'asc' }],
    });
  }

  findOne(id: number) {
    return this.prisma.evento.findUnique({
      where: { id: BigInt(id) },
    });
  }

  create(dto: CreateEventoDto) {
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

  update(id: number, dto: UpdateEventoDto) {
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

  remove(id: number) {
    return this.prisma.evento.delete({
      where: { id: BigInt(id) },
    });
  }
}

