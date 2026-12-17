import {
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Prisma } from '@prisma/client';
import { OrcamentosRepository } from './orcamentos.repository';
import { CreateOrcamentoDto } from './dto/create-orcamento.dto';
import { UpdatePassageirosOrcamentoDto } from './dto/update-passageiros-orcamento.dto';
import { UpdateOrcamentoDto } from './dto/update-orcamento.dto';

type OrcamentoResponseDto = {
  id: number;
  numero: string;
  publicToken?: string;
  cliente: string;
  email: string;
  perfilViagem: string[];
  promptPerfilViagemIA: string;
  promptRoteiroIA: string;
  passageiros: string[];
  formaPagamento: string;
  parcelas: number | null;
  destino: string;
  agenteViagem: string;
  status: string;
  statusViagem: string;
  dataCriacao: string;
  dataValidade: string;
  itens: unknown[];
  pacotes: unknown[];
  voos: unknown[];
  hospedagem: unknown[];
  roteiro: string;
  fotoRoteiro: string | null;
  dayByDay: unknown[];
  transporte: unknown[];
  restaurante: unknown[];
  experiencias: unknown[];
  documentosExperiencias: unknown[];
  seguro: unknown[];
  observacoes: string;
};

@Injectable()
export class OrcamentosService {
  constructor(private readonly orcamentosRepository: OrcamentosRepository) {}

  private formatDate(value: unknown): string {
    if (!value) {
      return '';
    }

    const parsed = new Date(value as string | number | Date);
    return Number.isNaN(parsed.getTime()) ? '' : parsed.toISOString().slice(0, 10);
  }

