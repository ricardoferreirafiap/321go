-- AlterTable
-- noinspection SqlResolve
ALTER TABLE "orcamentos"
ADD COLUMN IF NOT EXISTS "documentos_experiencias" JSONB NOT NULL DEFAULT '[]';
