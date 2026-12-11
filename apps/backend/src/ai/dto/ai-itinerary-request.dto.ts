import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class AiItineraryRequestDto {
  @IsString()
  @IsNotEmpty()
  prompt: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  source?: string;
}
