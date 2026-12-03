export type OrcamentoStatus = 'Rascunho' | 'Enviado' | 'Aprovado' | 'Rejeitado' | 'Cancelado' | string;

export interface OrcamentoItem {
  id?: string | number;
  descricao?: string;
  quantidade?: number;
  valorUnitario?: number;
  desconto?: number;
}

export interface Orcamento {
  id: string | number;
  numero: string;
  cliente: string;
  email?: string;
  status: OrcamentoStatus;
  dataCriacao: string;
  dataValidade?: string;
  itens?: OrcamentoItem[];
}

