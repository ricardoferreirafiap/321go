import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

function resolveDatabaseUrl(): string {
  const env = process.env;
  const value =
    env.DATABASE_URL ||
    env.POSTGRES_PRISMA_URL ||
    env.POSTGRES_URL_NON_POOLING ||
    env.POSTGRES_URL ||
    env.POSTGRESQL_URL ||
    env.NEON_DATABASE_URL;

  if (!value || !value.trim()) {
    throw new Error(
      'DATABASE_URL ausente. Defina DATABASE_URL (ou POSTGRES_URL/POSTGRES_PRISMA_URL) no ambiente do backend.',
    );
  }

  return value.trim();
}

function sanitizeDatabaseTarget(connectionString: string): string {
  try {
    const url = new URL(connectionString);
    return `${url.protocol}//${url.hostname}${url.port ? `:${url.port}` : ''}${url.pathname}`;
  } catch {
    return 'invalid-database-url';
  }
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private readonly databaseUrl: string;

  constructor() {
    const databaseUrl = resolveDatabaseUrl();
    const adapter = new PrismaPg({
      connectionString: databaseUrl,
    });

    super({ adapter });
    this.databaseUrl = databaseUrl;
  }

  async onModuleInit() {
    this.logger.log(`Conectando no banco: ${sanitizeDatabaseTarget(this.databaseUrl)}`);
    await this.$connect();
    this.logger.log('Conexao com banco estabelecida.');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}