  private async withDocumentosExperienciasFallback<T>(
    find: (includeDocumentosExperiencias: boolean) => Promise<T>,
  ): Promise<T> {
    try {
      return await find(true);
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2022'
      ) {
        throw error;
      }

      return find(false);
    }
  }

  private throwIfAttachmentColumnMissing(error: unknown, attachmentsWereSent: boolean): never | void {
    if (
      attachmentsWereSent &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2022' &&
      `${error.message} ${JSON.stringify(error.meta ?? {})}`.includes('documentos_experiencias')
    ) {
      throw new ServiceUnavailableException(
        'O banco ainda não está preparado para salvar os anexos de experiências. Aplique a migration 20261216000000_add_experiencias_documentos.',
      );
    }
  }

  private toResponse(item: any): OrcamentoResponseDto {
    return {
      id: Number(item.id),
      numero: item.numero ?? '',
      publicToken: item.publicToken ?? undefined,
      cliente: item.cliente ?? '',
      email: item.email ?? '',
      perfilViagem: Array.isArray(item.perfilViagem) ? item.perfilViagem : [],
      promptPerfilViagemIA: item.promptPerfilIa ?? '',
      promptRoteiroIA: item.promptRoteiroIa ?? '',
      passageiros: Array.isArray(item.passageiros) ? item.passageiros : [],
      formaPagamento: item.formaPagamento ?? '',
      parcelas: item.parcelas ?? null,
      destino: item.destino ?? '',
      agenteViagem: item.agenteViagem ?? '',
      status: item.status ?? 'Rascunho',
      statusViagem: item.statusViagem ?? 'Não Iniciada',
      dataCriacao: this.formatDate(item.dataCriacao ?? item.criadoEm),
      dataValidade: this.formatDate(item.dataValidade),
      itens: Array.isArray(item.itens) ? item.itens : [],
      pacotes: Array.isArray(item.pacotes) ? item.pacotes : [],
      voos: Array.isArray(item.voos) ? item.voos : [],
      hospedagem: Array.isArray(item.hospedagem) ? item.hospedagem : [],
      roteiro: item.roteiro ?? '',
      fotoRoteiro: item.fotoRoteiro ?? null,
      dayByDay: Array.isArray(item.dayByDay) ? item.dayByDay : [],
      transporte: Array.isArray(item.transporte) ? item.transporte : [],
      restaurante: Array.isArray(item.restaurante) ? item.restaurante : [],
      experiencias: Array.isArray(item.experiencias) ? item.experiencias : [],
      documentosExperiencias: Array.isArray(item.documentosExperiencias) ? item.documentosExperiencias : [],
      seguro: Array.isArray(item.seguro) ? item.seguro : [],
      observacoes: item.observacoes ?? '',
    };
  }

  private toListResponse(item: any): OrcamentoResponseDto {
    const clone = (value: unknown) => {
      if (value === undefined) return undefined;
      try {
        return JSON.parse(JSON.stringify(value));
      } catch {
        return value;
      }
    };

    const compactArray = (value: unknown, compacto: (entry: any) => any) =>
      Array.isArray(value) ? value.map((entry) => compacto(clone(entry))) : [];

    const response = this.toResponse(item);
    response.documentosExperiencias = response.documentosExperiencias.map((documento: any) => ({
      ...documento,
      arquivo: undefined,
    }));

    response.pacotes = compactArray(response.pacotes, (pacote) => {
      delete pacote.voucher;
      delete pacote.arquivo;
      delete pacote.hospedagemFoto;
      delete pacote.hospedagemFotos;
      delete pacote.foto;
      if (Array.isArray(pacote.documentos)) {
        pacote.documentos = pacote.documentos.map((documento: any) => ({
          ...documento,
          arquivo: undefined,
        }));
      }
      return pacote;
    });

    response.hospedagem = compactArray(response.hospedagem, (hospedagem) => {
      delete hospedagem.voucher;
      delete hospedagem.fotoHospedagem;
      delete hospedagem.fotosHospedagem;
      delete hospedagem.voucherTipo;
      delete hospedagem.voucherNome;
      return hospedagem;
    });

    for (const campo of ['transporte', 'restaurante', 'experiencias'] as const) {
      (response as any)[campo] = compactArray((response as any)[campo], (entry) => {
        delete entry.voucher;
        delete entry.voucherTipo;
        delete entry.voucherNome;
        if (Array.isArray(entry.documentos)) {
          entry.documentos = entry.documentos.map((documento: any) => ({ ...documento, arquivo: undefined }));
        }
        return entry;
      });
    }

    return response;
  }

  async findAll() {
    const itens = await this.withDocumentosExperienciasFallback((includeDocumentos) =>
      this.orcamentosRepository.findAll(includeDocumentos),
    );
    return itens.map((item) => this.toListResponse(item));
  }

  async findOne(id: number) {
    const item = await this.withDocumentosExperienciasFallback((includeDocumentos) =>
      this.orcamentosRepository.findOne(id, includeDocumentos),
    );
    if (!item) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    return this.toResponse(item);
  }

  async findByNumero(numero: string) {
    const normalizedNumero = String(numero || '').trim();
    const item = await this.withDocumentosExperienciasFallback((includeDocumentos) =>
      this.orcamentosRepository.findByNumero(normalizedNumero, includeDocumentos),
    );
    if (!item) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    return this.toResponse(item);
  }

  async findByPublicToken(publicToken: string) {
    const normalizedPublicToken = String(publicToken || '').trim();
    const item = await this.withDocumentosExperienciasFallback((includeDocumentos) =>
      this.orcamentosRepository.findByPublicToken(normalizedPublicToken, includeDocumentos),
    );
    if (!item) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    return this.toResponse(item);
  }

  async create(dto: CreateOrcamentoDto) {
    const payload: CreateOrcamentoDto = {
      ...dto,
      numero: dto.numero?.trim(),
      cliente: dto.cliente?.trim(),
      email: dto.email?.trim() || undefined,
      destino: dto.destino?.trim() || undefined,
      agenteViagem: dto.agenteViagem?.trim() || undefined,
      status: dto.status?.trim() || undefined,
      statusViagem: dto.statusViagem?.trim() || undefined,
      observacoes: dto.observacoes?.trim() || undefined,
      roteiro: dto.roteiro?.trim() || undefined,
      promptPerfilViagemIA: dto.promptPerfilViagemIA?.trim() || undefined,
      promptRoteiroIA: dto.promptRoteiroIA?.trim() || undefined,
      formaPagamento: dto.formaPagamento?.trim() || undefined,
      // Production DB currently enforces public_token as NOT NULL.
      publicToken: dto.publicToken?.trim() || randomUUID(),
    };

    try {
      const created = await this.orcamentosRepository.create(payload);
      return this.toResponse(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um orçamento com este número/token.');
      }
      this.throwIfAttachmentColumnMissing(error, dto.documentosExperiencias !== undefined);
      throw error;
    }
  }

  async update(id: number, dto: UpdateOrcamentoDto) {
    const exists = await this.withDocumentosExperienciasFallback((includeDocumentos) =>
      this.orcamentosRepository.findOne(id, includeDocumentos),
    );
    if (!exists) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    const payload: UpdateOrcamentoDto = {
      ...dto,
      numero: dto.numero?.trim(),
      cliente: dto.cliente?.trim(),
      email: dto.email?.trim() || undefined,
      destino: dto.destino?.trim() || undefined,
      agenteViagem: dto.agenteViagem?.trim() || undefined,
      status: dto.status?.trim() || undefined,
      statusViagem: dto.statusViagem?.trim() || undefined,
      observacoes: dto.observacoes?.trim() || undefined,
      roteiro: dto.roteiro?.trim() || undefined,
      promptPerfilViagemIA: dto.promptPerfilViagemIA?.trim() || undefined,
      promptRoteiroIA: dto.promptRoteiroIA?.trim() || undefined,
      formaPagamento: dto.formaPagamento?.trim() || undefined,
      fotoRoteiro: dto.fotoRoteiro === undefined ? undefined : dto.fotoRoteiro?.trim() || null,
      publicToken: dto.publicToken?.trim() || undefined,
    };

    try {
      const updated = await this.orcamentosRepository.update(id, payload);
      return this.toResponse(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um orçamento com este número/token.');
      }
      this.throwIfAttachmentColumnMissing(error, dto.documentosExperiencias !== undefined);
      throw error;
    }
  }

  async updatePassageiros(id: number, dto: UpdatePassageirosOrcamentoDto) {
    const exists = await this.orcamentosRepository.findOne(id);
    if (!exists) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    const passageiros = Array.from(
      new Set(
        (dto.passageiros || [])
          .map((item) => String(item || '').trim())
          .filter(Boolean),
      ),
    );

    const updated = await this.orcamentosRepository.updatePassageiros(id, passageiros);
    return {
      id: Number(updated.id),
      passageiros,
      atualizadoEm: updated.atualizadoEm,
    };
  }

  async remove(id: number) {
    const removed = await this.orcamentosRepository.remove(id);
    if (!removed) {
      throw new NotFoundException('Orçamento não encontrado');
    }

    return { deleted: true, id: Number(removed.id) };
  }
}