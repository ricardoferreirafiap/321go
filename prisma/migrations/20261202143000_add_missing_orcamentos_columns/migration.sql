-- AlterTable
ALTER TABLE "orcamentos"
ADD COLUMN IF NOT EXISTS "perfil_viagem" JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS "passageiros" JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS "forma_pagamento" VARCHAR(30),
ADD COLUMN IF NOT EXISTS "parcelas" INTEGER;

