import { useParams } from "react-router";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import {
  Share2, Mail, MessageCircle, Car, MapPin, Globe,
  Phone, Mail as MailIcon, Calendar, Bed, Star, Coffee,
  ExternalLink, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, ShieldCheck
} from "lucide-react";
import { JSX, useEffect, useState } from "react";
import { listarFuncionarios, type Funcionario } from "../data/funcionariosApi";
import { atualizarOrcamento, buscarOrcamentoPublico } from "../data/orcamentosApi";
import DestinationPhoto from "./DestinationPhoto";
import {
  obterFuncionariosDoCache,
  obterRoteiroDoCache,
  prepararRoteiroSemAnexos,
  salvarFuncionariosNoCache,
  salvarRoteiroNoCache,
} from "../data/roteiroCache";
import { gerarResumoPacote } from "./PacotesForm";

const COR_PRINCIPAL = "#0a0534";
const COR_DESTAQUE = "#e07b20";

function RoteiroReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" aria-hidden="true" fill="currentColor">
      <path d="M25.57,48.61h-1.02c-.48-.2-1-.33-1.43-.65-1.35-1-3.59-3.57-4.81-4.9-4.56-4.99-10.38-12.42-12.04-19.04l-.49-2.7c.03-.64-.04-1.3,0-1.94C6.88,1.93,28.96-5.3,39.99,8.41c9.51,11.82,1.17,24.53-7.25,33.81-1.51,1.66-3.49,3.83-5.18,5.27-.62.53-1.2.87-1.99,1.11ZM32.95,18.77c0-4.38-3.55-7.94-7.93-7.94s-7.93,3.55-7.93,7.94,3.55,7.94,7.93,7.94,7.93-3.55,7.93-7.94Z" />
    </svg>
  );
}

function DayByDayReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" aria-hidden="true" fill="currentColor">
      <path d="M36.86,5.77c0,1.08,0,2.15,0,3.23,0,1.3-.98,2.31-2.24,2.3-1.24,0-2.21-.99-2.21-2.28,0-2.19,0-4.38,0-6.57,0-1.29.96-2.27,2.21-2.27,1.25,0,2.22.97,2.23,2.25,0,.56,0,1.11,0,1.67,0,.56,0,1.11,0,1.67Z" />
      <path d="M17.58,5.75c0,1.09,0,2.18,0,3.27,0,1.29-.97,2.28-2.21,2.28-1.24,0-2.23-.99-2.24-2.26,0-2.2-.01-4.41,0-6.61,0-1.29.98-2.25,2.23-2.25,1.25,0,2.2.97,2.21,2.27,0,1.1,0,2.2,0,3.3Z" />
      <path d="M10.57,41.65v-6.62h6.63v6.62h-6.63Z" />
      <path d="M10.57,23.91h6.61v6.61h-6.61v-6.61Z" />
      <path d="M28.3,41.65h-6.6v-6.63h6.6v6.63Z" />
      <path d="M39.43,35.02v6.62h-6.62v-6.62h6.62Z" />
      <path d="M21.69,23.91h6.61v6.61h-6.61v-6.61Z" />
      <path d="M39.43,23.91v6.61h-6.62v-6.61h6.62Z" />
      <path d="M11.66,3.91c0,1.11,0,2.21,0,3.31,0,.82-.04,1.64.07,2.44.26,1.87,1.99,3.23,3.83,3.1,1.97-.14,3.48-1.69,3.5-3.64.02-1.59,0-3.19,0-4.78,0-.14,0-.28,0-.45h11.87c0,.17,0,.31,0,.45,0,1.56,0,3.11,0,4.67,0,2.11,1.63,3.76,3.7,3.76,2.05,0,3.7-1.67,3.7-3.76,0-1.56,0-3.11,0-4.67,0-.14,0-.28,0-.41.05-.03.07-.05.1-.05,1.68.01,3.38-.07,5.05.05,2.77.2,4.86,2.71,4.87,5.66,0,4.01,0,8.01,0,12.02,0,7.49,0,14.99,0,22.48,0,2.78-1.77,5.02-4.42,5.59-.39.08-.8.12-1.2.12-11.25,0-22.51,0-33.76,0-.96,0-1.94.05-2.87-.12-2.68-.51-4.46-2.78-4.46-5.58,0-4.6,0-9.2,0-13.81,0-6.88,0-13.77,0-20.65,0-2.75,1.65-4.95,4.22-5.6.42-.11.87-.16,1.31-.17,1.4-.02,2.8,0,4.2,0,.09,0,.18.02.29.03ZM3.88,18.08c0,.18,0,.31,0,.43,0,8.52,0,17.04,0,25.55,0,2.12,1.41,3.52,3.54,3.52,11.73,0,23.47,0,35.2,0,2.08,0,3.5-1.41,3.5-3.48,0-8.53,0-17.06,0-25.59v-.43H3.88Z" />
    </svg>
  );
}

function SeguroReferenceIcon({ className = "" }: { className?: string }) {
  return <ShieldCheck className={className} />;
}

function VooReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" aria-hidden="true" fill="currentColor">
      <path d="M16.73,46.52l5.55-3.76-1.6-16.3-16.9,6.15.39-5.17,4.92-3.5c0-1.81,0-5.3,1.65-6.47,1.86-1.32,2.94,1.63,3.28,2.99l6.38-4.46c.76-3.29.76-6.75,1.33-10.08.29-1.72,1.03-4.94,3.27-4.94s2.98,3.21,3.27,4.94c.57,3.33.58,6.8,1.33,10.08l6.38,4.46c.34-1.36,1.42-4.31,3.28-2.99,1.66,1.17,1.66,4.66,1.65,6.47l4.92,3.5.39,5.17-16.9-6.15-1.6,16.3,5.55,3.76v2.49h-16.54v-2.49Z" />
    </svg>
  );
}

function HospedagemReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7.1A4 4 0 0 1 22 14.56V21h-2v-2H4v2H2v-6.44A4 4 0 0 1 4 11.1V4zm2 0v6h5V8a2 2 0 0 0-2-2H6zm7 6h5V4h-5v6zm-7 2a2 2 0 0 0-2 2v3h16v-3a2 2 0 0 0-2-2H6z" />
    </svg>
  );
}

function TransportesReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4 16c0 .88.39 1.67 1 2.22V20a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h8v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm9 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM6 6h12v5H6V6z" />
    </svg>
  );
}

function ExperienciasReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M22 10V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v4a2 2 0 0 1 0 4v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 1 0-4z" />
    </svg>
  );
}

function RestaurantesReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M4 2h1.15v7h.85V2h1.15v7H8V2h1.15v7H10V2h1.15v7.8c0 1.55-.9 2.88-2.15 3.5V22H6.15v-8.7C4.9 12.68 4 11.35 4 9.8V2z" />
      <path d="M17.8 2c1.45 1.1 2.2 3.7 2.2 6.6V22h-2.6v-7.4h-2.2c-.66 0-1.2-.54-1.2-1.2V8.6C14 5.7 15.3 2.85 17.8 2z" />
    </svg>
  );
}

function OrcamentoReferenceIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M6 2h12a1 1 0 0 1 1 1v19l-3-2-3 2-3-2-3 2-3-2V3a1 1 0 0 1 1-1zm3 6h6V6H9v2zm0 4h6v-2H9v2zm0 4h4v-2H9v2z" />
    </svg>
  );
}

function InstagramIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
}

function TituloSecao({ titulo, Icone = RoteiroReferenceIcon }: { titulo: string; Icone?: ({ className }: { className?: string }) => JSX.Element }) {
  return (
    <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-white sm:text-lg">
      <Icone className="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
      {titulo}
    </h2>
  );
}

interface Voo {
  id: number;
  companhia: string;
  numero: string;
  tipoTrecho?: "IDA" | "VOLTA";
  conexao?: number | null;
  data: string;
  origem: string;
  destino: string;
  partida: string;
  chegada: string;
  duracao: string;
  documento?: string | null;
  documentoTipo?: "pdf" | "imagem" | null;
}

interface ItemOrc {
  id: number;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  desconto: number;
}

interface DocumentoPacote {
  id: number;
  nome: string;
  tipo: string;
  arquivo: string;
  exibirNoRoteiro?: boolean;
  categoriaAnexo?: "outros" | "voo" | "hospedagem" | "traslado" | "ingresso" | "seguro";
  dadosIA?: Record<string, unknown>;
}

interface Pacote {
  id: number;
  operador: string;
  link: string;
  linkVolta?: string;
  descricao: string;
  foto?: string | null;
  fotoNome?: string;
  valor?: number;
  // Extended fields from PacotesForm
  ciaAerea?: string;
  ciaAereaVolta?: string;
  numeroVooIda?: string;
  numeroVooVolta?: string;
  bagagemIda?: string;
  bagagemVolta?: string;
  origem?: string;
  destino?: string;
  reserva?: string;
  reservaVolta?: string;
  dataIda?: string;
  dataVolta?: string;
  passageiros?: string;
  origemIda?: string;
  destinoIda?: string;
  duracaoIda?: string;
  origemVolta?: string;
  destinoVolta?: string;
  duracaoVolta?: string;
  horaSaidaIda?: string;
  horaChegadaIda?: string;
  horaSaidaVolta?: string;
  horaChegadaVolta?: string;
  politicaAlteracoesCancelamentos?: string;
  hospedagemNome?: string;
  hospedagemEndereco?: string;
  hospedagemTelefone?: string;
  hospedagemEmail?: string;
  hospedagemCheckin?: string;
  hospedagemCheckout?: string;
  hospedagemHorarioCheckin?: string;
  hospedagemHorarioCheckout?: string;
  hospedagemTipoQuarto?: string;
  hospedagemRegime?: string;
  hospedagemComodidades?: string;
  hospedagemPoliticasCondicoesInformacoesEspeciais?: string;
  hospedagemNoites?: string;
  hospedagemLink?: string;
  hospedagemLinks?: string[];
  hospedagemFoto?: string | null;
  seguroAssistencia?: string;
  seguroSeguradora?: string;
  seguroPlano?: string;
  seguroNumeroReserva?: string;
  seguroNumeroConfirmacao?: string;
  seguroApoliceCertificado?: string;
  seguroSegurados?: string;
  seguroDestino?: string;
  seguroAmbitoCobertura?: string;
  seguroVigenciaInicio?: string;
  seguroVigenciaFim?: string;
  seguroCoberturas?: string;
  seguroValor?: number;
  seguroObservacoes?: string;
  trasladoTipo?: string;
  trasladoData?: string;
  trasladoHorario?: string;
  trasladoLocalPartida?: string;
  trasladoLocalChegada?: string;
  trasladoVeiculoEmpresa?: string;
  trasladoObservacoes?: string;
  ingressoNomeAtracao?: string;
  ingressoData?: string;
  ingressoHorario?: string;
  ingressoQuantidade?: string;
  ingressoObservacoes?: string;
  ingressos?: Array<{
    nomeAtracao?: string;
    data?: string;
    horario?: string;
    quantidade?: string;
    observacoes?: string;
  }>;
  urlOperador?: string[];
  documentos?: DocumentoPacote[];
}

interface Orcamento {
  publicToken?: string;
  id: number;
  numero: string;
  cliente: string;
  email: string;
  passageiros?: string[];
  destino?: string;
  agenteViagem?: string;
  status: "Rascunho" | "Enviado" | "Aprovado" | "Rejeitado" | "Cancelado";
  dataCriacao: string;
  dataValidade?: string;
  observacoes?: string;
  itens: ItemOrc[];
  pacotes?: Pacote[];
  voos?: Voo[];
  hospedagem?: any[];
  roteiro?: string;
  dayByDay?: any[];
  transporte?: any[];
  restaurante?: any[];
  experiencias?: any[];
  seguro?: any[];
}

interface DiaRoteiroExibicao {
  id: number;
  titulo: string;
  data?: string;
  atividades: Array<{
    id: number;
    hora?: string;
    descricao: string;
    tipo?: string;
  }>;
}

interface BlocoRoteiro {
  id: number;
  titulo: string;
  linhas: string[];
}

interface SecaoRoteiroFinal {
  titulo: string;
  linhas: string[];
}

function limparLinhaRoteiro(linha: string): string {
  return String(linha || '')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/^#{1,6}\s*/g, '')
    .trim();
}

function ehInicioDeSecaoOcultaDayByDay(linha: string): boolean {
  const texto = limparLinhaRoteiro(linha)
    .replace(/^[-*•]\s*/, '')
    .replace(/^\d+\s*[).:-]\s*/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  return /^(destaques imperdiveis|dicas praticas|principais atracoes|apresentacoes e espetaculos|sugestoes(?: para alimentacao)?|informacoes importantes|observacoes|atencao)(?:\s*:|$)/.test(texto);
}

function filtrarAtividadesDayByDay(atividades: any[]): any[] {
  let ignorandoSecao = false;

  return atividades.filter((atividade) => {
    const descricao = String(atividade?.descricao || atividade?.atividade || '').trim();
    if (ehInicioDeSecaoOcultaDayByDay(descricao)) {
      ignorandoSecao = true;
      return false;
    }

    return !ignorandoSecao;
  });
}

