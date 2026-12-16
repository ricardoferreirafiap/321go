import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class AiDocumentAttachmentDto {
  @IsString()
  @MaxLength(255)
  nome: string;

  @IsString()
  @MaxLength(100)
  tipo: string;

  @IsString()
  @MaxLength(24_000_000)
  conteudo: string;
}

export class AiDocumentAnalysisRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100_000)
  prompt: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => AiDocumentAttachmentDto)
  arquivos: AiDocumentAttachmentDto[];
}
