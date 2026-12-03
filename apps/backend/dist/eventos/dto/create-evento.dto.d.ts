export declare class CreateEventoDto {
    titulo: string;
    descricao?: string;
    data: string;
    hora?: string;
    tipo?: 'Reunião' | 'Viagem' | 'Tarefa' | 'Lembrete' | 'Outro';
    cliente?: string;
    agente?: string;
}
