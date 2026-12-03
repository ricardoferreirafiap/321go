import { EventosService } from './eventos.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
export declare class EventosController {
    private readonly eventosService;
    constructor(eventosService: EventosService);
    findAll(): Promise<import("./eventos.service").EventoResponseDto[]>;
    findOne(id: number): Promise<import("./eventos.service").EventoResponseDto>;
    create(dto: CreateEventoDto): Promise<import("./eventos.service").EventoResponseDto>;
    update(id: number, dto: UpdateEventoDto): Promise<import("./eventos.service").EventoResponseDto>;
    remove(id: number): Promise<{
        deleted: boolean;
        id: number;
    }>;
}
