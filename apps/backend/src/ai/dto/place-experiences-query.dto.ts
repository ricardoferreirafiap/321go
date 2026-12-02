import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PlaceExperiencesQueryDto {
  @Transform(({ value }) => String(value || '').trim())
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  place: string;

  @Transform(({ value }) => {
    if (value === undefined || value === null || String(value).trim() === '') {
      return undefined;
    }
    return Number(value);
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  rodada?: number;

  @Transform(({ value }) => {
    const rawValues = Array.isArray(value)
      ? value
      : String(value || '')
          .split('|')
          .flatMap((chunk) => chunk.split(','));

    return rawValues
      .map((item) => String(item || '').trim())
      .filter(Boolean)
      .slice(0, 30);
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(140, { each: true })
  evitarNomes?: string[];
}

