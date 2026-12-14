import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Matches, Max, Min } from 'class-validator';

export class CountryLocationsQueryDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Za-z]{2}$/)
  countryCode: string;
}

export class CitiesLocationsQueryDto extends CountryLocationsQueryDto {
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(10000)
  stateId: number;
}
