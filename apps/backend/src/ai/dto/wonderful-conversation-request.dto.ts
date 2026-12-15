import { IsOptional, IsString, MaxLength } from 'class-validator';

export class WonderfulConversationRequestDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  mensagem?: string;

  @IsOptional()
  @IsString()
  @MaxLength(12000)
  historico?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  source?: string;
}
