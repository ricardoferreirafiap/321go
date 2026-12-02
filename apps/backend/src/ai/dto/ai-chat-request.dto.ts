import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { AiChatMessageDto } from './ai-chat-message.dto';

export class AiChatRequestDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AiChatMessageDto)
  messages: AiChatMessageDto[];

  @IsOptional()
  @IsIn(['wonderful'])
  provedor?: 'wonderful';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  source?: string;
}

