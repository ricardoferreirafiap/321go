import { IsNotEmpty, IsString } from 'class-validator';

export class AiItineraryRequestDto {
  @IsString()
  @IsNotEmpty()
  prompt: string;
}
