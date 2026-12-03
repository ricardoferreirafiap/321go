import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { EventosRepository } from './eventos.repository';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';

export type EventoResponseDto = {
  id: number;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  tipo: 'Reunião' | 'Viagem' | 'Tarefa' | 'Lembrete' | 'Outro';
  cliente: string;
  agente: string;
};

@Injectable()
export class EventosService {
  constructor(private readonly eventosRepository: EventosRepository) {}

  private isSchemaDriftError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === 'P2021' || error.code === 'P2022')
    );
  }

  private toResponse(item: any): EventoResponseDto {
    return {
      id: Number(item.id),
      titulo: item.titulo,
      descricao: item.descricao ?? '',
      data: item.dataEvento ? new Date(item.dataEvento).toISOString().slice(0, 10) : '',
      hora: item.hora ?? '',
      tipo: item.tipo,
      cliente: item.cliente ?? '',
      agente: item.agente ?? '',
    };
  }

  async findAll() {
    try {
      const itens = await this.eventosRepository.findAll();
      return itens.map((item) => this.toResponse(item));
    } catch (error) {
      if (this.isSchemaDriftError(error)) {
        return [];
      }
      throw error;
    }
  }

  async findOne(id: number) {
    const item = await this.eventosRepository.findOne(id);
    if (!item) {
      throw new NotFoundException('Evento não encontrado');
    }
    return this.toResponse(item);
  }

  async create(dto: CreateEventoDto) {
    const item = await this.eventosRepository.create(dto);
    return this.toResponse(item);
  }

  async update(id: number, dto: UpdateEventoDto) {
    const existing = await this.eventosRepository.findOne(id);
    if (!existing) {
      throw new NotFoundException('Evento não encontrado');
    }

    const item = await this.eventosRepository.update(id, dto);
    return this.toResponse(item);
  }

  async remove(id: number) {
    const existing = await this.eventosRepository.findOne(id);
    if (!existing) {
      throw new NotFoundException('Evento não encontrado');
    }

    await this.eventosRepository.remove(id);
    return { deleted: true, id };
  }
}

