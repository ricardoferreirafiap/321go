import { Transform } from 'class-transformer';
import { IsDateString, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateEventoDto {
  @IsString()
  @MinLength(1)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  titulo: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  descricao?: string;

  @IsDateString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  data: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  hora?: string;

  @IsOptional()
  @IsIn(['Reunião', 'Viagem', 'Tarefa', 'Lembrete', 'Outro'])
  tipo?: 'Reunião' | 'Viagem' | 'Tarefa' | 'Lembrete' | 'Outro';

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  cliente?: string;

  @IsOptional()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  agente?: string;
}

