import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  /** Tenant slug, e.g. "acme" */
  @IsString()
  @MinLength(1)
  tenantSlug: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  password: string;
}