function ehInicioDoGuiaNoDayByDay(descricao: string): boolean {
  const texto = descricao
    .trim()
    .replace(/^[-*•]\s*/, '')
    .replace(/^#{1,6}\s*/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  return /^(?:🎢\s*)?guia das atracoes\b/.test(texto);
}

function filtrarAtividadesUltimoDia(atividades: any[]): any[] {
  const atividadesAteOFimDoDia: any[] = [];

  for (const atividade of atividades) {
    const descricao = String(atividade?.descricao || atividade?.atividade || '').trim();
    if (/^-{3,}$/.test(descricao) || ehInicioDoGuiaNoDayByDay(descricao)) {
      break;
    }

    atividadesAteOFimDoDia.push(atividade);
  }

  return filtrarAtividadesDayByDay(atividadesAteOFimDoDia);
}

function normalizarTextoRoteiro(texto: string): string {
  return sanitizarTextoPublico(texto)
    .replace(/\r\n/g, '\n')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/(\d+\))\s+/g, '\n$1 ')
    .replace(/\s+(Dia\s+\d+)\s*(?=[-:–—])/gi, '\n$1 ')
    .replace(/\s+(Dia a dia sugerido|Resumo inspirador)/gi, '\n\n$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function ehMensagemTecnicaProvedor(texto?: string | null): boolean {
  const valor = String(texto || "").trim().toLowerCase();
  if (!valor) return false;

  return [
    /nenhum provedor (?:encontrou|retornou|respondeu)/,
    /resposta sem url/,
    /incorrect api key/,
    /api key (?:provided|invalid|missing)/,
    /\b(?:401|403|429)\b.{0,80}\b(?:api|status|unauthorized|forbidden|quota|rate limit|no body)\b/,
    /\b(?:groq|openai|gemini|cloudflare|wonderful)\s*:.{0,120}\b(?:erro|error|status|resposta sem|api key)\b/,
    /^\s*\{?"?error"?\s*:/,
  ].some((padrao) => padrao.test(valor));
}

function sanitizarTextoPublico(texto?: string | null): string {
  return String(texto || "")
    .split(/\r?\n/)
    .filter((linha) => !ehMensagemTecnicaProvedor(linha))
    .join("\n")
    .trim();
}

function obterImagemPublicaSegura(valor?: string | null): string {
  const imagem = valor?.trim();
  if (!imagem || ehMensagemTecnicaProvedor(imagem)) return "";
  if (/^(?:data:image\/|blob:)/i.test(imagem)) return imagem;
  return obterLinkExternoSeguro(imagem);
}

function obterLinkHospedagem(...valores: unknown[]): string {
  for (const valor of valores) {
    if (typeof valor === "string" && valor.trim()) return valor.trim();
  }
  return "";
}

function normalizarFotosHospedagem(hosp: any): string[] {
  const fotosNovas = Array.isArray(hosp?.fotosHospedagem) ? hosp.fotosHospedagem : [];
  const fotoAntiga = typeof hosp?.fotoHospedagem === 'string' && hosp.fotoHospedagem.trim()
    ? [hosp.fotoHospedagem.trim()]
    : [];

  return Array.from(
    new Set(
      [...fotosNovas, ...fotoAntiga]
        .map((foto) => obterImagemPublicaSegura(String(foto || '')))
        .filter(Boolean)
    )
  );
}

function extrairDiasDoRoteiro(texto: string): DiaRoteiroExibicao[] {
  const linhas = normalizarTextoRoteiro(texto)
    .split('\n')
    .map((linha) => String(linha || '').trim());

  const dias: DiaRoteiroExibicao[] = [];
  let diaAtual: DiaRoteiroExibicao | null = null;

  const criarDia = (titulo: string) => {
    diaAtual = {
      id: dias.length + 1,
      titulo,
      atividades: [],
    };

    dias.push(diaAtual);
  };

  let ignorandoSecao = false;

  for (let indiceLinha = 0; indiceLinha < linhas.length; indiceLinha += 1) {
    const linha = linhas[indiceLinha];
    const textoLimpo = limparLinhaRoteiro(linha);
    if (!textoLimpo) {
      continue;
    }

    if (/^-{3,}$/.test(textoLimpo)) {
      const existeOutroDiaDepois = linhas
        .slice(indiceLinha + 1)
        .some((linhaSeguinte) => /^(?:[-*•]\s*)?(?:#{1,6}\s*)?(?:\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s*[–—-]\s*.+|dia\s*0*\d+\b)/i.test(linhaSeguinte.trim()));
      if (!existeOutroDiaDepois) {
        break;
      }
      continue;
    }

    if (ehInicioDeSecaoOcultaDayByDay(textoLimpo)) {
      ignorandoSecao = true;
      continue;
    }

    if (ignorandoSecao) {
      const ehNovoDia = /^dia\s+\d+\b/i.test(textoLimpo) || /^(\d+)\)\s*(.+)$/i.test(textoLimpo);
      const ehNovaSecaoPrincipal = /^(roteiro de |dia a dia sugerido|resumo inspirador)/i.test(textoLimpo);

      if (!ehNovoDia && !ehNovaSecaoPrincipal) {
        continue;
      }

      ignorandoSecao = false;
    }

    const linhaDia = textoLimpo.replace(/^[-*•]\s*/, "");
    const matchCabecalhoComData = linhaDia.match(/^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s*[–—-]\s*(.+)$/);
    if (matchCabecalhoComData) {
      const numeroDia = dias.length + 1;
      const dataInformada = matchCabecalhoComData[1];
      const partesTitulo = matchCabecalhoComData[2].split("|").map((parte) => parte.trim()).filter(Boolean);
      const tituloCompleto = partesTitulo.length > 1
        ? partesTitulo.join(" | ")
        : matchCabecalhoComData[2].trim();
      const data = dataInformada.includes("/")
        ? (() => {
            const [dia, mes, anoOriginal] = dataInformada.split("/");
            const ano = anoOriginal
              ? anoOriginal.length === 2 ? `20${anoOriginal}` : anoOriginal
              : "";
            return ano
              ? `${ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`
              : dataInformada;
          })()
        : undefined;

      criarDia(`Dia ${numeroDia} - ${tituloCompleto}`);
      diaAtual!.data = data;
      continue;
    }

    const matchDia = linhaDia.match(/^(?:\d+\s*[).:-]\s*)?dia\s*0*(\d+)\s*(?:[-:–—]\s*|\(\s*)?(.*)$/i);
    if (matchDia) {
      const numeroDia = Number(matchDia[1]);
      let complemento = String(matchDia[2] || "").replace(/\)\s*$/, "").trim();
      const dataMatch = complemento.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/);
      const data = dataMatch
        ? dataMatch[1].includes("/")
          ? (() => {
              const [dia, mes, anoOriginal] = dataMatch[1].split("/");
              const ano = anoOriginal.length === 2 ? `20${anoOriginal}` : anoOriginal;
              return `${ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
            })()
          : dataMatch[1]
        : undefined;

      if (dataMatch) {
        complemento = complemento
          .replace(dataMatch[0], " ")
          .replace(/^[\s():–—-]+|[\s():–—-]+$/g, "")
          .trim();
      }

      const diaTitulo = `Dia ${numeroDia}`;
      const titulo = complemento ? `${diaTitulo} - ${complemento}` : diaTitulo;
      criarDia(titulo);
      diaAtual!.data = data;
      continue;
    }

    const matchNumerado = textoLimpo.match(/^(\d+)\)\s*(.+)$/);
    if (matchNumerado && /(dia|roteiro|itiner|programa)/i.test(matchNumerado[2])) {
      criarDia(`Dia ${matchNumerado[1]} - ${matchNumerado[2].trim()}`);
      continue;
    }

    if (diaAtual) {
      const descricao = textoLimpo.replace(/^[-*•]\s+/, '').trim();
      if (descricao) {
        diaAtual.atividades.push({
          id: Date.now() + diaAtual.atividades.length,
          descricao,
        });
      }
    }
  }

  return dias;
}

function normalizarDataRoteiro(data?: string): string {
  const valor = String(data || "").trim();
  const iso = valor.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];

  const brasileira = valor.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (!brasileira) return "";
  const anoInformado = brasileira[3]
    ? brasileira[3].length === 2 ? `20${brasileira[3]}` : brasileira[3]
    : "";
  return anoInformado
    ? `${anoInformado}-${brasileira[2].padStart(2, "0")}-${brasileira[1].padStart(2, "0")}`
    : `${brasileira[2].padStart(2, "0")}-${brasileira[1].padStart(2, "0")}`;
}

function extrairDataDoTituloDia(titulo?: string): string {
  const texto = String(titulo || "").trim();
  const completa = texto.match(/\b(\d{1,2}\/\d{1,2}\/\d{2,4})\b/);
  if (completa) return completa[1];

  const curta = texto.match(/\b(\d{1,2}\/\d{1,2})\b/);
  return curta ? curta[1] : "";
}

function inferirDatasSequenciais(dias: DiaRoteiroExibicao[]): DiaRoteiroExibicao[] {
  const anos = dias
    .map((dia) => {
      const valor = String(dia.data || extrairDataDoTituloDia(dia.titulo) || "");
      const completa = valor.match(/\b\d{1,2}\/\d{1,2}\/(\d{2,4})\b/);
      if (completa) return completa[1].length === 2 ? `20${completa[1]}` : completa[1];
      const iso = valor.match(/^(\d{4})-\d{2}-\d{2}/);
      return iso ? iso[1] : "";
    })
    .find((ano) => ano);
  const anoViagem = anos || "";

  const resultado = dias.map((dia) => ({ ...dia }));

  resultado.forEach((dia) => {
    if (dia.data) {
      const normalizada = normalizarDataRoteiro(dia.data);
      if (/^\d{4}-\d{2}-\d{2}$/.test(normalizada)) {
        dia.data = normalizada;
        return;
      }
    }

    const tituloOuData = String(dia.data || extrairDataDoTituloDia(dia.titulo) || "");
    const curta = tituloOuData.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
    if (curta) {
      const ano = curta[3]
        ? curta[3].length === 2 ? `20${curta[3]}` : curta[3]
        : anoViagem;
      if (ano) {
        dia.data = `${ano}-${curta[2].padStart(2, "0")}-${curta[1].padStart(2, "0")}`;
      }
    }
  });

  resultado.forEach((dia, index) => {
    if (dia.data) return;

    let dataAnterior = "";
    for (let anterior = index - 1; anterior >= 0 && !dataAnterior; anterior--) {
      dataAnterior = resultado[anterior].data || "";
    }
    if (dataAnterior) {
      const [ano, mes, diaMes] = dataAnterior.split("-").map(Number);
      const proxima = new Date(ano, mes - 1, diaMes + 1);
      dia.data = [
        proxima.getFullYear(),
        String(proxima.getMonth() + 1).padStart(2, "0"),
        String(proxima.getDate()).padStart(2, "0"),
      ].join("-");
      return;
    }

    let dataPosterior = "";
    for (let posterior = index + 1; posterior < resultado.length && !dataPosterior; posterior++) {
      dataPosterior = resultado[posterior].data || "";
    }
    if (dataPosterior) {
      const [ano, mes, diaMes] = dataPosterior.split("-").map(Number);
      const anterior = new Date(ano, mes - 1, diaMes - (resultado.length - index));
      dia.data = [
        anterior.getFullYear(),
        String(anterior.getMonth() + 1).padStart(2, "0"),
        String(anterior.getDate()).padStart(2, "0"),
      ].join("-");
    }
  });

  return resultado;
}

function removerDataTituloDia(titulo: string): string {
  return titulo
    .replace(/\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/g, "")
    .replace(/\s*[-–—:]\s*[-–—:]\s*/g, " - ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s*[-–—:]\s*$/, "")
    .trim();
}

function formatarCabecalhoDia(dia: DiaRoteiroExibicao, numeroDia: number): {
  prefixo: string;
  titulo: string;
} {
  const tituloLimpo = removerDataTituloDia(dia.titulo)
    .replace(/^dia\s*0*\d+\s*(?:[-–—:|]\s*)?/i, "")
    .trim();

  const valorData = String(dia.data || extrairDataDoTituloDia(dia.titulo) || "").trim();
  const dataNormalizada = normalizarDataRoteiro(valorData);
  let dataFormatada = "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(dataNormalizada)) {
    const [ano, mes, diaMes] = dataNormalizada.split("-");
    dataFormatada = `${diaMes}/${mes}/${ano}`;
  } else {
    const dataCurta = valorData.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
    if (dataCurta) {
      const ano = dataCurta[3]
        ? dataCurta[3].length === 2 ? `20${dataCurta[3]}` : dataCurta[3]
        : "";
      dataFormatada = [
        `${dataCurta[1].padStart(2, "0")}/${dataCurta[2].padStart(2, "0")}`,
        ano,
      ].filter(Boolean).join("/");
    }
  }

  const prefixo = [
    `Dia ${numeroDia}`,
    dataFormatada,
  ].filter(Boolean).join(" - ");

  return {
    prefixo: prefixo || `Dia ${numeroDia}`,
    titulo: tituloLimpo,
  };
}

function normalizarAtividadeRoteiro(descricao: string): string {
  return descricao
    .replace(/^sugest[aã]o\s+ia\s*:\s*/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function atividadesRoteiroDuplicadas(a: string, b: string): boolean {
  const chaveA = normalizarAtividadeRoteiro(a);
  const chaveB = normalizarAtividadeRoteiro(b);
  if (!chaveA || !chaveB) return false;
  if (chaveA === chaveB) return true;
  if (chaveA.includes(chaveB) || chaveB.includes(chaveA)) return true;

  const palavrasIgnoradas = new Set([
    "aproveitar", "como", "com", "da", "de", "dia", "do", "dos", "e",
    "em", "famlia", "familia", "fazer", "mais", "para", "por", "que",
    "seguir", "um", "uma", "vale", "no", "na", "nos", "nas", "ao",
  ]);
  const palavrasA = new Set(chaveA.split(" ").filter((palavra) => palavra.length > 2 && !palavrasIgnoradas.has(palavra)));
  const palavrasB = new Set(chaveB.split(" ").filter((palavra) => palavra.length > 2 && !palavrasIgnoradas.has(palavra)));
  if (palavrasA.size === 0 || palavrasB.size === 0) return false;

  let intersecao = 0;
  palavrasA.forEach((palavra) => {
    if (palavrasB.has(palavra)) intersecao += 1;
  });

  const uniao = new Set([...palavrasA, ...palavrasB]).size;
  const coberturaMenor = intersecao / Math.min(palavrasA.size, palavrasB.size);
  return coberturaMenor >= 0.70 || intersecao / uniao >= 0.55;
}

function deduplicarAtividadesRoteiro(atividades: DiaRoteiroExibicao["atividades"]): DiaRoteiroExibicao["atividades"] {
  return atividades.filter((atividade, index) => {
    const descricao = String(atividade.descricao || "").trim();
    if (!descricao) return false;

    return !atividades.slice(0, index).some((anterior) =>
      atividadesRoteiroDuplicadas(anterior.descricao || "", descricao),
    );
  });
}

function montarDiasRoteiroExibicao(dayByDay: any[] | undefined, roteiro: string): DiaRoteiroExibicao[] {
  const diasSalvos: DiaRoteiroExibicao[] = Array.isArray(dayByDay)
    ? dayByDay.map((dia, index) => ({
        id: dia.id ?? index + 1,
        titulo: String(dia.titulo || `Dia ${index + 1}`).trim(),
        data: dia.data || extrairDataDoTituloDia(dia.titulo),
        atividades: Array.isArray(dia.atividades)
          ? (index === dayByDay.length - 1
            ? filtrarAtividadesUltimoDia(dia.atividades)
            : filtrarAtividadesDayByDay(dia.atividades)
          ).map((atividade: any, atividadeIndex: number) => ({
              id: atividade.id ?? atividadeIndex + 1,
              hora: atividade.hora,
              descricao: String(atividade.descricao || atividade.atividade || "").trim(),
              tipo: atividade.tipo,
            }))
          : [],
      }))
    : [];
  const diasDoRoteiro = extrairDiasDoRoteiro(roteiro);

  if (diasDoRoteiro.length === 0) return inferirDatasSequenciais(diasSalvos);

  const indicesSalvosUsados = new Set<number>();
  const diasMesclados = diasDoRoteiro.map((diaRoteiro, index) => {
    const dataRoteiro = normalizarDataRoteiro(diaRoteiro.data);
    const numeroDia = Number(diaRoteiro.titulo.match(/^dia\s*0*(\d+)/i)?.[1]);
    let indiceSalvo = dataRoteiro
      ? diasSalvos.findIndex((dia, savedIndex) =>
          !indicesSalvosUsados.has(savedIndex) && normalizarDataRoteiro(dia.data) === dataRoteiro)
      : -1;

    if (indiceSalvo < 0 && numeroDia) {
      indiceSalvo = diasSalvos.findIndex((dia, savedIndex) =>
        !indicesSalvosUsados.has(savedIndex) && Number(dia.titulo.match(/^dia\s*0*(\d+)/i)?.[1]) === numeroDia);
    }

    if (indiceSalvo < 0 && diasSalvos[index] && !indicesSalvosUsados.has(index)) {
      indiceSalvo = index;
    }

    const diaSalvo = indiceSalvo >= 0 ? diasSalvos[indiceSalvo] : undefined;
    if (indiceSalvo >= 0) indicesSalvosUsados.add(indiceSalvo);

    const atividadesRoteiro = deduplicarAtividadesRoteiro(diaRoteiro.atividades || []);
    const atividadesSalvas = deduplicarAtividadesRoteiro(
      (diaSalvo?.atividades || []).filter((atividade) =>
        atividadesRoteiro.length === 0 ||
        !/^sugest[aã]o\s+ia$/i.test(String(atividade.tipo || "").trim()),
      ),
    );
    const atividadesMescladas = atividadesRoteiro.length > 0
      ? [...atividadesRoteiro, ...atividadesSalvas]
      : atividadesSalvas;
    const atividades = deduplicarAtividadesRoteiro(atividadesMescladas);

    return {
      ...diaRoteiro,
      id: diaSalvo?.id ?? index + 1,
      titulo: diaRoteiro.titulo || diaSalvo?.titulo || `Dia ${index + 1}`,
      data: diaRoteiro.data || diaSalvo?.data || extrairDataDoTituloDia(diaRoteiro.titulo),
      atividades,
    };
  });

  diasSalvos.forEach((dia, index) => {
    if (!indicesSalvosUsados.has(index)) {
      diasMesclados.push({
        ...dia,
        id: dia.id ?? diasMesclados.length + 1,
        atividades: deduplicarAtividadesRoteiro(dia.atividades),
      });
    }
  });

  return inferirDatasSequenciais(diasMesclados);
}

function extrairBlocosRoteiro(texto: string): { cabecalho: string; blocos: BlocoRoteiro[] } {
  const linhas = normalizarTextoRoteiro(texto)
    .split('\n')
    .map((linha) => String(linha || '').trim())
    .filter(Boolean);

  const cabecalho = linhas.find((linha) => !/^dia\s+\d+\b/i.test(linha)) || '';
  const blocos: BlocoRoteiro[] = [];
  let blocoAtual: BlocoRoteiro | null = null;

  for (const linha of linhas) {
    const textoLimpo = limparLinhaRoteiro(linha);
    if (!textoLimpo) continue;

    if (textoLimpo === cabecalho) {
      continue;
    }

    const linhaDia = textoLimpo.replace(/^[-*•]\s*/, "");
    const matchDia = linhaDia.match(/^(dia\s+\d+)(?:\s*[-:–—]\s*(.+))?/i);
    if (matchDia) {
      const titulo = matchDia[2]?.trim()
        ? `${matchDia[1].replace(/\s+/g, ' ').replace(/^dia/i, 'Dia')} - ${matchDia[2].trim()}`
        : matchDia[1].replace(/\s+/g, ' ').replace(/^dia/i, 'Dia');

      blocoAtual = {
        id: blocos.length + 1,
        titulo,
        linhas: [],
      };

      blocos.push(blocoAtual);
      continue;
    }

    if (!blocoAtual) {
      continue;
    }

    const linhaConteudo = textoLimpo.replace(/^[-*•]\s+/, '').trim();
    if (linhaConteudo) {
      blocoAtual.linhas.push(linhaConteudo);
    }
  }

  return { cabecalho, blocos };
}

function separarSecoesUltimoDia(linhas: string[]): {
  linhasPrincipais: string[];
  secoesFinais: SecaoRoteiroFinal[];
} {
  const linhasPrincipais: string[] = [];
  const secoesFinais: SecaoRoteiroFinal[] = [];
  let secaoAtual: SecaoRoteiroFinal | null = null;

  for (const linhaOriginal of linhas) {
    const linha = limparLinhaRoteiro(linhaOriginal);
    const titulo = linha.toLowerCase().replace(/:\s*$/, '').trim();

    if (!linha) {
      continue;
    }

    if (titulo === 'destaques imperdíveis') {
      secaoAtual = { titulo: 'Destaques imperdíveis', linhas: [] };
      secoesFinais.push(secaoAtual);
      continue;
    }

    if (titulo === 'dicas práticas') {
      secaoAtual = secoesFinais.find((secao) => secao.titulo === 'Dicas práticas') || { titulo: 'Dicas práticas', linhas: [] };
      if (!secoesFinais.includes(secaoAtual)) {
        secoesFinais.push(secaoAtual);
      }
      continue;
    }

    if (secaoAtual) {
      secaoAtual.linhas.push(linha);
      continue;
    }

    linhasPrincipais.push(linha);
  }

  return { linhasPrincipais, secoesFinais };
}

function separarTituloERestoRoteiro(titulo: string): { prefixo: string; resto: string } {
  const tituloLimpo = titulo
    .replace(/\s*[-–—]\s*$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  const comData = tituloLimpo.match(
    /^(Dia\s+\d+)\s*[-–—]\s*(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{4}-\d{2}-\d{2})(?:\s*[-–—]\s*(.+))?$/i,
  );

  if (comData) {
    return {
      prefixo: `${comData[1]} - ${comData[2]}`.trim(),
      resto: (comData[3] || "").trim(),
    };
  }

  const separacao = tituloLimpo.match(/^(.+?)\s*[-–—]\s*(.+)$/);
  if (separacao) {
    return {
      prefixo: separacao[1].trim(),
      resto: separacao[2].trim(),
    };
  }

  return { prefixo: tituloLimpo, resto: "" };
}

function ehRoteiroInterativoMarkdown(texto: string): boolean {
  return (
    /^#{1,6}\s+\d{1,2}\/\d{1,2}\s+[–—-]\s+[^|\n]+\|.+$/m.test(texto) &&
    /🎢\s*Guia das atrações/i.test(texto) &&
    /🚗\s*Deslocamentos/i.test(texto)
  );
}

function renderizarMarkdownInline(texto: string, prefixoChave: string): JSX.Element[] {
  return texto
    .split(/(\[.+?]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .filter(Boolean)
    .map((parte, index) => {
      const link = parte.match(/^\[(.+?)]\(([^)]+)\)$/);
      if (link) {
        const href = obterLinkExternoSeguro(link[2]);
        return href ? (
          <a
            key={`${prefixoChave}-${index}`}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#ffb15c] underline decoration-white/40 underline-offset-2 hover:text-white"
          >
            {link[1]}
          </a>
        ) : (
          <span key={`${prefixoChave}-${index}`}>{link[1]}</span>
        );
      }

      if (parte.startsWith("**") && parte.endsWith("**")) {
        return <strong key={`${prefixoChave}-${index}`}>{parte.slice(2, -2)}</strong>;
      }
      if (parte.startsWith("*") && parte.endsWith("*")) {
        return <em key={`${prefixoChave}-${index}`}>{parte.slice(1, -1)}</em>;
      }
      return <span key={`${prefixoChave}-${index}`}>{parte}</span>;
    });
}

function RenderRoteiroInterativoMarkdown({ texto }: { texto: string }) {
  const linhas = sanitizarTextoPublico(texto).replace(/\r\n?/g, "\n").split("\n");
  const blocos: Array<
    | { tipo: "heading"; nivel: number; texto: string }
    | { tipo: "paragraph"; texto: string }
    | { tipo: "list"; ordenada: boolean; itens: string[] }
  > = [];

  for (let indice = 0; indice < linhas.length;) {
    const linha = linhas[indice].trim();
    if (!linha) {
      indice += 1;
      continue;
    }

    const heading = linha.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocos.push({ tipo: "heading", nivel: heading[1].length, texto: heading[2] });
      indice += 1;
      continue;
    }

    const primeiroItem = linha.match(/^([-*+]|•|\d+[.)])\s+(.+)$/);
    if (primeiroItem) {
      const ordenada = /^\d/.test(primeiroItem[1]);
      const itens: string[] = [];
      while (indice < linhas.length) {
        const item = linhas[indice].trim().match(/^([-*+]|•|\d+[.)])\s+(.+)$/);
        if (!item || /^\d/.test(item[1]) !== ordenada) break;
        itens.push(item[2]);
        indice += 1;
      }
      blocos.push({ tipo: "list", ordenada, itens });
      continue;
    }

    const paragrafo = [linha];
    indice += 1;
    while (indice < linhas.length && linhas[indice].trim()) {
      if (/^(#{1,6})\s+/.test(linhas[indice].trim()) || /^([-*+]|•|\d+[.)])\s+/.test(linhas[indice].trim())) {
        break;
      }
      paragrafo.push(linhas[indice].trim());
      indice += 1;
    }
    blocos.push({ tipo: "paragraph", texto: paragrafo.join(" ") });
  }

  return (
    <article className="space-y-4 rounded-[28px] bg-[#0b0635] px-4 py-5 text-white shadow-[0_14px_36px_rgba(5,2,24,0.35)] sm:px-6 sm:py-6" style={{ fontFamily: "Montserrat, sans-serif" }}>
      {blocos.map((bloco, index) => {
        if (bloco.tipo === "heading") {
          const conteudo = renderizarMarkdownInline(bloco.texto, `interactive-heading-${index}`);
          const isDay = /^\d{1,2}\/\d{1,2}\s+[–—-]\s+.+\|/i.test(bloco.texto);
          if (bloco.nivel === 1) {
            return <h1 key={index} className="text-xl font-extrabold leading-tight text-[#ff8b1f] sm:text-2xl">{conteudo}</h1>;
          }
          return (
            <h2
              key={index}
              className={isDay
                ? "border-b border-white/15 pb-2 pt-3 text-base font-bold leading-6 text-[#ffb15c]"
                : "pt-3 text-lg font-extrabold leading-6 text-[#ff8b1f]"}
            >
              {conteudo}
            </h2>
          );
        }

        if (bloco.tipo === "list") {
          const Lista = bloco.ordenada ? "ol" : "ul";
          return (
            <Lista key={index} className={`${bloco.ordenada ? "list-decimal" : "list-disc"} list-inside space-y-2 pl-1 text-sm leading-6 text-slate-200 marker:text-[#ff8b1f]`}>
              {bloco.itens.map((item, itemIndex) => (
                <li key={`${index}-${itemIndex}`}>
                  {renderizarMarkdownInline(item, `interactive-list-${index}-${itemIndex}`)}
                </li>
              ))}
            </Lista>
          );
        }

        return (
          <p key={index} className="whitespace-pre-line text-sm leading-6 text-slate-200">
            {renderizarMarkdownInline(bloco.texto, `interactive-paragraph-${index}`)}
          </p>
        );
      })}
    </article>
  );
}

