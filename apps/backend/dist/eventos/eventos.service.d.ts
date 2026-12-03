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
export declare class EventosService {
    private readonly eventosRepository;
    constructor(eventosRepository: EventosRepository);
    private isSchemaDriftError;
    private toResponse;
    findAll(): Promise<EventoResponseDto[]>;
    findOne(id: number): Promise<EventoResponseDto>;
    create(dto: CreateEventoDto): Promise<EventoResponseDto>;
    update(id: number, dto: UpdateEventoDto): Promise<EventoResponseDto>;
    remove(id: number): Promise<{
        deleted: boolean;
        id: number;
    }>;
}
