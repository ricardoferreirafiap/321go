import { IsArray, IsString } from 'class-validator';

export class UpdatePassageirosOrcamentoDto {
  @IsArray()
  @IsString({ each: true })
  passageiros!: string[];
}