function RenderRoteiroTexto({ texto, diasSalvos = [] }: {
  texto: string;
  diasSalvos?: DiaRoteiroExibicao[];
}) {
  if (ehRoteiroInterativoMarkdown(texto)) {
    return <RenderRoteiroInterativoMarkdown texto={texto} />;
  }

  const { cabecalho, blocos } = extrairBlocosRoteiro(texto);
  const numerosDias = new Set(
    blocos
      .map((bloco) => Number(bloco.titulo.match(/^dia\s+(\d+)/i)?.[1]))
      .filter((numeroDia) => Number.isInteger(numeroDia) && numeroDia > 0),
  );
  const blocosCompletos = [...blocos];

  diasSalvos.forEach((dia, index) => {
    const numeroDia = index + 1;
    if (numerosDias.has(numeroDia)) return;

    const dataNormalizada = normalizarDataRoteiro(
      String(dia.data || extrairDataDoTituloDia(dia.titulo) || ""),
    );
    const partesData = dataNormalizada.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const data = partesData
      ? `${partesData[3]}/${partesData[2]}/${partesData[1]}`
      : dataNormalizada.match(/^(\d{2})-(\d{2})$/)
        ? `${dataNormalizada.slice(3, 5)}/${dataNormalizada.slice(0, 2)}`
        : "";
    const tituloDia = removerDataTituloDia(dia.titulo)
      .replace(/^dia\s*0*\d+\s*(?:[-–—:|]\s*)?/i, "")
      .trim();
    const linhasAtividades = (dia.atividades || [])
      .map((atividade) => [atividade.hora, atividade.descricao].filter(Boolean).join(" - "))
      .filter(Boolean);

    blocosCompletos.push({
      id: blocosCompletos.length + 1,
      titulo: [`Dia ${numeroDia}`, data, tituloDia].filter(Boolean).join(" - "),
      linhas: linhasAtividades,
    });
    numerosDias.add(numeroDia);
  });

  const secoesFinais: SecaoRoteiroFinal[] = [];
  const blocosPrincipais = blocosCompletos.map((bloco, index) => {
    if (index !== blocosCompletos.length - 1) {
      return bloco;
    }

    const separado = separarSecoesUltimoDia(bloco.linhas);
    secoesFinais.push(...separado.secoesFinais);
    return { ...bloco, linhas: separado.linhasPrincipais };
  });
  const linhasSoltas = normalizarTextoRoteiro(texto)
    .split('\n')
    .map((linha) => String(linha || '').trim())
    .filter(Boolean);

  return (
    <div className="rounded-[28px] bg-[#0b0635] px-4 py-4 text-white shadow-[0_14px_36px_rgba(5,2,24,0.35)] sm:px-5 sm:py-5" style={{ fontFamily: "Montserrat, sans-serif" }}>
      {cabecalho && (
        <p className="mb-4 text-[13px] font-extrabold uppercase tracking-[0.18em] text-[#e07b20]">
          {cabecalho}
        </p>
      )}

      {blocosCompletos.length > 0 ? (
        <>
          <div className="relative pl-5">
            <div className="absolute left-2.5 top-1 bottom-1 w-px bg-white/15" aria-hidden="true" />

            <div className="space-y-5">
              {blocosPrincipais.map((bloco) => (
                <div key={bloco.id} className="relative">
                  <span className="absolute -left-[2px] top-6 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#ff8b1f] bg-[#0b0635] shadow-[0_0_0_4px_rgba(255,139,31,0.15)]" aria-hidden="true" />

                  <div className="rounded-[22px] bg-[#1c1848] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-5 sm:py-5">
                    {(() => {
                      const titulo = separarTituloERestoRoteiro(bloco.titulo);
                      return (
                        <>
                          <p className="text-[14px] font-bold leading-6 text-[#ff8b1f]">
                            {titulo.prefixo}
                          </p>
                          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-6 text-slate-300 marker:text-[#ff8b1f]/70">
                            {titulo.resto && (
                              <li className="font-normal">{titulo.resto}</li>
                            )}
                            {bloco.linhas.map((linha, idx) => (
                              <li key={`${bloco.id}-${idx}`} className="font-normal">
                                {linha}
                              </li>
                            ))}
                          </ul>
                        </>
                      );
                    })()}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {secoesFinais.length > 0 && (
            <div className="mt-4 space-y-3">
              {secoesFinais.map((secao) => (
                <div key={secao.titulo} className="rounded-[22px] bg-[#1c1848] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-5 sm:py-5">
                  <p className="text-[14px] font-bold leading-6 text-[#ff8b1f]">
                    {secao.titulo}
                  </p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-6 text-slate-300 marker:text-[#ff8b1f]/70">
                    {secao.linhas.map((linha, idx) => (
                      <li key={`${secao.titulo}-${idx}`} className="font-normal">
                        {linha}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="rounded-[22px] bg-[#1c1848] px-4 py-5 text-white/80">
          {linhasSoltas.length > 0 && (
            <>
              {linhasSoltas[0] && (
                <p className="text-[14px] font-bold leading-6 text-[#ff8b1f]">
                  {linhasSoltas[0]}
                </p>
              )}
              {linhasSoltas.length > 1 && (
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-6 text-slate-300 marker:text-[#ff8b1f]/70">
                  {linhasSoltas.slice(1).map((linha, index) => (
                    <li key={`roteiro-line-${index}`} className="font-normal">
                      {linha}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function obterDestinoPrincipal(orc: Orcamento): string {
  const destinoVoo =
    orc.voos?.find((item) => typeof item?.destino === "string" && item.destino.trim())?.destino || "";

  if (destinoVoo) {
    return destinoVoo;
  }

  const destinoPacoteVoo = (orc.pacotes || []).find((p: any) => p?.destinoIda?.trim() || p?.destino?.trim())?.destinoIda || 
                           (orc.pacotes || []).find((p: any) => p?.destino?.trim())?.destino || "";

  if (destinoPacoteVoo) {
    return destinoPacoteVoo;
  }

  const destinoHospedagem =
    orc.hospedagem?.find((item) => typeof item?.destino === "string" && item.destino.trim())?.destino ||
    orc.hospedagem?.find((item) => typeof item?.local === "string" && item.local.trim())?.local ||
    orc.hospedagem?.find((item) => typeof item?.cidade === "string" && item.cidade.trim())?.cidade ||
    "";

  if (destinoHospedagem) {
    return destinoHospedagem;
  }

  const destinoPacoteHospedagem = (orc.pacotes || []).find((p: any) => p?.hospedagemNome?.trim())?.hospedagemNome || "";

  if (destinoPacoteHospedagem) {
    return destinoPacoteHospedagem;
  }

  const destinoTransporte =
    orc.transporte?.find((item) => typeof item?.destino === "string" && item.destino.trim())?.destino || "";

  if (destinoTransporte) {
    return destinoTransporte;
  }

  const destinoTopLevel = typeof orc.destino === "string" ? orc.destino.trim() : "";
  if (destinoTopLevel) {
    return destinoTopLevel;
  }

  // Tenta extrair do texto da descrição do pacote
  const textoPacote = (orc.pacotes || []).map((p: any) => p.descricao || '').join(' ');
  const matchDestino = textoPacote.match(/(?:para|em)\s+([A-Za-zÀ-ÿ\s]+?)(?:\s+[em]\s+\d{2}\/|\s*\(|\s*\.)/i);
  if (matchDestino) {
    return matchDestino[1].trim();
  }

  return "Destino da viagem";
}

function formatarPeriodo(checkin: string, checkout: string): string {
  if (!checkin || !checkout) return "";

  const inicio = new Date(checkin + 'T00:00:00');
  const fim = new Date(checkout + 'T00:00:00');

  const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
  const formatadorMesAno = new Intl.DateTimeFormat('pt-BR', options);

  const diaInicio = inicio.getUTCDate();
  const diaFim = fim.getUTCDate();

  const mesAnoInicio = formatadorMesAno.format(inicio);
  const mesAnoFim = formatadorMesAno.format(fim);

  if (mesAnoInicio === mesAnoFim) {
    return `${diaInicio} a ${diaFim} de ${mesAnoInicio}`;
  } else {
    const optionsInicio: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
    const formatadorInicio = new Intl.DateTimeFormat('pt-BR', optionsInicio);
    return `${formatadorInicio.format(inicio)} a ${diaFim} de ${mesAnoFim}`;
  }
}

function formatarMoeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarDataCurta(data?: string | null) {
  if (!data) return "Nao informado";
  const valor = data.trim();
  const dataIso = valor.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
  const dataBr = valor.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const dataNormalizada = dataIso || (dataBr ? `${dataBr[3]}-${dataBr[2]}-${dataBr[1]}` : valor);
  const date = new Date(`${dataNormalizada}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Nao informado";
  return date.toLocaleDateString("pt-BR");
}

function formatarDataVooCurta(data?: string | null) {
  if (!data) return "Nao informado";

  const date = new Date(`${data}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Nao informado";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).format(date);
}

function obterLinkExternoSeguro(link?: string | null): string {
  const valor = link?.trim();
  if (!valor || ehMensagemTecnicaProvedor(valor)) return "";

  try {
    const url = new URL(/^www\./i.test(valor) ? `https://${valor}` : valor);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function pacotePossuiDadosVoo(pacote?: Partial<Pacote> | null): boolean {
  if (!pacote) return false;
  return [
    pacote.dataIda,
    pacote.ciaAerea,
    pacote.reserva,
    pacote.link,
    pacote.origemIda,
    pacote.origem,
    pacote.destinoIda,
    pacote.destino,
    pacote.duracaoIda,
    pacote.horaSaidaIda,
    pacote.horaChegadaIda,
    pacote.dataVolta,
    pacote.ciaAereaVolta,
    pacote.numeroVooVolta,
    pacote.bagagemVolta,
    pacote.reservaVolta,
    pacote.linkVolta,
    pacote.origemVolta,
    pacote.destinoVolta,
    pacote.duracaoVolta,
    pacote.horaSaidaVolta,
    pacote.horaChegadaVolta,
  ].some((valor) => typeof valor === "string" && valor.trim());
}

function pacotePossuiTrechoVolta(pacote: Partial<Pacote>): boolean {
  return [
    pacote.dataVolta,
    pacote.ciaAereaVolta,
    pacote.reservaVolta,
    pacote.linkVolta,
    pacote.origemVolta,
    pacote.destinoVolta,
    pacote.duracaoVolta,
    pacote.horaSaidaVolta,
    pacote.horaChegadaVolta,
  ].some((valor) => typeof valor === "string" && valor.trim());
}

interface DadosTrechoVoo {
  data?: string;
  ciaAerea?: string;
  numeroVoo?: string;
  bagagem?: string;
  reserva?: string;
  link?: string;
  origem?: string;
  destino?: string;
  duracao?: string;
  horaSaida?: string;
  horaChegada?: string;
}

function BlocoTrechoVoo({
  tipo,
  dados,
}: {
  tipo: "ida" | "volta";
  dados: DadosTrechoVoo;
}) {
  const linkSeguro = obterLinkExternoSeguro(dados.link);
  const campos = [
    { label: "Data", valor: dados.data ? formatarDataVooCurta(dados.data) : "" },
    { label: "CIA Aérea", valor: dados.ciaAerea },
    { label: "Nº do Voo", valor: dados.numeroVoo },
    { label: "Nº de Reserva/Localizador", valor: dados.reserva },
    { label: "Origem", valor: dados.origem },
    { label: "Destino", valor: dados.destino },
    { label: "Duração", valor: dados.duracao },
    { label: "Horário de Saída", valor: dados.horaSaida },
    { label: "Horário de Chegada", valor: dados.horaChegada },
    { label: "Bagagem", valor: dados.bagagem },
  ];
  const possuiDados = Boolean(linkSeguro) || campos.some(({ valor }) => valor?.trim());
  if (!possuiDados) return null;

  const ida = tipo === "ida";
  return (
    <section className={`min-w-0 max-w-full rounded-xl border p-4 ${ida ? "border-blue-200 bg-blue-50/70" : "border-orange-200 bg-orange-50/70"}`}>
      <div className={`mb-4 flex min-w-0 items-center gap-2 ${ida ? "text-blue-800" : "text-orange-800"}`}>
        <VooReferenceIcon className={`h-5 w-5 shrink-0 ${ida ? "" : "-rotate-180"}`} />
        <h3 className="break-words text-sm font-extrabold uppercase tracking-[0.14em]">
          {ida ? "Trecho de Ida" : "Trecho de Volta"}
        </h3>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {campos.slice(0, 3).map(({ label, valor }) => valor?.trim() ? (
          <div key={label} className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">{label}</p>
            <p className="mt-1 max-w-full text-sm font-bold text-[#0a0534] [overflow-wrap:anywhere]">{valor}</p>
          </div>
        ) : null)}
        {linkSeguro && (
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">Link</p>
            <a
              href={linkSeguro}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-1 inline-flex max-w-full items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${ida ? "bg-blue-100 text-blue-800 hover:bg-blue-200" : "bg-orange-100 text-orange-800 hover:bg-orange-200"}`}
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Abrir link</span>
            </a>
          </div>
        )}
        {campos.slice(3).map(({ label, valor }) => valor?.trim() ? (
          <div key={label} className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">{label}</p>
            <p className="mt-1 max-w-full text-sm font-bold text-[#0a0534] [overflow-wrap:anywhere]">{valor}</p>
          </div>
        ) : null)}
      </div>
    </section>
  );
}

function Countdown({ targetDate, checkoutDate }: { targetDate: string; checkoutDate?: string | null }) {
  const calcularDiferenca = (referencia: number) => {
    const alvo = +new Date(targetDate + 'T00:00:00');
    const diff = Math.abs(referencia - alvo);
    return {
      Meses: Math.floor(diff / (1000 * 60 * 60 * 24 * 30.44)),
      Dias: Math.floor((diff / (1000 * 60 * 60 * 24)) % 30.44),
      Horas: Math.floor((diff / (1000 * 60 * 60)) % 24),
      Minutos: Math.floor((diff / 1000 / 60) % 60),
      Segundos: Math.floor((diff / 1000) % 60),
    };
  };

  const [agora, setAgora] = useState(() => +new Date());

  useEffect(() => {
    const timer = setInterval(() => setAgora(+new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const alvo = +new Date(targetDate + 'T00:00:00');
  const jaPassou = alvo < agora;
  const timeLeft = calcularDiferenca(agora);
  const timerComponents = Object.entries(timeLeft);

  if (jaPassou) {
    const checkinFormatado = new Date(targetDate + 'T00:00:00').toLocaleDateString('pt-BR');
    const checkoutFormatado = checkoutDate
      ? new Date(checkoutDate + 'T00:00:00').toLocaleDateString('pt-BR')
      : null;
    return (
      <div className="py-2 text-center">
        <p className="text-sm font-semibold text-white/90">
          Viagem em {checkinFormatado}
          {checkoutFormatado ? ` até ${checkoutFormatado}` : ''}
        </p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-3 text-center text-sm font-semibold text-white/80">
        Faltam para sua viagem:
      </p>
      <div className="grid grid-cols-5 gap-2 sm:gap-3">
        {timerComponents.map(([interval, value]) => (
          <div key={interval} className="min-w-0 text-center">
            <div className="rounded-xl bg-white/12 px-1 py-2 text-lg font-bold text-white shadow-md sm:py-3 sm:text-2xl">
              {String(value).padStart(2, '0')}
            </div>
            <div className="mt-1 truncate text-[10px] font-medium text-white/70 sm:text-xs">{interval}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────

export default function RoteiroOrcamento() {
  const { numero } = useParams<{ numero: string }>();
  const [orc, setOrc] = useState<Orcamento | null>(null);
  const [itemAtivo, setItemAtivo] = useState<string>("pacotes");
  const [diaAtivoId, setDiaAtivoId] = useState<number | null>(null);
  const [carrosselHospedagemAtivo, setCarrosselHospedagemAtivo] = useState<Record<number, number>>({});
  const [carrosselPacoteHospedagemAtivo, setCarrosselPacoteHospedagemAtivo] = useState<Record<number, number>>({});
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([]);
  const [usuarioLogado, setUsuarioLogado] = useState<Funcionario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null);
  const [politicaCancelamentoMinimizada, setPoliticaCancelamentoMinimizada] = useState<Record<number, boolean>>({});
  const [seguroMinimizado, setSeguroMinimizado] = useState(true);
  const [pacotesMinimizado, setPacotesMinimizado] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("authFuncionario");
      if (raw) {
        setUsuarioLogado(JSON.parse(raw) as Funcionario);
      }
    } catch {
      setUsuarioLogado(null);
    }
  }, []);

  // Inicializa índice ativo de cada hospedagem quando o orçamento é carregado
  useEffect(() => {
    if (!orc?.hospedagem || !Array.isArray(orc.hospedagem)) return;
    setCarrosselHospedagemAtivo((prev) => {
      const next = { ...prev } as Record<number, number>;
      orc.hospedagem.forEach((_h: any, i: number) => {
        if (typeof next[i] !== 'number') next[i] = 0;
      });
      return next;
    });
  }, [orc?.hospedagem]);

  // Inicializa índice ativo de cada hospedagem de pacote
  useEffect(() => {
    if (!orc?.pacotes || !Array.isArray(orc.pacotes)) return;
    setCarrosselPacoteHospedagemAtivo((prev) => {
      const next = { ...prev } as Record<number, number>;
      orc.pacotes.forEach((p: any, i: number) => {
        if (typeof next[i] !== 'number') next[i] = 0;
      });
      return next;
    });
  }, [orc?.pacotes]);

  // Auto-play do carrossel de hospedagem direta
  useEffect(() => {
    if (!orc?.hospedagem || !Array.isArray(orc.hospedagem)) return;
    
    const interval = setInterval(() => {
      setCarrosselHospedagemAtivo((prev) => {
        const next = { ...prev } as Record<number, number>;
        orc.hospedagem.forEach((h: any, i: number) => {
          const fotos = normalizarFotosHospedagem(h);
          if (fotos.length > 1) {
            next[i] = (next[i] + 1) % fotos.length;
          }
        });
        return next;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [orc?.hospedagem]);

  // Auto-play do carrossel de hospedagem de pacote
  useEffect(() => {
    if (!orc?.pacotes || !Array.isArray(orc.pacotes)) return;
    
    const interval = setInterval(() => {
      setCarrosselPacoteHospedagemAtivo((prev) => {
        const next = { ...prev } as Record<number, number>;
        orc.pacotes.forEach((p: any, i: number) => {
          const fotos: string[] = (() => {
            const f: string[] = [];
            if (Array.isArray(p.hospedagemFotos)) f.push(...p.hospedagemFotos.filter(Boolean));
            if (p.hospedagemFoto && !f.includes(p.hospedagemFoto)) f.push(p.hospedagemFoto);
            return f.map(obterImagemPublicaSegura).filter(Boolean);
          })();
          if (fotos.length > 1) {
            next[i] = (next[i] + 1) % fotos.length;
          }
        });
        return next;
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [orc?.pacotes]);

  useEffect(() => {
    let active = true;

    async function carregarOrcamento() {
      if (!numero) {
        if (active) {
          setOrc(null);
          setErroCarregamento("Número do orçamento não informado.");
          setCarregando(false);
        }
        return;
      }

      setCarregando(true);
      setErroCarregamento(null);

      // Mantém compatibilidade com roteiros abertos antes da adoção do IndexedDB.
      let carregouDoLocal = false;
      const localImediato = localStorage.getItem(`orc_${numero}`);
      if (localImediato) {
        try {
          const parsed = prepararRoteiroSemAnexos(JSON.parse(localImediato));
          localStorage.setItem(`orc_${numero}`, JSON.stringify(parsed));
          await salvarRoteiroNoCache(parsed, false);
          if (active) {
            // @ts-ignore
            setOrc(parsed);
            setCarregando(false);
            carregouDoLocal = true;
          }
          // Continua para tentar atualizar via API em background
        } catch {
          // segue para carregar da API
        }
      }

      const cacheOffline = await obterRoteiroDoCache(numero);
      if (cacheOffline?.value) {
        const cachedRoteiro = prepararRoteiroSemAnexos(cacheOffline.value);
        if (active) {
          setOrc(cachedRoteiro);
          setCarregando(false);
          carregouDoLocal = true;
        }
      }

      try {
        const orcamentoApi = await buscarOrcamentoPublico(numero);
        await salvarRoteiroNoCache(orcamentoApi);
        if (active) {
          // @ts-ignore
          setOrc(orcamentoApi);
          setCarregando(false);
        }
        return;
      } catch (error) {
        if (carregouDoLocal) {
          return;
        }

        // Tenta pelo identificador exato da URL (pode ser publicToken ou numero)
        const stored = localStorage.getItem(`orc_${numero}`);

        if (stored) {
          try {
            const parsed = prepararRoteiroSemAnexos(JSON.parse(stored));
            localStorage.setItem(`orc_${numero}`, JSON.stringify(parsed));
            await salvarRoteiroNoCache(parsed, false);
            if (active) {
              // @ts-ignore
              setOrc(parsed);
              setCarregando(false);
            }
            return;
          } catch {
            // segue para tentativa adicional abaixo
          }
        }

        // Varredura no localStorage: quando a URL usa publicToken, o dado pode ter sido
        // gravado com a chave orc_{numero} pelo gerarRoteiro. Procura a entrada cujo
        // publicToken ou numero coincida com o parâmetro recebido.
        const chaveEncontrada = Object.keys(localStorage).find((chave) => {
          if (!chave.startsWith("orc_")) return false;
          try {
            const candidato = JSON.parse(localStorage.getItem(chave) || "");
            return (
              candidato?.publicToken === numero ||
              String(candidato?.numero) === numero
            );
          } catch {
            return false;
          }
        });

        if (chaveEncontrada) {
          try {
            const parsed = prepararRoteiroSemAnexos(
              JSON.parse(localStorage.getItem(chaveEncontrada) || ""),
            );
            localStorage.setItem(chaveEncontrada, JSON.stringify(parsed));
            await salvarRoteiroNoCache(parsed, false);
            if (active) {
              // @ts-ignore
              setOrc(parsed);
              setCarregando(false);
            }
            return;
          } catch {
            // segue para o estado de erro abaixo
          }
        }

        if (active) {
          setOrc(null);
          setErroCarregamento(error instanceof Error ? error.message : "Roteiro não disponível no momento.");
          setCarregando(false);
        }
      }
    }

    void carregarOrcamento();

    return () => {
      active = false;
    };
  }, [numero]);

  useEffect(() => {
    let mounted = true;

    async function carregarFuncionarios() {
      const funcionariosCache = await obterFuncionariosDoCache();
      if (mounted && funcionariosCache.length > 0) {
        setFuncionarios(funcionariosCache);
      }

      if (!navigator.onLine) {
        return;
      }

      try {
        const lista = await listarFuncionarios();
        await salvarFuncionariosNoCache(lista);
        if (mounted) {
          setFuncionarios(lista);
        }
      } catch {
        if (mounted && funcionariosCache.length === 0) {
          setFuncionarios([]);
        }
      }
    }

    void carregarFuncionarios();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (itemAtivo !== "dia-a-dia") {
      return;
    }

    const dias = montarDiasRoteiroExibicao(orc?.dayByDay, orc?.roteiro || "");

    if (dias.length === 0) {
      setDiaAtivoId(null);
      return;
    }

    setDiaAtivoId((current) => (current && dias.some((dia: DiaRoteiroExibicao) => dia.id === current) ? current : dias[0].id));
  }, [itemAtivo, orc?.dayByDay, orc?.roteiro]);

  if (carregando) {
    return (
      <div className="px-4 py-8 max-w-lg mx-auto">
        <Card className="p-4 text-center">
          <p className="text-sm text-gray-600">Carregando roteiro...</p>
        </Card>
      </div>
    );
  }

  if (!orc) {
    return (
      <div className="px-4 py-8 max-w-lg mx-auto">
        <Card className="p-4 text-center">
          <p className="text-sm text-gray-600">
            {sanitizarTextoPublico(erroCarregamento) || "Roteiro não disponível."}
          </p>
        </Card>
      </div>
    );
  }

  const handleShareWhatsApp = () => {
    const identificadorRoteiro = orc.publicToken || orc.numero;
    const urlRoteiro = `${window.location.origin}/roteiro/${identificadorRoteiro}`;
    const destinoTexto = obterDestinoPrincipal(orc);
    const message = `Olá! *${orc.cliente}*\nAqui está o *Roteiro* da sua viagem para *${destinoTexto}*.\n\n${urlRoteiro}\n\nDesejamos uma Ótima Viagem!`;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/?text=${encodedMessage}`, "_blank");
  };

  const destinoPrincipal = obterDestinoPrincipal(orc);

  // Also check pacotes for flight/city info
  const pacotesComVoo = (orc.pacotes || []).filter(pacotePossuiDadosVoo);
  const pacoteComVoo = pacotesComVoo[0];
  const pacoteComHospedagem = (orc.pacotes || []).find(
    (p: any) => p?.hospedagemNome?.trim() || p?.hospedagemCheckin?.trim() || p?.hospedagemCheckout?.trim()
  );

  const possuiVoo = Boolean(pacoteComVoo);
  const possuiHospedagem = Boolean(orc.hospedagem?.length) || Boolean(pacoteComHospedagem);
  const possuiPlanejamentoBase = possuiVoo || possuiHospedagem;

  const fotoPacoteDestaque = (orc.pacotes || [])
    .map((item) => obterImagemPublicaSegura(item?.foto))
    .find(Boolean) || "";

  // Usa as datas dos trechos de voo nos campos principais e mantém hospedagem como fallback.
  const dataCheckinHospedagem = orc.hospedagem && orc.hospedagem.length > 0 ? orc.hospedagem[0].checkin : null;
  const dataCheckoutHospedagem = orc.hospedagem && orc.hospedagem.length > 0 ? orc.hospedagem[0].checkout : null;
  const dataCheckinPacote = pacoteComHospedagem?.hospedagemCheckin || null;
  const dataCheckoutPacote = pacoteComHospedagem?.hospedagemCheckout || null;
  const dataTrechoIdaPacote = (orc.pacotes || []).find((p) => p.dataIda?.trim())?.dataIda || null;
  const dataTrechoVoltaPacote = (orc.pacotes || []).find((p) => p.dataVolta?.trim())?.dataVolta || null;
  const vooIda = orc.voos?.find((voo) => voo.tipoTrecho === "IDA") || orc.voos?.[0];
  const vooVolta = orc.voos?.find((voo) => voo.tipoTrecho === "VOLTA") ||
    (orc.voos && orc.voos.length > 1 ? orc.voos[orc.voos.length - 1] : undefined);
  const dataCheckinPrincipal = dataTrechoIdaPacote || vooIda?.data || dataCheckinHospedagem || dataCheckinPacote || null;
  const dataCheckoutPrincipal = dataTrechoVoltaPacote || vooVolta?.data || dataCheckoutHospedagem || dataCheckoutPacote || null;
  console.log('[RoteiroOrcamento] hospedagem raw:', JSON.stringify(orc.hospedagem?.[0] || null));
  console.log('[RoteiroOrcamento] checkin/checkout:', { dataCheckinHospedagem, dataCheckoutHospedagem, dataCheckinPacote, dataCheckoutPacote, dataCheckinPrincipal, dataCheckoutPrincipal });
  // Fallback: busca data em qualquer pacote (dataIda, dataVolta, hospedagemCheckin)
  const pacoteComData = (orc.pacotes || []).find((p: any) => p?.dataIda?.trim() || p?.dataVolta?.trim() || p?.hospedagemCheckin?.trim());
  const dataPacoteFallback = pacoteComData?.dataIda || pacoteComData?.hospedagemCheckin || pacoteComData?.dataVolta || null;
  // Último fallback: tenta extrair uma data do texto da descrição do pacote
  const dataDescricaoFallback = (() => {
    for (const _p of (orc.pacotes || [])) {
      const texto = _p.descricao || gerarResumoPacote(_p as any) || '';
      // Procura por data no formato brasileiro "23/01/2024"
      const matchBr = texto.match(/(\d{2})\/(\d{2})\/(\d{4})/);
      if (matchBr) {
        const [, dia, mes, ano] = matchBr;
        return `${ano}-${mes}-${dia}`;
      }
      // Procura por data no formato ISO "2024-01-23"
      const matchIso = texto.match(/(\d{4})-(\d{2})-(\d{2})/);
      if (matchIso) {
        return matchIso[0];
      }
    }
    return null;
  })();
  // Debug: log para verificar qual data está sendo usada
  console.log('[RoteiroOrcamento] debug datas:', {
    dataCheckinPrincipal,
    vooData: orc.voos?.[0]?.data,
    pacoteComVooDataIda: pacoteComVoo?.dataIda,
    dataPacoteFallback,
    dataDescricaoFallback,
    pacotesLength: orc.pacotes?.length,
    primeiroPacote: orc.pacotes?.[0] ? {
      dataIda: orc.pacotes[0].dataIda,
      dataVolta: orc.pacotes[0].dataVolta,
      hospedagemCheckin: orc.pacotes[0].hospedagemCheckin,
      descricao: (orc.pacotes[0].descricao || '').substring(0, 200),
    } : null
  });
  const dataViagemPrincipal = dataCheckinPrincipal || dataCheckoutPrincipal || orc.voos?.[0]?.data || pacoteComVoo?.dataIda || dataPacoteFallback || dataDescricaoFallback || null;
  console.log('[RoteiroOrcamento] dataViagemPrincipal final:', dataViagemPrincipal);
  const statusViagemNormalizado = String((orc as any)?.statusViagem || (orc as any)?.voucherStatus || orc.status || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  const viagemFinalizada = /^finalizad[oa]$/.test(statusViagemNormalizado);
  const exibirConteudoRoteiro = !viagemFinalizada;
  const listaPassageiros = Array.isArray(orc.passageiros)
    ? orc.passageiros.map((nome) => String(nome || "").trim()).filter(Boolean)
    : [];
  
  console.log('[RoteiroOrcamento] orc.seguro:', orc.seguro);
  console.log('[RoteiroOrcamento] orc.pacotes:', orc.pacotes);
  
  const segurosPacotes = (orc.pacotes || []).filter((pacote) => {
    // Simplificação temporária: mostra qualquer pacote que tenha algum campo de seguro
    const temSeguro = Boolean(
      pacote.seguroAssistencia?.trim() ||
      pacote.seguroSeguradora?.trim() ||
      pacote.seguroPlano?.trim() ||
      pacote.seguroNumeroReserva?.trim() ||
      pacote.seguroNumeroConfirmacao?.trim() ||
      pacote.seguroApoliceCertificado?.trim() ||
      pacote.seguroSegurados?.trim() ||
      pacote.seguroDestino?.trim() ||
      pacote.seguroAmbitoCobertura?.trim() ||
      pacote.seguroVigenciaInicio?.trim() ||
      pacote.seguroVigenciaFim?.trim() ||
      pacote.seguroCoberturas?.trim() ||
      Number(pacote.seguroValor) > 0 ||
      pacote.seguroObservacoes?.trim()
    );
    
    // Filtra seguros que contenham 'teste' em campos relevantes
    const ehTeste = (
      pacote.seguroAssistencia?.toLowerCase().includes('teste') ||
      pacote.seguroSeguradora?.toLowerCase().includes('teste') ||
      pacote.seguroPlano?.toLowerCase().includes('teste') ||
      pacote.seguroNumeroReserva?.toLowerCase().includes('teste') ||
      pacote.seguroNumeroConfirmacao?.toLowerCase().includes('teste') ||
      pacote.seguroApoliceCertificado?.toLowerCase().includes('teste') ||
      pacote.seguroSegurados?.toLowerCase().includes('teste') ||
      pacote.seguroDestino?.toLowerCase().includes('teste') ||
      pacote.seguroAmbitoCobertura?.toLowerCase().includes('teste') ||
      pacote.seguroCoberturas?.toLowerCase().includes('teste') ||
      pacote.seguroObservacoes?.toLowerCase().includes('teste')
    );
    
    if (temSeguro && !ehTeste) {
      console.log('[RoteiroOrcamento] Pacote com seguro encontrado:', pacote.id, pacote.operador);
    }
    
    if (ehTeste) {
      console.log('[RoteiroOrcamento] Seguro "teste" filtrado:', pacote.id, pacote.operador);
    }
    
    return temSeguro && !ehTeste;
  });
  
  console.log('[RoteiroOrcamento] segurosPacotes filtrados:', segurosPacotes);
  
  // Filtra seguros adicionais que contenham 'teste'
  const segurosAdicionais = (orc.seguro || []).filter((s: any) => {
    const ehTeste = (
      s.tipo?.toLowerCase().includes('teste') ||
      s.seguradora?.toLowerCase().includes('teste') ||
      s.nome?.toLowerCase().includes('teste') ||
      s.descricao?.toLowerCase().includes('teste') ||
      s.cobertura?.toLowerCase().includes('teste') ||
      s.observacoes?.toLowerCase().includes('teste')
    );
    
    if (ehTeste) {
      console.log('[RoteiroOrcamento] Seguro adicional "teste" filtrado:', s);
    }
    
    return !ehTeste;
  });
  
  console.log('[RoteiroOrcamento] segurosAdicionais filtrados:', segurosAdicionais);
  const possuiSeguro = segurosPacotes.length > 0 || segurosAdicionais.length > 0;

  console.log('[RoteiroOrcamento] possuiSeguro:', possuiSeguro);
  const agente = (
    orc.agenteViagem
      ? funcionarios.find((funcionario) => funcionario.name === orc.agenteViagem) ?? null
      : null
  ) || (
    usuarioLogado
      ? funcionarios.find((funcionario) => funcionario.name === usuarioLogado.name) ?? usuarioLogado
      : null
  );
  const nomeAgente = agente?.name || orc.agenteViagem || usuarioLogado?.name || "Agente";
  const saudacaoAgente = String(agente?.saudacoes || usuarioLogado?.saudacoes || "").trim();
  const iniciaisAgente = nomeAgente
    ?.split(" ")
    .map((nome) => nome[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const diasRoteiroExibicao = montarDiasRoteiroExibicao(orc.dayByDay, orc.roteiro || "");
  const diaSelecionado = diasRoteiroExibicao.find((dia) => dia.id === diaAtivoId) || diasRoteiroExibicao[0] || null;
  const itensRoteiro = [
    { id: "pacotes", titulo: "Pacotes", icone: OrcamentoReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(orc.pacotes?.length) },
    { id: "voos", titulo: "Voos", icone: VooReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(pacoteComVoo) },
    { id: "hospedagem", titulo: "Hospedagens", icone: HospedagemReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: possuiHospedagem },
    { id: "roteiro", titulo: "Roteiro", icone: RoteiroReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(orc.roteiro) },
    { id: "dia-a-dia", titulo: "Day by Day", icone: DayByDayReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: true },
    { id: "seguro", titulo: "Seguro", icone: SeguroReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: possuiSeguro },
    { id: "transporte", titulo: "Transportes", icone: TransportesReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(orc.transporte?.length) },
    { id: "restaurantes", titulo: "Restaurantes", icone: RestaurantesReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(orc.restaurante?.length) },
    { id: "experiencias", titulo: "Experiências", icone: ExperienciasReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(orc.experiencias?.length) },
    { id: "passageiros", titulo: "Passageiros", icone: RoteiroReferenceIcon, classe: "bg-[#0a0534] text-white hover:bg-[#140a4d]", disponivel: Boolean(listaPassageiros.length) },
  ].filter((item) => item.disponivel);

  const navegarParaItem = (id: string) => {
    setItemAtivo(id);
    
    // Ao clicar em Seguro, maximiza Seguro e minimiza Pacotes
    if (id === "seguro") {
      setSeguroMinimizado(false);
      setPacotesMinimizado(true);
    }
    
    // Ao clicar em Pacotes, maximiza Pacotes e minimiza Seguro
    if (id === "pacotes") {
      setPacotesMinimizado(false);
      setSeguroMinimizado(true);
    }
    
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const abrirVoucherPdf = async (documento: string) => {
    try {
      const documentoNormalizado = documento.startsWith("data:")
        ? documento
        : `data:application/pdf;base64,${documento}`;

      const response = await fetch(documentoNormalizado);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, "_blank", "noopener,noreferrer");

      // Revoga a URL depois de um tempo para evitar vazamento de memória.
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch {
      window.open(documento, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-[1280px] overflow-x-hidden bg-[#f0f0f0] px-2 py-4 sm:px-4 sm:py-8" style={{ fontFamily: "Montserrat, sans-serif" }}>
      <div className="mb-6 flex items-start justify-between sm:mb-8">
        <div className="text-center flex-1 group">
          <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 sm:h-14 sm:w-14 items-center justify-center rounded-full" style={{ backgroundColor: COR_PRINCIPAL, boxShadow: "0 4px 16px rgba(10,5,52,.25)" }}>
              <RoteiroReferenceIcon className="h-5 w-5 sm:h-7 sm:w-7 text-white" />
            </div>
            <h1
              className="text-xl sm:text-4xl font-semibold tracking-tight leading-tight"
              style={{ color: COR_PRINCIPAL }}
            >
              Roteiro da Sua Viagem
            </h1>
          </div>
          <p
            className="text-base sm:text-xl mt-2 font-medium [overflow-wrap:anywhere]"
            style={{ color: COR_DESTAQUE }}
          >
            {possuiPlanejamentoBase ? `Para ${destinoPrincipal}` : "Ainda não tem voo definido."}
          </p>
          <p className="mt-1 text-xs sm:text-base text-gray-500 [overflow-wrap:anywhere]">
            Check-in: {formatarDataCurta(dataCheckinPrincipal)} | Check-out: {formatarDataCurta(dataCheckoutPrincipal)}
          </p>
        </div>
      </div>

      {destinoPrincipal !== "Destino da viagem" && (
        <div className="mx-auto max-w-[1280px]">
          <DestinationPhoto
            destination={destinoPrincipal}
            selectedPhoto={orc.fotoRoteiro}
            onPhotoChange={async (fotoRoteiro) => {
              const atualizado = await atualizarOrcamento(orc.id, { fotoRoteiro });
              setOrc(atualizado);
              await salvarRoteiroNoCache(atualizado);
            }}
          />
        </div>
      )}

      {fotoPacoteDestaque && (
        <div className="mb-6 overflow-hidden rounded-xl border border-cyan-100 bg-white shadow-sm">
          <img src={fotoPacoteDestaque} alt="Foto do pacote" className="h-64 w-full object-cover sm:h-80" />
        </div>
      )}

      <Card className="p-4 mb-6 text-center" style={{ backgroundColor: COR_PRINCIPAL, color: "white" }}>
        <h2 className="font-bold mb-3" style={{ color: COR_DESTAQUE }}>Sr(a) {orc.cliente || "Cliente"}</h2>
        {dataViagemPrincipal ? (
          <Countdown targetDate={dataViagemPrincipal} checkoutDate={dataCheckoutPrincipal} />
        ) : (
          <p className="text-sm text-white/70">Data da viagem ainda não definida.</p>
        )}
        {viagemFinalizada && (
          <p className="mt-3 text-sm text-white/90">Agradecemos a preferencia e estamos a disposicao para a proxima viagem.</p>
        )}
      </Card>

      {exibirConteudoRoteiro ? (
        <>
      {itensRoteiro.length > 0 && (
        <nav aria-label="Itens do roteiro" className="mb-6 print:hidden">
          <div className="-mx-3 flex items-start gap-2 overflow-x-auto px-3 pt-2 pb-3 sm:mx-0 sm:flex-wrap sm:justify-center sm:gap-4 sm:px-1" style={{ scrollbarWidth: "thin" }}>
            {itensRoteiro.map(({ id, titulo, icone: Icone, classe }) => (
              <Button
                key={id}
                type="button"
                onClick={() => navegarParaItem(id)}
                title={titulo}
                aria-label={`Ir para ${titulo}`}
                className={`group relative h-auto w-16 shrink-0 border-0 bg-transparent p-0 shadow-none transition-all hover:-translate-y-0.5 sm:w-20 ${itemAtivo === id ? "ring-0" : ""}`}
              >
                <span className="mx-auto flex w-full flex-col items-center gap-2">
                  <span className={`flex h-[58px] w-[58px] items-center justify-center rounded-full shadow-sm transition-all sm:h-[66px] sm:w-[66px] ${classe} ${itemAtivo === id ? "ring-2 ring-offset-2 ring-[#e07b20]" : ""}`}>
                    <Icone className="h-7 w-7 sm:h-9 sm:w-9" />
                  </span>
                  <span className="block min-h-8 text-center text-[11px] leading-4 font-semibold text-[#0a0534] sm:text-xs">{titulo}</span>
                </span>
              </Button>
            ))}
          </div>
        </nav>
      )}

      {/* PACOTES */}
      {orc.pacotes && orc.pacotes.length > 0 && itemAtivo === "pacotes" && (
        <Card id="pacotes" className="overflow-hidden mb-6 scroll-mt-4" style={{ fontFamily: "Montserrat, sans-serif" }}>
          <div 
            className="p-3 cursor-pointer flex items-center justify-between" 
            style={{ backgroundColor: COR_PRINCIPAL }}
            onClick={() => setPacotesMinimizado(!pacotesMinimizado)}
          >
            <TituloSecao titulo="Pacotes" Icone={OrcamentoReferenceIcon} />
            {pacotesMinimizado ? (
              <ChevronDown className="h-5 w-5 text-white" />
            ) : (
              <ChevronUp className="h-5 w-5 text-white" />
            )}
          </div>
          {!pacotesMinimizado && (
            <div className="bg-[#0b0635] p-4 sm:p-5 space-y-4">
            {orc.pacotes.map((pacote: any, idx: number) => {
              const pacoteId = Number(pacote.id ?? idx);
              const politicaCancelamentoMinimizadaParaPacote = politicaCancelamentoMinimizada[pacoteId] ?? true;
              const documentosVisiveis = (pacote.documentos || []).filter(
                (doc: DocumentoPacote) => doc.exibirNoRoteiro !== false,
              );
              const dadosClientePublicos = sanitizarTextoPublico(pacote.dadosCliente);
              const informacoesAdicionaisPublicas = sanitizarTextoPublico(pacote.informacoesAdicionais);
              const politicaCancelamentoPublica = sanitizarTextoPublico(pacote.politicaAlteracoesCancelamentos);
              const urlsOperadorSeguras = (pacote.urlOperador || [])
                .map((url: string) => obterLinkExternoSeguro(url))
                .filter(Boolean);
              const textoPublico = (valor?: string | number | null) =>
                sanitizarTextoPublico(valor == null ? "" : String(valor));
              const chavesAnexoPorItem: Record<string, string[]> = {
                voo: ["ciaAerea", "ciaAereaVolta", "numeroVooIda", "numeroVooVolta", "origemIda", "destinoIda", "dataIda", "reserva"],
                hospedagem: ["nomeHotel", "enderecoHotel", "checkinHotel", "checkoutHotel", "quarto"],
                traslado: ["trasladoTipo", "trasladoData", "trasladoLocalPartida", "trasladoLocalChegada", "trasladoVeiculoEmpresa"],
                seguro: ["seguroAssistencia", "seguroSeguradora", "seguroPlano", "seguroNumeroReserva", "seguroApoliceCertificado"],
                ingresso: ["ingressoNomeAtracao", "ingressos"],
              };
              const categoriaInferida = (doc: DocumentoPacote): string => {
                const nome = doc.nome?.toLowerCase() || "";
                const categoriasPorNome: Record<string, string[]> = {
                  voo: ["voo", "flight", "passagem", "bilhete", "airline", "aereo"],
                  hospedagem: ["hotel", "hospedagem", "resort", "pousada"],
                  traslado: ["traslado", "transfer", "transporte"],
                  ingresso: ["ingresso", "ticket", "atracao", "atração"],
                  seguro: ["seguro", "assistencia", "assistência", "apolice", "apólice"],
                };
                for (const [categoria, termos] of Object.entries(categoriasPorNome)) {
                  if (termos.some((termo) => nome.includes(termo))) return categoria;
                }

                const pontuacoes = Object.entries(chavesAnexoPorItem).map(([categoria, chaves]) => ({
                  categoria,
                  pontos: chaves.filter((chave) => {
                    const valor = doc.dadosIA?.[chave];
                    if (Array.isArray(valor)) return valor.length > 0;
                    return valor != null && String(valor).trim().length > 0;
                  }).length,
                }));
                pontuacoes.sort((a, b) => b.pontos - a.pontos);
                if (pontuacoes[0].pontos === 0 || pontuacoes[0].pontos === pontuacoes[1].pontos) return "outros";
                return pontuacoes[0].categoria;
              };
              const documentosPorItem = (item: string) => documentosVisiveis.filter((doc: DocumentoPacote) =>
                (doc.categoriaAnexo || categoriaInferida(doc)) === item
              );
              const documentosAssociados = new Set<number>();
              const detalhesPacote = [
                { titulo: "Hospedagem", valor: "", anexos: documentosPorItem("hospedagem") },
                { titulo: "Traslado", valor: "", anexos: documentosPorItem("traslado") },
                {
                  titulo: "Voo",
                  valor: "",
                  anexos: documentosPorItem("voo"),
                },
                { titulo: "Ingresso", valor: "", anexos: documentosPorItem("ingresso") },
                { titulo: "Seguro", valor: "", anexos: documentosPorItem("seguro") },
              ].filter((detalhe) => detalhe.anexos.length);
              const detalheHospedagem = detalhesPacote.find((item) => item.titulo === "Hospedagem");
              const detalheTraslado = detalhesPacote.find((item) => item.titulo === "Traslado");
              const detalheVoo = detalhesPacote.find((item) => item.titulo === "Voo");
              const detalheIngresso = detalhesPacote.find((item) => item.titulo === "Ingresso");
              const linksHospedagem = Array.from(new Set([
                ...(Array.isArray(pacote.hospedagemLinks) ? pacote.hospedagemLinks : []),
                ...(pacote.hospedagemLink ? [pacote.hospedagemLink] : []),
              ].map((url) => obterLinkExternoSeguro(url)).filter((url): url is string => Boolean(url))));
              const linksVoo = [pacote.link, pacote.linkVolta]
                .map((url) => obterLinkExternoSeguro(url))
                .filter((url): url is string => Boolean(url));
              const itemHospedagem = (detalheHospedagem || linksHospedagem.length > 0)
                ? {
                    titulo: "Hospedagem",
                    valor: "",
                    anexos: detalheHospedagem?.anexos || [],
                    links: linksHospedagem,
                  }
                : undefined;
              const itemVoo = (detalheVoo || linksVoo.length > 0)
                ? {
                    titulo: "Voo",
                    valor: "",
                    anexos: detalheVoo?.anexos || [],
                    links: linksVoo,
                  }
                : undefined;
              const itensExibicaoPacote = [
                {
                  titulo: pacote.origemIda || pacote.origem ? "Origem" : "Destino",
                  valor: textoPublico(pacote.origemIda || pacote.origem || pacote.destinoIda || pacote.destino),
                  anexos: [],
                  links: [],
                },
                itemVoo,
                itemHospedagem,
                detalheIngresso,
                detalheTraslado,
              ].filter((item) => item && (item.valor || item.anexos.length || item.links?.length));
              const colunasItensPacote = [
                ["Origem", "Destino", "Voo", "Hospedagem", "Ingresso", "Traslado"],
              ].map((titulos) =>
                titulos
                  .map((titulo) => itensExibicaoPacote.find((item) => item.titulo === titulo))
                  .filter((item) => item != null),
              );
              detalhesPacote.forEach((detalhe) => detalhe.anexos.forEach((doc) => documentosAssociados.add(doc.id)));
              const outrosDocumentos = documentosVisiveis.filter((doc: DocumentoPacote) => !documentosAssociados.has(doc.id));

              // Verifica se há campos estruturados preenchidos
              const temEstrutura = pacote.operador || pacote.destino || pacote.origem ||
                pacote.reserva || informacoesAdicionaisPublicas ||
                politicaCancelamentoPublica || dadosClientePublicos ||
                pacote.seguroAssistencia || pacote.seguroSeguradora || pacote.seguroPlano ||
                detalhesPacote.length > 0 || urlsOperadorSeguras.length > 0 || documentosVisiveis.length > 0;

              // Descrição livre usada apenas quando não há campos estruturados
              // OU quando contém texto além do gerado automaticamente pelo gerarResumoPacote
              const descricaoOriginal = sanitizarTextoPublico(pacote.descricao).replace(/AgaxTur\s*/gi, "").trim();
              const resumoGerado = sanitizarTextoPublico(gerarResumoPacote(pacote as any)).replace(/AgaxTur\s*/gi, "").trim();
              const descricaoExtra = descricaoOriginal !== resumoGerado ? descricaoOriginal : "";

              return (
                <div key={pacote.id || idx} className="rounded-[22px] bg-[#1c1848] px-4 py-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-5 sm:py-5 space-y-3">

                  {itensExibicaoPacote.length > 0 && (
                    <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-3 text-left">
                      {colunasItensPacote.map((coluna, colunaIndex) => (
                        <div key={colunaIndex} className="flex min-w-0 flex-col gap-4">
                          {coluna.map(({ titulo, valor, anexos, links = [] }) => (
                            <div key={titulo} className="min-w-0">
                              <div className="flex min-w-0 flex-wrap items-start gap-x-2 gap-y-1 text-sm leading-5 [overflow-wrap:anywhere]">
                                <span className="shrink-0 font-semibold text-[#ff8b1f]">{titulo}:</span>
                                {valor && (
                                  <span className="min-w-0 whitespace-pre-wrap break-words text-white/85">{valor}</span>
                                )}
                                {titulo === "Origem" && textoPublico(pacote.destinoIda || pacote.destino) && (
                                  <>
                                    <span className="shrink-0 text-base font-extrabold leading-4 text-amber-300" aria-label="para">→</span>
                                    <span className="shrink-0 font-semibold text-[#ff8b1f]">Destino:</span>
                                    <span className="min-w-0 whitespace-pre-wrap break-words text-white/85">
                                      {textoPublico(pacote.destinoIda || pacote.destino)}
                                    </span>
                                    {textoPublico(pacote.reserva) && (
                                      <>
                                        <span className="shrink-0 font-extrabold text-amber-300">:</span>
                                        <span className="shrink-0 font-semibold text-[#ff8b1f]">Reserva:</span>
                                        <span className="min-w-0 whitespace-pre-wrap break-words text-white/85">
                                          {textoPublico(pacote.reserva)}
                                        </span>
                                      </>
                                    )}
                                  </>
                                )}
                                {links.map((url: string, linkIndex: number) => (
                                  <a
                                    key={`${titulo}-${linkIndex}`}
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-w-0 truncate text-indigo-300 underline hover:text-indigo-100"
                                  >
                                    🔗 Abrir {titulo === "Hospedagem" ? "Hospedagem" : titulo === "Voo" ? `Voo${links.length > 1 ? ` ${linkIndex + 1}` : ""}` : "link"}
                                  </a>
                                ))}
                                {anexos.map((doc) => (
                                  <button
                                    key={doc.id}
                                    type="button"
                                    onClick={() => abrirVoucherPdf(doc.arquivo)}
                                    className="min-w-0 truncate text-indigo-300 underline hover:text-indigo-100"
                                  >
                                    📎 {doc.nome || "Abrir arquivo"}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Dados do cliente */}
                  {dadosClientePublicos && (
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/40 mb-1">Dados do Cliente</p>
                      <p className="text-xs text-white/75 leading-5 whitespace-pre-wrap">{dadosClientePublicos}</p>
                    </div>
                  )}

                  {/* Informações adicionais */}
                  {informacoesAdicionaisPublicas && (
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/40 mb-1">Informações Adicionais</p>
                      <p className="text-xs text-white/75 leading-5 whitespace-pre-wrap">{informacoesAdicionaisPublicas}</p>
                    </div>
                  )}

                  {/* Descrição livre (somente quando diferente do resumo gerado automaticamente) */}
                  {!temEstrutura && descricaoOriginal && (
                    <div className="space-y-1.5">
                      {descricaoOriginal
                        .split('\n')
                        .flatMap((linha: string) => linha.split(/(?<=\.)\s+/))
                        .map((p: string) => p.trim())
                        .filter((p: string) => p.length > 0)
                        .map((paragrafo: string, pIdx: number) => (
                          <div key={pIdx} className="flex items-start gap-2">
                            <span className="mt-2 inline-flex h-2 w-2 shrink-0 rounded-full bg-[#ff8b1f]" aria-hidden="true" />
                            <span className="text-[14px] leading-7 text-white/82">{paragrafo}</span>
                          </div>
                        ))}
                    </div>
                  )}
                  {temEstrutura && descricaoExtra && (
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/40 mb-1">Observações</p>
                      <p className="text-xs text-white/75 leading-5 whitespace-pre-wrap">{descricaoExtra}</p>
                    </div>
                  )}

                  {/* Links e documentos */}
                  {(urlsOperadorSeguras.length > 0 || outrosDocumentos.length > 0) && (
                    <div className="pt-2 border-t border-white/10 flex flex-col gap-1">
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/40 mb-1">
                        {outrosDocumentos.length > 0 ? "Outros anexos" : "Links"}
                      </p>
                      {urlsOperadorSeguras.map((url: string, uIdx: number) => (
                        <a key={uIdx} href={url} target="_blank" rel="noopener noreferrer"
                          className="text-xs text-indigo-300 hover:text-indigo-100 underline break-all">
                          🔗 Abrir link da operadora
                        </a>
                      ))}
                      {outrosDocumentos.map((doc: DocumentoPacote, dIdx: number) => (
                        <button key={dIdx} onClick={() => abrirVoucherPdf(doc.arquivo)}
                          className="text-xs text-indigo-300 hover:text-indigo-100 underline text-left">
                          📎 {doc.nome || `Documento ${dIdx + 1}`}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Política de cancelamento */}
                  {politicaCancelamentoPublica && (
                    <div className="pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => setPoliticaCancelamentoMinimizada((prev) => ({
                          ...prev,
                          [pacoteId]: !(prev[pacoteId] ?? true),
                        }))}
                        className="flex w-full items-center justify-between gap-2 rounded-md border border-white/10 bg-white/[0.02] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]"
                        aria-expanded={!politicaCancelamentoMinimizadaParaPacote}
                      >
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/75">Política de Cancelamento</p>
                        {politicaCancelamentoMinimizadaParaPacote ? (
                          <ChevronDown className="h-4 w-4 text-white/70" />
                        ) : (
                          <ChevronUp className="h-4 w-4 text-white/70" />
                        )}
                      </button>
                      {!politicaCancelamentoMinimizadaParaPacote && (
                        <div className="mt-2 rounded-md border border-white/10 bg-white/[0.02] p-2.5">
                          {politicaCancelamentoPublica
                            .split(/\n\s*\n|\n/)
                            .map((paragrafo: string, index: number) => {
                              const texto = paragrafo.trim();
                              if (!texto) return null;
                              return (
                                <p key={`${pacoteId}-${index}`} className="text-xs text-white/80 leading-6 whitespace-pre-wrap mb-2 last:mb-0">
                                  {texto}
                                </p>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}

                </div>
              );
            })}
          </div>
          )}
        </Card>
      )}

      {/* VOOS */}
      {possuiVoo && itemAtivo === "voos" && (
        <Card id="voos" className="mb-6 max-w-full overflow-hidden scroll-mt-4">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Voos" Icone={VooReferenceIcon} />
          </div>
          <div className="min-w-0 space-y-4 p-4 sm:p-5">
            {pacotesComVoo.map((pacote, idx) => {
                const possuiVolta = pacotePossuiTrechoVolta(pacote);
                const trechoIda: DadosTrechoVoo = {
                  data: pacote.dataIda,
                  ciaAerea: pacote.ciaAerea,
                  numeroVoo: pacote.numeroVooIda,
                  bagagem: pacote.bagagemIda,
                  reserva: pacote.reserva,
                  link: pacote.link,
                  origem: pacote.origemIda || pacote.origem,
                  destino: pacote.destinoIda || pacote.destino,
                  duracao: pacote.duracaoIda,
                  horaSaida: pacote.horaSaidaIda,
                  horaChegada: pacote.horaChegadaIda,
                };
                const trechoVolta: DadosTrechoVoo = {
                  data: pacote.dataVolta,
                  ciaAerea: pacote.ciaAereaVolta || (possuiVolta ? pacote.ciaAerea : ""),
                  numeroVoo: pacote.numeroVooVolta,
                  bagagem: pacote.bagagemVolta,
                  reserva: pacote.reservaVolta || (possuiVolta ? pacote.reserva : ""),
                  link: pacote.linkVolta || (possuiVolta ? pacote.link : ""),
                  origem: pacote.origemVolta,
                  destino: pacote.destinoVolta,
                  duracao: pacote.duracaoVolta,
                  horaSaida: pacote.horaSaidaVolta,
                  horaChegada: pacote.horaChegadaVolta,
                };

                return (
                  <article key={pacote.id || idx} className="min-w-0 max-w-full space-y-3 rounded-[22px] border border-slate-200 bg-white p-3 shadow-[0_10px_30px_rgba(10,5,52,0.10)] sm:p-4">
                    {pacotesComVoo.length > 1 && (
                      <p className="px-1 text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">
                        Pacote {idx + 1}
                      </p>
                    )}
                    <BlocoTrechoVoo tipo="ida" dados={trechoIda} />
                    {possuiVolta && <BlocoTrechoVoo tipo="volta" dados={trechoVolta} />}
                  </article>
                );
              })}
          </div>
        </Card>
      )}

      {/* HOSPEDAGEM */}
      {possuiHospedagem && itemAtivo === "hospedagem" && (
        <Card id="hospedagem" className="overflow-hidden mb-6 scroll-mt-4" style={{ fontFamily: "Montserrat, sans-serif" }}>
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Hospedagens" Icone={HospedagemReferenceIcon} />
          </div>
          <div className="bg-[#0b0635] p-4 space-y-6">
            {/* ── Hospedagens da HospedagemForm ── */}
            {(orc.hospedagem || []).map((h: any, idx: number) => {
              const nome        = h.nome || "";
              const local       = h.local || "";
              const endereco    = h.endereco || "";
              const telefone    = h.telefone || "";
              const email       = h.email || "";
              const checkin     = h.checkin || "";
              const checkout    = h.checkout || "";
              const tipoQuarto  = h.tipoQuarto || "";
              const regime      = h.regime || "";
              const comodidades = h.comodidades || (Array.isArray(h.amenidades) ? h.amenidades.join(", ") : "") || "";
              const noites      = h.noites || "";
              const linkHotel   = obterLinkHospedagem(h.linkOperadora, h.linkHotel, h.hospedagemLink, h.link);
              const classificacao = Number(h.classificacao) || 0;
              const fotos = normalizarFotosHospedagem(h);
              const indiceAtual = carrosselHospedagemAtivo[idx] ?? 0;
              const fotoAtual = fotos[indiceAtual] || fotos[0];
              return (
                <div key={`hf-${idx}`} className="overflow-hidden rounded-[22px] bg-[#1c1848] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  {fotos.length > 0 && (
                    <div className="relative">
                      {/* Controlled carousel: show one image at a time with overlay arrows for mobile/desktop */}
                      <div className="relative h-56 sm:h-72 overflow-hidden bg-[#0b0635]">
                        <a href={fotoAtual} target="_blank" rel="noreferrer" className="block w-full h-full">
                          <img src={fotoAtual} alt={`Foto da hospedagem ${nome}`.trim() || "Foto da hospedagem"}
                            className="w-full h-full object-cover transition-transform duration-300" loading="lazy" />
                        </a>
                      </div>

                      {fotos.length > 1 && (
                        <>
                          <button type="button" onClick={() => {
                            const atual = carrosselHospedagemAtivo[idx] ?? 0;
                            const proximo = (atual - 1 + fotos.length) % fotos.length;
                            setCarrosselHospedagemAtivo((current) => ({ ...current, [idx]: proximo }));
                          }}
                            aria-label="Foto anterior"
                            className="absolute left-3 top-1/2 z-50 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg hover:opacity-90 disabled:opacity-30 transition"
                            style={{ backgroundColor: COR_PRINCIPAL }}>
                            <ChevronLeft className="h-5 w-5" />
                          </button>

                          <button type="button" onClick={() => {
                            const atual = carrosselHospedagemAtivo[idx] ?? 0;
                            const proximo = (atual + 1) % fotos.length;
                            setCarrosselHospedagemAtivo((current) => ({ ...current, [idx]: proximo }));
                          }}
                            aria-label="Próxima foto"
                            className="absolute right-3 top-1/2 z-50 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg hover:opacity-90 disabled:opacity-30 transition"
                            style={{ backgroundColor: COR_PRINCIPAL }}>
                            <ChevronRight className="h-5 w-5" />
                          </button>

                          <div className="absolute bottom-2 right-2 z-20 rounded-full bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                            {indiceAtual + 1} / {fotos.length}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  <div className="px-5 py-5 space-y-4">
                    <div>
                      <p className="text-[17px] font-bold leading-snug text-white">{nome}</p>
                      {linkHotel && (
                        <a href={linkHotel} target="_blank" rel="noreferrer"
                          className="mt-1 block break-all text-[13px] text-[#e07b20] hover:underline">
                          {linkHotel}
                        </a>
                      )}
                      {classificacao > 0 && (
                        <div className="flex items-center gap-0.5 mt-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={`h-4 w-4 ${i < classificacao ? "fill-[#e07b20] text-[#e07b20]" : "text-white/20"}`} />
                          ))}
                        </div>
                      )}
                    </div>
                    {(checkin || checkout) && (
                      <p className="text-[14px] font-semibold leading-6" style={{ color: COR_DESTAQUE }}>{formatarPeriodo(checkin, checkout)}</p>
                    )}
                    {(checkin || checkout || noites || tipoQuarto) && (
                      <div className="grid grid-cols-2 gap-2">
                        {checkin && (
                          <div className="rounded-xl bg-white/8 px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Check-in</p>
                            <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{formatarDataCurta(checkin)}</p></div>
                          </div>
                        )}
                        {checkout && (
                          <div className="rounded-xl bg-white/8 px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Check-out</p>
                            <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{formatarDataCurta(checkout)}</p></div>
                          </div>
                        )}
                        {noites && (
                          <div className="rounded-xl bg-white/8 px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Noites</p>
                            <div className="flex items-center gap-1.5"><Bed className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{noites} noite{Number(noites) !== 1 ? "s" : ""}</p></div>
                          </div>
                        )}
                        {tipoQuarto && (
                          <div className="rounded-xl bg-white/8 px-3 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Tipo de quarto</p>
                            <div className="flex items-center gap-1.5"><Bed className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{tipoQuarto}</p></div>
                          </div>
                        )}
                      </div>
                    )}
                    {regime && (
                      <div className="flex items-start gap-3 rounded-xl bg-white/8 px-4 py-3">
                        <Coffee className="h-4 w-4 text-white/50 mt-0.5 shrink-0" />
                        <div><p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">Regime</p><p className="text-[13px] font-medium text-white/85">{regime}</p></div>
                      </div>
                    )}
                    {(local || endereco) && (
                      <div className="flex items-start gap-3 rounded-xl bg-white/8 px-4 py-3">
                        <MapPin className="h-4 w-4 text-white/50 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">Endereço</p>
                          <div className="flex items-center gap-2">
                            <p className="text-[13px] text-white/85 flex-1">{local || endereco}</p>
                            <a href={`https://maps.google.com/?q=${encodeURIComponent(local || endereco)}`}
                              target="_blank" rel="noreferrer" aria-label="Abrir no Google Maps"
                              className="shrink-0 flex items-center justify-center h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 transition-colors" title="Ver no Google Maps">
                              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#e07b20"/>
                              </svg>
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                    {(telefone || email) && (
                      <div className="space-y-2">
                        {telefone && (
                          <div className="flex items-center gap-3 rounded-xl bg-white/8 px-4 py-3">
                            <Phone className="h-4 w-4 text-white/50 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">Telefone</p>
                              <div className="flex items-center gap-1.5"><a href={`tel:${telefone}`} className="text-[13px] font-medium text-[#e07b20] hover:underline flex-1">{telefone}</a>
                                <a href={`https://wa.me/${telefone.replace(/\D/g, "")}`}
                                  target="_blank" rel="noreferrer" aria-label="Enviar mensagem no WhatsApp"
                                  className="shrink-0 flex items-center justify-center h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 transition-colors" title="WhatsApp">
                                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="#25D366" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"/>
                                  </svg>
                                </a>
                              </div>
                            </div>
                          </div>
                        )}
                        {email && (
                          <div className="flex items-center gap-3 rounded-xl bg-white/8 px-4 py-3">
                            <MailIcon className="h-4 w-4 text-white/50 shrink-0" />
                            <div><p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">E-mail</p><a href={`mailto:${email}`} className="text-[13px] font-medium text-[#e07b20] hover:underline break-all">{email}</a></div>
                          </div>
                        )}
                      </div>
                    )}
                    {comodidades && (
                      <div className="rounded-xl bg-white/8 px-4 py-3">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1.5">Comodidades</p>
                        <p className="text-[13px] text-white/82 leading-relaxed">{comodidades}</p>
                      </div>
                    )}
                    {h.politicasCondicoesInformacoesEspeciais && (
                      <div className="rounded-xl bg-white/8 px-4 py-3">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1.5">Políticas e informações</p>
                        <p className="text-[13px] text-white/82 leading-relaxed whitespace-pre-line">{h.politicasCondicoesInformacoesEspeciais}</p>
                      </div>
                    )}
                    {h.voucher && (
                      <button type="button" onClick={() => { const win = window.open(""); if (win && h.voucher) { win.document.body.innerHTML = h.voucherTipo === "pdf" ? `<iframe src="${h.voucher}" style="width:100%;height:100%;border:none;"></iframe>` : `<img src="${h.voucher}" alt="Voucher" style="max-width:100%;max-height:100vh;display:block;margin:auto;" />`; } }}
                        className="w-full rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-[13px] font-semibold text-white/90 hover:bg-white/15 transition-colors text-center">
                        Abrir Voucher da Hospedagem
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* ── Hospedagens vindas de Pacotes ── */}
            {(orc.pacotes || [])
              .filter((p: any) => p?.hospedagemNome?.trim())
              .map((p: any, idx: number) => {
                const nome        = p.hospedagemNome        || "";
                const local       = p.hospedagemLocal       || "";
                const endereco    = p.hospedagemEndereco    || "";
                const telefone    = p.hospedagemTelefone    || "";
                const email       = p.hospedagemEmail       || "";
                const checkin     = p.hospedagemCheckin     || "";
                const checkout    = p.hospedagemCheckout    || "";
                const horarioCheckin = p.hospedagemHorarioCheckin || "";
                const horarioCheckout = p.hospedagemHorarioCheckout || "";
                const tipoQuarto  = p.hospedagemTipoQuarto  || "";
                const regime      = p.hospedagemRegime      || "";
                const comodidades = p.hospedagemComodidades || "";
                const noites      = p.hospedagemNoites      || "";
                const linkHotel   = obterLinkHospedagem(
                  p.hospedagemLink,
                  ...(Array.isArray(p.hospedagemLinks) ? p.hospedagemLinks : []),
                  p.linkHotel
                );
                const politicas   = p.hospedagemPoliticasCondicoesInformacoesEspeciais || "";
                const voucher     = p.hospedagemVoucher || p.voucher || "";
                const voucherTipo = p.hospedagemVoucherTipo || p.voucherTipo || null;
                const fotos: string[] = (() => {
                  const f: string[] = [];
                  if (Array.isArray(p.hospedagemFotos)) f.push(...p.hospedagemFotos.filter(Boolean));
                  if (p.hospedagemFoto && !f.includes(p.hospedagemFoto)) f.push(p.hospedagemFoto);
                  return f.map(obterImagemPublicaSegura).filter(Boolean);
                })();
                const indiceAtualPacote = carrosselPacoteHospedagemAtivo[idx] ?? 0;
                const fotoAtualPacote = fotos[indiceAtualPacote] || fotos[0];
                return (
                  <div key={`pp-${p.id ?? idx}`} className="overflow-hidden rounded-[22px] bg-[#1c1848] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                    {fotos.length > 0 && (
                      <div className="relative">
                        <div className="relative h-56 sm:h-72 overflow-hidden bg-[#0b0635]">
                          <a href={fotoAtualPacote} target="_blank" rel="noreferrer" className="block w-full h-full">
                            <img src={fotoAtualPacote} alt={`Foto da hospedagem ${nome}`}
                              className="w-full h-full object-cover transition-transform duration-300" loading="lazy" />
                          </a>
                        </div>
                        
                        {fotos.length > 1 && (
                          <>
                            <button type="button" onClick={() => {
                              const atual = carrosselPacoteHospedagemAtivo[idx] ?? 0;
                              const proximo = (atual - 1 + fotos.length) % fotos.length;
                              setCarrosselPacoteHospedagemAtivo((current) => ({ ...current, [idx]: proximo }));
                            }}
                              aria-label="Foto anterior"
                              className="absolute left-3 top-1/2 z-50 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg hover:opacity-90 disabled:opacity-30 transition"
                              style={{ backgroundColor: COR_PRINCIPAL }}>
                              <ChevronLeft className="h-5 w-5" />
                            </button>

                            <button type="button" onClick={() => {
                              const atual = carrosselPacoteHospedagemAtivo[idx] ?? 0;
                              const proximo = (atual + 1) % fotos.length;
                              setCarrosselPacoteHospedagemAtivo((current) => ({ ...current, [idx]: proximo }));
                            }}
                              aria-label="Próxima foto"
                              className="absolute right-3 top-1/2 z-50 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full text-white shadow-lg hover:opacity-90 disabled:opacity-30 transition"
                              style={{ backgroundColor: COR_PRINCIPAL }}>
                              <ChevronRight className="h-5 w-5" />
                            </button>

                            <div className="absolute bottom-2 right-2 z-20 rounded-full bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                              {indiceAtualPacote + 1} / {fotos.length}
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    <div className="px-5 py-5 space-y-4">
                      <p className="text-[17px] font-bold leading-snug text-white">{nome}</p>
                      {linkHotel && (
                        <a href={linkHotel} target="_blank" rel="noreferrer"
                          className="block break-all text-[13px] text-[#e07b20] hover:underline">
                          {linkHotel}
                        </a>
                      )}
                      {(checkin || checkout) && (
                        <p className="text-[14px] font-semibold leading-6" style={{ color: COR_DESTAQUE }}>{formatarPeriodo(checkin, checkout)}</p>
                      )}
                      {(checkin || checkout || noites || tipoQuarto) && (
                        <div className="grid grid-cols-2 gap-2">
                          {checkin && (
                            <div className="rounded-xl bg-white/8 px-3 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Check-in</p>
                              <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{formatarDataCurta(checkin)}{horarioCheckin ? ` · ${horarioCheckin}` : ""}</p></div>
                            </div>
                          )}
                          {checkout && (
                            <div className="rounded-xl bg-white/8 px-3 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Check-out</p>
                              <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{formatarDataCurta(checkout)}{horarioCheckout ? ` · ${horarioCheckout}` : ""}</p></div>
                            </div>
                          )}
                          {noites && (
                            <div className="rounded-xl bg-white/8 px-3 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Noites</p>
                              <div className="flex items-center gap-1.5"><Bed className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{noites} noite{Number(noites) !== 1 ? "s" : ""}</p></div>
                            </div>
                          )}
                          {tipoQuarto && (
                            <div className="rounded-xl bg-white/8 px-3 py-2.5">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1">Tipo de quarto</p>
                              <div className="flex items-center gap-1.5"><Bed className="h-3.5 w-3.5 text-white/60 shrink-0" /><p className="text-[13px] font-semibold text-white">{tipoQuarto}</p></div>
                            </div>
                          )}
                        </div>
                      )}
                      {regime && (
                        <div className="flex items-start gap-3 rounded-xl bg-white/8 px-4 py-3">
                          <Coffee className="h-4 w-4 text-white/50 mt-0.5 shrink-0" />
                          <div><p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">Regime</p><p className="text-[13px] font-medium text-white/85">{regime}</p></div>
                        </div>
                      )}
                      {(local || endereco) && (
                        <div className="flex items-start gap-3 rounded-xl bg-white/8 px-4 py-3">
                          <MapPin className="h-4 w-4 text-white/50 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">Endereço</p>
                            <div className="flex items-center gap-2">
                              <p className="text-[13px] text-white/85 flex-1">{local || endereco}</p>
                              <a href={`https://maps.google.com/?q=${encodeURIComponent(local || endereco)}`}
                                target="_blank" rel="noreferrer" aria-label="Abrir no Google Maps"
                                className="shrink-0 flex items-center justify-center h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 transition-colors" title="Ver no Google Maps">
                                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#e07b20"/>
                                </svg>
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                      {(telefone || email) && (
                        <div className="space-y-2">
                          {telefone && (
                            <div className="flex items-center gap-3 rounded-xl bg-white/8 px-4 py-3">
                              <Phone className="h-4 w-4 text-white/50 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">Telefone</p>
                                <div className="flex items-center gap-1.5"><a href={`tel:${telefone}`} className="text-[13px] font-medium text-[#e07b20] hover:underline flex-1">{telefone}</a>
                                  <a href={`https://wa.me/${telefone.replace(/\D/g, "")}`}
                                    target="_blank" rel="noreferrer" aria-label="Enviar mensagem no WhatsApp"
                                    className="shrink-0 flex items-center justify-center h-7 w-7 rounded-full bg-white/10 hover:bg-white/20 transition-colors" title="WhatsApp">
                                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="#25D366" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"/>
                                    </svg>
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}
                          {email && (
                            <div className="flex items-center gap-3 rounded-xl bg-white/8 px-4 py-3">
                              <MailIcon className="h-4 w-4 text-white/50 shrink-0" />
                              <div><p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-0.5">E-mail</p><a href={`mailto:${email}`} className="text-[13px] font-medium text-[#e07b20] hover:underline break-all">{email}</a></div>
                            </div>
                          )}
                        </div>
                      )}
                      {comodidades && (
                        <div className="rounded-xl bg-white/8 px-4 py-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1.5">Comodidades</p>
                          <p className="text-[13px] text-white/82 leading-relaxed">{comodidades}</p>
                        </div>
                      )}
                      {politicas && (
                        <div className="rounded-xl bg-white/8 px-4 py-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-1.5">Politicas e informacoes</p>
                          <p className="text-[13px] text-white/82 leading-relaxed whitespace-pre-line">{politicas}</p>
                        </div>
                      )}
                      {voucher && (
                        <button type="button" onClick={() => { const win = window.open(""); if (win && voucher) { win.document.body.innerHTML = voucherTipo === "pdf" ? `<iframe src="${voucher}" style="width:100%;height:100%;border:none;"></iframe>` : `<img src="${voucher}" alt="Voucher" style="max-width:100%;max-height:100vh;display:block;margin:auto;" />`; } }}
                          className="w-full rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-[13px] font-semibold text-white/90 hover:bg-white/15 transition-colors text-center">
                          Abrir Voucher da Hospedagem
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>
      )}

      {/* ROTEIRO */}
      {orc.roteiro && itemAtivo === "roteiro" && (
        <Card id="roteiro" className="overflow-hidden mb-6 scroll-mt-4">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Roteiro" Icone={RoteiroReferenceIcon} />
          </div>
          <div className="bg-[#0b0635] p-4 sm:p-5">
            <RenderRoteiroTexto texto={orc.roteiro} diasSalvos={diasRoteiroExibicao} />
          </div>
        </Card>
      )}

      {/* DAY BY DAY */}
      {itemAtivo === "dia-a-dia" && (
        <Card id="dia-a-dia" className="overflow-hidden mb-6 scroll-mt-4">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Day by Day" Icone={DayByDayReferenceIcon} />
          </div>
          <div className="p-4 space-y-4">
            {diasRoteiroExibicao.length > 0 ? (
              <>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {diasRoteiroExibicao.map((dia, idx) => {
                    const ativo = diaSelecionado?.id === dia.id;
                    const tituloDia = `Dia ${idx + 1}`;
                    const valorDataDia = String(dia.data || extrairDataDoTituloDia(dia.titulo) || "").trim();
                    const dataDiaNormalizada = valorDataDia ? normalizarDataRoteiro(valorDataDia) : "";
                    const dataDiaPartes = dataDiaNormalizada.match(/^(\d{4})-(\d{2})-(\d{2})$/);
                    const dataDiaCurta = valorDataDia.match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?/);
                    const dataDia = dataDiaPartes
                      ? `${dataDiaPartes[3]}/${dataDiaPartes[2]}`
                      : dataDiaCurta
                        ? `${dataDiaCurta[1].padStart(2, "0")}/${dataDiaCurta[2].padStart(2, "0")}`
                        : "";

                    return (
                      <button
                        key={dia.id}
                        type="button"
                        onClick={() => setDiaAtivoId(dia.id)}
                        aria-pressed={ativo}
                        className={`min-w-[92px] shrink-0 rounded-2xl border px-3 py-3 text-left transition-all ${ativo ? "border-[#e07b20] bg-[#0a0534] text-white shadow-md" : "border-slate-200 bg-white text-slate-700 hover:border-[#e07b20] hover:text-[#0a0534]"}`}
                      >
                        <span className="block text-sm font-bold leading-tight">
                          {tituloDia}
                        </span>
                        {dataDia && (
                          <span className={`mt-1 block text-[11px] leading-tight ${ativo ? "text-white/75" : "text-slate-500"}`}>
                            {dataDia}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {diaSelecionado && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      {(() => {
                        const cabecalho = formatarCabecalhoDia(
                          diaSelecionado,
                          diasRoteiroExibicao.findIndex((dia) => dia.id === diaSelecionado.id) + 1,
                        );

                        return (
                          <h3 className="w-full text-base leading-snug text-[#0a0534] sm:text-lg">
                            <span className="block font-bold">{cabecalho.prefixo}</span>
                          </h3>
                        );
                      })()}
                    </div>

                    <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
                      {(() => {
                        const cabecalho = formatarCabecalhoDia(
                          diaSelecionado,
                          diasRoteiroExibicao.findIndex((dia) => dia.id === diaSelecionado.id) + 1,
                        );

                        return cabecalho.titulo ? (
                          <li className="font-medium text-slate-600">
                            {cabecalho.titulo}
                          </li>
                        ) : null;
                      })()}
                      {(diaSelecionado.atividades || []).map((atividade) => (
                        <li key={atividade.id}>
                          {atividade.hora && (
                            <strong className="mr-1 text-[#e07b20]">{atividade.hora}</strong>
                          )}
                          {atividade.descricao || "Atividade sem descrição."}
                          {atividade.tipo && !/^sugest[aã]o\s+ia$/i.test(String(atividade.tipo)) && (
                            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {atividade.tipo}
                            </span>
                          )}
                        </li>
                      ))}

                      {(diaSelecionado.atividades || []).length === 0 && (
                        <li>Nenhuma atividade cadastrada para este dia.</li>
                      )}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-gray-600">Nenhum dia encontrado no roteiro deste orçamento.</p>
            )}
          </div>
        </Card>
      )}

      {/* TRANSPORTE */}
      {orc.transporte && orc.transporte.length > 0 && itemAtivo === "transporte" && (
        <Card id="transporte" className="overflow-hidden mb-6 scroll-mt-4">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Transportes" Icone={TransportesReferenceIcon} />
          </div>
          <div className="p-4 space-y-3">
            {orc.transporte.map((t: any, idx: number) => (
              <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-gray-900 text-sm">{t.tipo}</span>
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">{t.empresa}</span>
                  {t.diaRoteiro && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">Dia {t.diaRoteiro}</span>}
                </div>
                <p className="text-sm text-gray-700 mt-1">{t.origem} → {t.destino}</p>
                {t.dataHoraSaida && (
                  <p className="text-xs text-gray-500 mt-1">
                    Saída: {new Date(t.dataHoraSaida).toLocaleString("pt-BR")}
                    {t.dataHoraChegada && <> | Chegada: {new Date(t.dataHoraChegada).toLocaleString("pt-BR")}</>}
                  </p>
                )}
                {t.codigoReserva && (
                  <p className="text-xs text-gray-500 mt-0.5">
                    Reserva: <span className="font-mono font-semibold">{t.codigoReserva}</span>
                  </p>
                )}
                {t.descricao && (
                  <p className="text-xs text-gray-500 mt-0.5 italic">{t.descricao}</p>
                )}
                {t.voucher && (
                  <button
                    onClick={() => {
                      const win = window.open("");
                      if (win && t.voucher) {
                        win.document.body.innerHTML =
                          t.voucherTipo === "pdf"
                            ? `<iframe src="${t.voucher}" style="width:100%;height:100%;border:none;"></iframe>`
                            : `<img src="${t.voucher}" alt="Voucher" style="max-width:100%;max-height:100vh;display:block;margin:auto;" />`;
                      }
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-800 underline mt-1 inline-block"
                  >
                    📎 Ver voucher
                  </button>
                )}
                {t.documentos && t.documentos.length > 0 && (
                  <div className="mt-1 flex flex-col gap-0.5">
                    {t.documentos.map((doc: any, dIdx: number) => (
                      <button
                        key={dIdx}
                        onClick={() => abrirVoucherPdf(doc.arquivo)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 underline text-left"
                      >
                        📎 {doc.nome || `Documento ${dIdx + 1}`}
                      </button>
                    ))}
                  </div>
                )}
                {(t.urlOperador || []).some((url: string) => obterLinkExternoSeguro(url)) && (
                  <div className="mt-1 flex flex-col gap-0.5">
                    {(t.urlOperador || []).map((url: string) => obterLinkExternoSeguro(url)).filter(Boolean).map((url: string, uIdx: number) => (
                      <a
                        key={uIdx}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 underline break-all"
                      >
                        🔗 Abrir link da operadora
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* RESTAURANTE */}
      {orc.restaurante && orc.restaurante.length > 0 && itemAtivo === "restaurantes" && (
        <Card id="restaurantes" className="overflow-hidden mb-6 scroll-mt-4">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Restaurantes" Icone={RestaurantesReferenceIcon} />
          </div>
          <div className="p-4 space-y-3">
            {orc.restaurante.map((r: any, idx: number) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900 text-sm">{r.nome}</p>
                    {r.tipoCozinha && <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded">{r.tipoCozinha}</span>}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{r.local}</p>
                  {r.endereco && <p className="text-xs text-gray-500">{r.endereco}</p>}

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    {r.data && <span>Data: <span className="font-medium text-gray-700">{formatarDataCurta(r.data)}</span></span>}
                    {r.horario && <span>Horário: <span className="font-medium text-gray-700">{r.horario}</span></span>}
                    {r.qtdPessoas > 0 && <span><span className="font-medium text-gray-700">{r.qtdPessoas}</span> pessoa(s)</span>}
                    {r.preco > 0 && <span className="font-semibold text-indigo-600">{formatarMoeda(r.preco)}</span>}
                  </div>

                  {sanitizarTextoPublico(r.observacoes) && (
                    <p className="text-xs text-gray-500 mt-1 italic">{sanitizarTextoPublico(r.observacoes)}</p>
                  )}

                  <div className="mt-2 flex flex-col items-start gap-1.5 text-xs">
                    {obterLinkExternoSeguro(r.website) && (
                      <a href={obterLinkExternoSeguro(r.website)} target="_blank" rel="noreferrer" title="WhatsApp"
                        className="text-blue-600 hover:underline flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" />
                        Website
                      </a>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {r.voucher && (
                        <button
                          onClick={() => {
                            const win = window.open("");
                            if (win && r.voucher) {
                              win.document.body.innerHTML =
                                r.voucherTipo === "pdf"
                                  ? `<iframe src="${r.voucher}" style="width:100%;height:100%;border:none;"></iframe>`
                                  : `<img src="${r.voucher}" alt="Voucher" style="max-width:100%;max-height:100vh;display:block;margin:auto;" />`;
                            }
                          }}
                          className="text-indigo-600 hover:text-indigo-800 underline"
                        >
                          Ver voucher
                        </button>
                      )}
                    </div>
                    {r.urlMaps && (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&origin=Current+Location&destination=${encodeURIComponent(r.endereco || r.local)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-1.5"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Ver no Google Maps
                      </a>
                    )}
                    {r.endereco && (
                      <a
                        href={`https://m.uber.com/ul/?action=setPickup&pickup=current_location&dropoff[formatted_address]=${encodeURIComponent(r.endereco)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline flex items-center gap-1.5"
                      >
                        <Car className="w-3.5 h-3.5" />
                        Chamar Uber
                      </a>
                    )}
                  </div>
                </div>
            ))}
          </div>
        </Card>
      )}

      {/* EXPERIÊNCIAS */}
      {orc.experiencias && orc.experiencias.length > 0 && itemAtivo === "experiencias" && (
        <Card id="experiencias" className="overflow-hidden mb-6 scroll-mt-4">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <div className="flex items-center justify-between gap-3">
              <TituloSecao titulo="Experiências" Icone={ExperienciasReferenceIcon} />
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                {orc.experiencias.length} {orc.experiencias.length === 1 ? "experiência" : "experiências"}
              </span>
            </div>
          </div>
          <div className="p-4 space-y-4 sm:p-5">
            {orc.experiencias.map((e: any, idx: number) => (
              <article key={e.id ?? idx} className="relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: COR_DESTAQUE }} />
                <div className="p-4 pl-5 sm:p-5 sm:pl-6">
                  <div className="flex items-start gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: COR_PRINCIPAL }}
                      aria-label={`Experiência ${idx + 1}`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold leading-tight text-[#0a0534] sm:text-xl">
                        {sanitizarTextoPublico(e.nome) || `Experiência ${idx + 1}`}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {sanitizarTextoPublico(e.tipo) && (
                          <span className="text-xs bg-pink-100 text-pink-700 px-2 py-0.5 rounded">{sanitizarTextoPublico(e.tipo)}</span>
                        )}
                        {sanitizarTextoPublico(e.operador) && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">{sanitizarTextoPublico(e.operador)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="border-t border-gray-100 px-4 pb-4 pl-5 sm:px-5 sm:pb-5 sm:pl-6">
                  {sanitizarTextoPublico(e.local) && (
                    <p className="mt-3 flex items-start gap-1.5 text-sm font-medium text-gray-700">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: COR_DESTAQUE }} />
                      {sanitizarTextoPublico(e.local)}
                    </p>
                  )}
                  {sanitizarTextoPublico(e.endereco) && <p className="ml-[22px] text-xs text-gray-500">{sanitizarTextoPublico(e.endereco)}</p>}

                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-3 text-xs text-gray-500 sm:grid-cols-3">
                    {e.data && <span>Data: <span className="font-medium text-gray-700">{formatarDataCurta(e.data)}</span></span>}
                    {sanitizarTextoPublico(e.horario) && <span>Horário: <span className="font-medium text-gray-700">{sanitizarTextoPublico(e.horario)}</span></span>}
                    {sanitizarTextoPublico(e.duracao) && <span>Duração: <span className="font-medium text-gray-700">{sanitizarTextoPublico(e.duracao)}</span></span>}
                    {Number(e.qtdPessoas) > 0 && <span><span className="font-medium text-gray-700">{Number(e.qtdPessoas)}</span> pessoa(s)</span>}
                    {Number(e.preco) > 0 && <span className="font-semibold text-indigo-600">{formatarMoeda(Number(e.preco))}</span>}
                  </div>

                {sanitizarTextoPublico(e.pontoEncontro) && (
                  <p className="text-xs text-gray-500 mt-1"><span className="font-medium text-gray-700">Ponto de encontro:</span> {sanitizarTextoPublico(e.pontoEncontro)}</p>
                )}
                {sanitizarTextoPublico(e.nReserva) && (
                  <p className="text-xs text-gray-500 mt-0.5"><span className="font-medium text-gray-700">Reserva:</span> {sanitizarTextoPublico(e.nReserva)}</p>
                )}
                {sanitizarTextoPublico(e.nomeGuia) && (
                  <p className="text-xs text-gray-500 mt-0.5"><span className="font-medium text-gray-700">Guia:</span> {sanitizarTextoPublico(e.nomeGuia)}</p>
                )}
                {sanitizarTextoPublico(e.telefoneOperador) && (
                  <p className="text-xs text-gray-500 mt-0.5"><span className="font-medium text-gray-700">Telefone:</span> {sanitizarTextoPublico(e.telefoneOperador)}</p>
                )}
                {sanitizarTextoPublico(e.inclui) && (
                  <p className="text-xs text-gray-500 mt-1"><span className="font-medium text-gray-700">Inclui:</span> {sanitizarTextoPublico(e.inclui)}</p>
                )}
                {sanitizarTextoPublico(e.descricao) && (
                  <p className="text-xs text-gray-500 mt-1"><span className="font-medium text-gray-700">Descrição:</span> {sanitizarTextoPublico(e.descricao)}</p>
                )}
                {sanitizarTextoPublico(e.observacoes) && (
                  <p className="text-xs text-gray-500 mt-1 italic"><span className="font-medium text-gray-700 not-italic">Observações:</span> {sanitizarTextoPublico(e.observacoes)}</p>
                )}
                {sanitizarTextoPublico(e.politicaCancelamento) && (
                  <p className="text-xs text-orange-700 mt-1"><span className="font-medium">Política de cancelamento:</span> {sanitizarTextoPublico(e.politicaCancelamento)}</p>
                )}

                <div className="mt-2 flex flex-col items-start gap-1.5 text-xs">
                  {obterLinkExternoSeguro(e.linkIngresso) && (
                    <a
                      href={obterLinkExternoSeguro(e.linkIngresso)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Link do ingresso
                    </a>
                  )}
                  {obterLinkExternoSeguro(e.urlMaps) && (
                    <a
                      href={obterLinkExternoSeguro(e.urlMaps)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Ver no Google Maps
                    </a>
                  )}
                  {e.voucher && (
                    <button
                      onClick={() => {
                        if (e.voucherTipo === "pdf") {
                          void abrirVoucherPdf(e.voucher);
                          return;
                        }

                        const win = window.open("");
                        if (win && e.voucher) {
                          win.document.body.innerHTML = `<img src="${e.voucher}" alt="Voucher" style="max-width:100%;max-height:100vh;display:block;margin:auto;" />`;
                        }
                      }}
                      className="text-indigo-600 hover:text-indigo-800 underline"
                    >
                      {sanitizarTextoPublico(e.voucherNome) ? `Ver voucher (${sanitizarTextoPublico(e.voucherNome)})` : "Ver voucher"}
                    </button>
                  )}
                </div>
                </div>
              </article>
            ))}
          </div>
        </Card>
      )}

      {/* SEGURO */}
      {possuiSeguro && itemAtivo === "seguro" && (
        <Card id="seguro" className="overflow-hidden mb-6 scroll-mt-4">
          <div 
            className="p-3 cursor-pointer flex items-center justify-between" 
            style={{ backgroundColor: COR_PRINCIPAL }}
            onClick={() => setSeguroMinimizado(!seguroMinimizado)}
          >
            <TituloSecao titulo="Seguro" Icone={SeguroReferenceIcon} />
            {seguroMinimizado ? (
              <ChevronDown className="h-5 w-5 text-white" />
            ) : (
              <ChevronUp className="h-5 w-5 text-white" />
            )}
          </div>
          {!seguroMinimizado && (
            <div className="p-4 space-y-4">
            {segurosPacotes.length > 0 && (
              <div className="space-y-4">
                {segurosPacotes.map((pacote, idx) => (
                  <article key={pacote.id ?? idx} className="min-w-0 space-y-3 overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          {segurosPacotes.length > 1 ? `Seguro ${idx + 1}` : "Seguro do pacote"}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]">
                          {[pacote.seguroAssistencia, pacote.seguroPlano].filter(Boolean).join(" — ") || pacote.seguroSeguradora || "Seguro viagem"}
                        </h3>
                      </div>
                      {Number(pacote.seguroValor) > 0 && (
                        <span className="max-w-full shrink-0 rounded-full bg-white px-3 py-1 text-sm font-semibold text-emerald-700 shadow-sm [overflow-wrap:anywhere]">
                          {formatarMoeda(Number(pacote.seguroValor))}
                        </span>
                      )}
                    </div>

                    {(pacote.seguroSeguradora || pacote.seguroAmbitoCobertura || pacote.seguroDestino) && (
                      <div className="flex min-w-0 max-w-full flex-wrap gap-2 text-xs">
                        {pacote.seguroSeguradora && <span className="max-w-full rounded-full bg-white px-2.5 py-1 text-gray-700 [overflow-wrap:anywhere]">{pacote.seguroSeguradora}</span>}
                        {pacote.seguroAmbitoCobertura && <span className="max-w-full rounded-full bg-white px-2.5 py-1 text-gray-700 [overflow-wrap:anywhere]">{pacote.seguroAmbitoCobertura}</span>}
                        {pacote.seguroDestino && <span className="max-w-full rounded-full bg-white px-2.5 py-1 text-gray-700 [overflow-wrap:anywhere]">{pacote.seguroDestino}</span>}
                      </div>
                    )}

                    {(pacote.seguroVigenciaInicio || pacote.seguroVigenciaFim) && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Vigência</p>
                        <p className="text-sm text-gray-700">
                          {pacote.seguroVigenciaInicio ? formatarDataCurta(pacote.seguroVigenciaInicio) : "Não informado"}
                          {" → "}
                          {pacote.seguroVigenciaFim ? formatarDataCurta(pacote.seguroVigenciaFim) : "Não informado"}
                        </p>
                      </div>
                    )}

                    {(pacote.seguroNumeroReserva || pacote.seguroNumeroConfirmacao || pacote.seguroApoliceCertificado) && (
                      <div className="grid min-w-0 max-w-full grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                        {pacote.seguroNumeroReserva && <p className="min-w-0 [overflow-wrap:anywhere]"><span className="text-gray-400">Reserva:</span> <span className="font-mono font-semibold text-gray-700">{pacote.seguroNumeroReserva}</span></p>}
                        {pacote.seguroNumeroConfirmacao && <p className="min-w-0 [overflow-wrap:anywhere]"><span className="text-gray-400">Confirmação:</span> <span className="font-mono font-semibold text-gray-700">{pacote.seguroNumeroConfirmacao}</span></p>}
                        {pacote.seguroApoliceCertificado && <p className="min-w-0 [overflow-wrap:anywhere] sm:col-span-2"><span className="text-gray-400">Apólice/Certificado:</span> <span className="font-mono font-semibold text-gray-700">{pacote.seguroApoliceCertificado}</span></p>}
                      </div>
                    )}

                    {pacote.seguroSegurados && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Segurados</p>
                        <p className="mt-1 max-w-full whitespace-pre-wrap text-sm leading-6 text-gray-700 [overflow-wrap:anywhere]">{pacote.seguroSegurados}</p>
                      </div>
                    )}
                    {pacote.seguroCoberturas && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Coberturas</p>
                        <p className="mt-1 max-w-full whitespace-pre-wrap text-sm leading-6 text-gray-700 [overflow-wrap:anywhere]">{pacote.seguroCoberturas}</p>
                      </div>
                    )}
                    {pacote.seguroObservacoes && (
                      <p className="max-w-full whitespace-pre-wrap border-t border-emerald-100 pt-3 text-xs italic leading-5 text-gray-500 [overflow-wrap:anywhere]">{pacote.seguroObservacoes}</p>
                    )}
                  </article>
                ))}
              </div>
            )}

            {segurosAdicionais.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Seguros adicionais</p>
                {segurosAdicionais.map((s: any, idx: number) => (
                  <article key={idx} className="min-w-0 space-y-3 overflow-hidden rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                          {segurosAdicionais.length > 1 ? `Seguro adicional ${idx + 1}` : "Seguro adicional"}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-gray-900 [overflow-wrap:anywhere]">
                          {s.tipo || s.seguradora || "Seguro viagem"}
                        </h3>
                      </div>
                      {s.valor > 0 && (
                        <span className="max-w-full shrink-0 rounded-full bg-white px-3 py-1 text-sm font-semibold text-blue-700 shadow-sm [overflow-wrap:anywhere]">
                          {formatarMoeda(s.valor)}
                        </span>
                      )}
                    </div>

                    {/* Cabeçalho: seguradora + área de cobertura */}
                    <div className="flex min-w-0 max-w-full flex-wrap gap-2 text-xs">
                      {s.seguradora && <span className="max-w-full rounded-full bg-white px-2.5 py-1 text-gray-700 [overflow-wrap:anywhere]">{s.seguradora}</span>}
                      {s.areaCobertura && <span className="max-w-full rounded-full bg-white px-2.5 py-1 text-gray-700 [overflow-wrap:anywhere]">{s.areaCobertura}</span>}
                    </div>

                    {/* Apólice / Certificado */}
                    {(s.apolice || s.nrCertificado) && (
                      <div className="grid min-w-0 max-w-full grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                        {s.apolice && <p className="min-w-0 [overflow-wrap:anywhere]"><span className="text-gray-400">Apólice:</span> <span className="font-mono font-semibold text-gray-700">{s.apolice}</span></p>}
                        {s.nrCertificado && <p className="min-w-0 [overflow-wrap:anywhere]"><span className="text-gray-400">Certificado:</span> <span className="font-mono font-semibold text-gray-700">{s.nrCertificado}</span></p>}
                      </div>
                    )}

                    {/* Vigência */}
                    {(s.dataInicio || s.dataFim) && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Vigência</p>
                        <p className="text-sm text-gray-700">
                          {s.dataInicio ? new Date(s.dataInicio + "T00:00:00").toLocaleDateString("pt-BR") : "Não informado"}
                          {" → "}
                          {s.dataFim ? new Date(s.dataFim + "T00:00:00").toLocaleDateString("pt-BR") : "Não informado"}
                          {s.prazoCarencia && <span className="ml-2 text-gray-500">• Carência: {s.prazoCarencia}</span>}
                        </p>
                      </div>
                    )}

                    {/* Valores */}
                    {(s.limiteCobertura || s.franquia) && (
                      <div className="flex min-w-0 max-w-full flex-wrap gap-x-4 gap-y-0.5 text-xs text-gray-500">
                        {s.limiteCobertura && <span>Limite: <span className="font-medium text-gray-700">{s.limiteCobertura}</span></span>}
                        {s.franquia && <span>Franquia: <span className="font-medium text-gray-700">{s.franquia}</span></span>}
                      </div>
                    )}

                    {/* Cobertura */}
                    {s.cobertura && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Cobertura</p>
                        <p className="mt-1 max-w-full whitespace-pre-wrap text-sm leading-6 text-gray-700 [overflow-wrap:anywhere]">{s.cobertura}</p>
                      </div>
                    )}

                    {/* Beneficiários */}
                    {s.beneficiarios && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Beneficiários</p>
                        <p className="mt-1 max-w-full whitespace-pre-wrap text-sm leading-6 text-gray-700 [overflow-wrap:anywhere]">{s.beneficiarios}</p>
                      </div>
                    )}

                    {/* Contato / Sinistro */}
                    {(s.assistencia24h || s.telefoneEmergencia || s.contatoEmergencia || s.emailSinistro || s.siteSinistro) && (
                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Contatos emergenciais</p>
                        <div className="flex min-w-0 max-w-full flex-wrap gap-x-4 gap-y-0.5 text-xs text-gray-500">
                          {s.assistencia24h && <span>Assistência 24h: <span className="font-medium text-gray-700">{s.assistencia24h}</span></span>}
                          {s.telefoneEmergencia && <span>Tel. emergência: <span className="font-medium text-gray-700">{s.telefoneEmergencia}</span></span>}
                          {s.contatoEmergencia && <span>Contato: <span className="font-medium text-gray-700">{s.contatoEmergencia}</span></span>}
                          {s.emailSinistro && (
                            <a href={`mailto:${s.emailSinistro}`} className="max-w-full text-blue-600 hover:underline [overflow-wrap:anywhere]">
                              {s.emailSinistro}
                            </a>
                          )}
                          {obterLinkExternoSeguro(s.siteSinistro) && (
                            <a href={obterLinkExternoSeguro(s.siteSinistro)}
                              target="_blank" rel="noopener noreferrer"
                              className="max-w-full text-blue-600 hover:underline [overflow-wrap:anywhere]">
                              🔗 Site de sinistro
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Observações */}
                    {sanitizarTextoPublico(s.observacoes) && (
                      <p className="max-w-full whitespace-pre-wrap border-t border-blue-100 pt-3 text-xs italic leading-5 text-gray-500 [overflow-wrap:anywhere]">{sanitizarTextoPublico(s.observacoes)}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
          )}
        </Card>
      )}

      {listaPassageiros.length > 0 && itemAtivo === "passageiros" && (
        <Card id="passageiros" className="overflow-hidden mb-6 scroll-mt-4" style={{ fontFamily: "Montserrat, sans-serif" }}>
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Passageiros" />
          </div>
          <div className="bg-[#0b0635] p-4 sm:p-5">
            <div className="rounded-[22px] bg-[#1c1848] px-4 py-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:px-5 sm:py-5">
              <p className="text-[13px] font-extrabold uppercase tracking-[0.18em] text-[#ff8b1f]">
                Passageiros
              </p>

              <div className="mt-3 space-y-2 text-[14px] leading-7 text-white/82">
                {listaPassageiros.map((passageiro, index) => (
                  <div key={`${passageiro}-${index}`} className="flex items-start gap-2">
                    <span className="mt-2 inline-flex h-2 w-2 shrink-0 rounded-full bg-[#ff8b1f]" aria-hidden="true" />
                    <span className="font-semibold text-white">{passageiro}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {sanitizarTextoPublico(orc.observacoes) && (
        <Card className="overflow-hidden mb-6">
          <div className="p-3" style={{ backgroundColor: COR_PRINCIPAL }}>
            <TituloSecao titulo="Observacoes" />
          </div>
          <p className="text-sm text-gray-600 whitespace-pre-wrap p-4">{sanitizarTextoPublico(orc.observacoes)}</p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 print:hidden">
        <Button onClick={() => window.print()} className="w-full">Imprimir</Button>
        <Button onClick={handleShareWhatsApp} className="w-full bg-green-600 hover:bg-green-700">
          <Share2 className="w-4 h-4 mr-2" /> WhatsApp
        </Button>
      </div>
        </>
      ) : null}

      <footer className="mt-10 border-t border-gray-200 pt-6">
        {nomeAgente && (
          <div className="mb-5 max-w-2xl">
            <div className="flex items-center gap-4">
              {agente?.photo ? (
                <img src={agente.photo} alt={`Foto de ${nomeAgente}`} className="h-16 w-16 rounded-full object-cover ring-2 ring-purple-100" />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-lg font-bold text-white ring-2 ring-purple-100">
                  {iniciaisAgente}
                </div>
              )}
              <div>
                <p className="font-bold text-gray-900">{nomeAgente}</p>
                <p className="mt-1 text-sm font-medium text-purple-700">Especialista em viagens personalizadas</p>
              </div>
            </div>
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">
              {saudacaoAgente || "Planejo viagens personalizadas com atenção aos mínimos detalhes, unindo praticidade, conforto e segurança. Meu compromisso é transformar seus planos em experiências únicas, com suporte dedicado do início ao fim."}
            </p>
          </div>
        )}
        <div className="mb-5 flex items-center gap-4 print:hidden">
          <a href="https://wa.me/5511942000321" target="_blank" rel="noreferrer" title="WhatsApp" aria-label="WhatsApp" className="text-green-500 transition-transform hover:scale-110 hover:text-green-600">
            <MessageCircle className="h-5 w-5" />
          </a>
          <a href="https://www.instagram.com/321go.portaldomorumbi" target="_blank" rel="noreferrer" title="Instagram" aria-label="Instagram" className="text-pink-500 transition-transform hover:scale-110 hover:text-pink-600">
            <InstagramIcon className="h-5 w-5" />
          </a>
          <a href="mailto:portaldomorumbi@321go.com.br" title="E-mail" aria-label="E-mail" className="text-red-500 transition-transform hover:scale-110 hover:text-red-600">
            <Mail className="h-5 w-5" />
          </a>
        </div>
        <p className="text-xs text-gray-500">© 2026 321Go Portal do Morumbi. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
}
