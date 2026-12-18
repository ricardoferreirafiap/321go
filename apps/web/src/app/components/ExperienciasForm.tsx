import { useEffect, useState, useRef } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card } from "./ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "./ui/alert-dialog";
import {
  Plus, Trash2, Search, MapPin, Star, Globe, Sparkles,
  FileText, Upload, X, Calendar, DollarSign,
  Package2, ChevronDown, ChevronUp, Link2, Phone, User,
  Info, AlertCircle, Pencil, Loader2, CirclePlus,
} from "lucide-react";
import { buscarExperienciasDestino } from "../data/destinationsApi";
import { enviarMensagemIA } from "../data/aiChatApi";
import type { DocumentoExperiencia } from "../data/orcamentosApi";
import * as pdfjsLib from "pdfjs-dist/build/pdf.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.mjs",
  import.meta.url
).toString();

interface Experiencia {
  id: number;
  nome: string;
  local: string;
  endereco: string;
  urlMaps: string;
  tipo: string;
  data: string;
  horario: string;
  duracao: string;
  qtdPessoas: number | "";
  preco: number;
  descricao: string;
  inclui: string;
  observacoes: string;
  // campos novos vindos do relatório IA
  operador: string;
  nomeGuia: string;
  nReserva: string;
  pontoEncontro: string;
  telefoneOperador: string;
  linkIngresso: string;
  politicaCancelamento: string;
  // voucher single-file (mantido)
  voucher: string | null;
  voucherTipo: "pdf" | "imagem" | null;
  voucherNome: string;
}

interface ExperienciasFormProps {
  experiencias: Experiencia[];
  onExperienciasChange: (experiencias: Experiencia[]) => void;
  documentosExperiencias?: DocumentoExperiencia[];
  onDocumentosExperienciasChange?: (documentos: DocumentoExperiencia[]) => void;
  mostrarTotal?: boolean;
  ocultarSelecaoIA?: boolean;
}

const tiposExperiencia = [
  "Passeio Turístico", "Aventura", "Cultural", "Gastronômico",
  "Relaxamento / Spa", "Ecoturismo", "Mergulho", "Trilha",
  "City Tour", "Show / Evento", "Museu", "Parque Temático",
  "Aula / Workshop", "Esportes", "Vida Noturna", "Fotografia", "Outro",
];

// ─── helpers para extrair campos do texto do relatório ──────────────────────

/** Extrai o valor de um campo do relatório IA dado um ou mais rótulos possíveis.
 *  Suporta tanto rótulos em negrito (**Label:**) como texto simples (Label:).
 *  Para campos multi-linha (política, descrição, observações) use extrairCampoMultilinha. */
function extrairCampo(texto: string, ...labels: string[]): string {
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // aceita: **Label:** valor   |  Label: valor   |  **Label** valor
    const regex = new RegExp(
      `\\*{0,2}${escaped}\\*{0,2}\\s*:?\\s*([^\\n]+)`,
      "i"
    );
    const m = texto.match(regex);
    const val = m?.[1]
      ?.replace(/\*+/g, "")   // remove ** residuais
      .replace(/^[:]\s*/, "") // remove : inicial caso tenha ficado
      .trim();
    if (val && val.toLowerCase() !== "não informado" && val !== "-" && val !== "..." && val !== "") {
      return val;
    }
  }
  return "";
}

/** Extrai valor que pode ocupar múltiplas linhas (até o próximo campo em negrito). */
function extrairCampoMultilinha(texto: string, ...labels: string[]): string {
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      `\\*{0,2}${escaped}\\*{0,2}\\s*:?\\s*([\\s\\S]*?)(?=\\n\\*{1,2}[A-ZÀ-Ú]|$)`,
      "i"
    );
    const m = texto.match(regex);
    const val = m?.[1]
      ?.replace(/\*+/g, "")
      .trim();
    if (val && val.toLowerCase() !== "não informado" && val !== "-" && val !== "") {
      return val;
    }
  }
  return "";
}

/** Converte datas em vários formatos para ISO YYYY-MM-DD. */
function dataBrParaIso(raw: string): string {
  if (!raw) return "";
  // DD/MM/AAAA ou DD-MM-AAAA
  let m = raw.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  // AAAA-MM-DD (já ISO)
  m = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return "";
}

/** Normaliza horário para HH:MM a partir de strings como "14h30", "14:30", "14h". */
function normalizarHorario(raw: string): string {
  if (!raw) return "";
  // já no formato HH:MM
  let m = raw.match(/\b(\d{1,2}):(\d{2})\b/);
  if (m) return `${m[1].padStart(2, "0")}:${m[2]}`;
  // 14h30 ou 14h
  m = raw.match(/\b(\d{1,2})h(\d{2})?\b/i);
  if (m) return `${m[1].padStart(2, "0")}:${m[2] ?? "00"}`;
  return "";
}

/** Extrai o primeiro valor monetário do texto (suporta "R$ 150,00", "150.00", etc). */
function extrairPreco(texto: string): number {
  // tenta o campo explícito Preço/Valor primeiro
  const campoPreco = extrairCampo(texto, "Preço", "Valor", "Custo");
  const fonte = campoPreco || texto;
  // Remove "R$" e espaços, depois parseia
  const limpo = fonte.replace(/R\$\s*/g, "").trim();
  // Formato "1.500,00" → 1500.00  |  "1500.00" → 1500
  const normalizado = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : limpo.replace(/[^\d.]/g, "");
  const n = parseFloat(normalizado);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

async function abrirVoucherPdf(documento: string) {
  try {
    const documentoNormalizado = documento.startsWith("data:")
      ? documento
      : `data:application/pdf;base64,${documento}`;
    const response = await fetch(documentoNormalizado);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch {
    window.open(documento, "_blank", "noopener,noreferrer");
  }
}

function mapearRelatorioParaForm(relatorio: string) {
  const nome    = extrairCampo(relatorio,
    "Nome da Experiência", "Nome da Atração", "Nome do Passeio", "Atração", "Experiência", "Nome");
  const local   = extrairCampo(relatorio, "Local", "Cidade", "Destino");
  const end     = extrairCampo(relatorio,
    "Endereço / Ponto de Encontro", "Endereço", "Endereço completo");
  const ponto   = extrairCampo(relatorio,
    "Ponto de Encontro", "Local de Saída", "Local de Partida", "Ponto de partida");
  const dataBr  = extrairCampo(relatorio, "Data", "Data da Experiência", "Data do Passeio", "Data do Evento");
  const horario = extrairCampo(relatorio, "Horário", "Hora", "Hora de Saída", "Hora de início");
  const dur     = extrairCampo(relatorio, "Duração", "Tempo de Duração", "Tempo total");
  const qtd     = extrairCampo(relatorio, "Quantidade de Pessoas", "Nº de Pessoas", "Pessoas", "Pax", "Participantes");
  const incl    = extrairCampoMultilinha(relatorio, "Inclui", "O que está incluso", "Incluso", "Incluído", "O que inclui");
  const desc    = extrairCampoMultilinha(relatorio, "Descrição", "Sobre a Experiência", "Resumo", "Sobre o passeio");
  const obs     = extrairCampoMultilinha(relatorio, "Observações", "Informações Importantes", "Notas", "Importante");
  const oper    = extrairCampo(relatorio, "Operador", "Fornecedor", "Empresa", "Agência", "Organizado por");
  const guia    = extrairCampo(relatorio, "Nome do Guia", "Guia Responsável", "Guia", "Responsável");
  const reserva = extrairCampo(relatorio,
    "Nº de Reserva", "Número de Reserva", "Código de Reserva", "Reserva", "Localizador", "Voucher Nº", "Código", "Ref");
  const tel     = extrairCampo(relatorio, "Telefone", "WhatsApp", "Contato", "Tel", "Celular");
  const link    = extrairCampo(relatorio, "Link", "URL", "Site", "Link do Ingresso");
  const googleMaps = extrairCampo(relatorio, "Link do Google Maps", "Google Maps", "URL do Google Maps", "Maps");
  const pol     = extrairCampoMultilinha(relatorio,
    "Política de Cancelamento", "Cancelamento", "Política de Alterações", "Reembolso");
  const tipo    = extrairCampo(relatorio, "Tipo de Experiência", "Categoria", "Tipo");

  return {
    nome,
    local,
    endereco: end || ponto,
    pontoEncontro: ponto || end,
    data: dataBrParaIso(dataBr),
    horario: normalizarHorario(horario),
    duracao: dur,
    qtdPessoas: parseInt(qtd) || "",
    preco: extrairPreco(relatorio),
    inclui: incl,
    descricao: desc,
    observacoes: obs,
    operador: oper,
    nomeGuia: guia,
    nReserva: reserva,
    telefoneOperador: tel,
    linkIngresso: link,
    urlMaps: googleMaps,
    politicaCancelamento: pol,
    tipo,
  };
}

// ─── estado inicial ──────────────────────────────────────────────────────────
const formManualVazio = {
  nome: "", local: "", endereco: "", descricao: "", observacoes: "",
  operador: "", nomeGuia: "", nReserva: "", pontoEncontro: "",
  telefoneOperador: "", linkIngresso: "", urlMaps: "", politicaCancelamento: "",
};

const formDetalhesVazio = {
  data: "", horario: "", duracao: "", qtdPessoas: "",
  preco: 0, tipo: "", inclui: "",
};

const EXPERIENCIAS_BUSCA_CACHE_KEY = "experiencias_busca_cache_v1";
const EXPERIENCIAS_BUSCA_CACHE_LIMIT = 30;

type BuscaExperienciaCacheMap = Record<string, {
  termoOriginal: string;
  atualizadoEm: string;
  itens: any[];
}>;

export default function ExperienciasForm({
  experiencias,
  onExperienciasChange,
  documentosExperiencias: documentosExternos,
  onDocumentosExperienciasChange,
  mostrarTotal = true,
  ocultarSelecaoIA = false,
}: ExperienciasFormProps) {
  const normalizarTextoBusca = (valor: unknown): string =>
    String(valor || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const limparNomeComTermoBusca = (nome: unknown, termoBusca: string): string => {
    const nomeOriginal = String(nome || "").trim();
    const termoOriginal = String(termoBusca || "").trim();
    if (!nomeOriginal || !termoOriginal) {
      return nomeOriginal;
    }

    const escapedTerm = termoOriginal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const semSufixo = nomeOriginal
      .replace(new RegExp(`\\s+(?:em|de|para)\\s+${escapedTerm}\\s*$`, "i"), "")
      .replace(/\s{2,}/g, " ")
      .trim();

    return semSufixo || nomeOriginal;
  };

  const chaveComparacaoExperiencia = (item: {
    nome?: unknown;
    local?: unknown;
    endereco?: unknown;
  }): string => {
    const nome = normalizarTextoBusca(item?.nome);
    const local = normalizarTextoBusca(item?.local);
    const endereco = normalizarTextoBusca(item?.endereco);
    return `${nome}::${local || endereco || "sem-local"}`;
  };

  const jaExisteExperiencia = (item: {
    nome?: unknown;
    local?: unknown;
    endereco?: unknown;
  }): boolean => {
    const chaveNovaExperiencia = chaveComparacaoExperiencia(item);
    return experiencias.some((experienciaExistente) => (
      chaveComparacaoExperiencia(experienciaExistente) === chaveNovaExperiencia
    ));
  };

  const filtrarResultadosNaoGenericos = (lista: any[]) => {
    const buscaNormalizada = normalizarTextoBusca(busca);
    const tokensIgnorados = new Set([
      "de", "da", "do", "das", "dos", "em", "no", "na", "nos", "nas", "para", "por", "com", "e", "a", "o",
    ]);
    const termosBusca = buscaNormalizada
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 2 && !tokensIgnorados.has(token));

    const palavrasCompras = [
      "compr", "loja", "shopping", "outlet", "eletron", "perfume", "galeria", "importado", "duty", "free", "centro comercial",
    ];
    const termoIntencao = new Set(palavrasCompras);
    const consultaCompras = palavrasCompras.some((token) => buscaNormalizada.includes(token));
    const termosIntencaoBusca = termosBusca.filter((token) => Array.from(termoIntencao).some((base) => token.includes(base) || base.includes(token)));
    const termosLocalBusca = termosBusca.filter((token) => !termosIntencaoBusca.includes(token));
    const exigeCombinacaoIntencaoELocal = termosBusca.length >= 2 && termosIntencaoBusca.length > 0 && termosLocalBusca.length > 0;

    const vistos = new Set<string>();

    return (Array.isArray(lista) ? lista : []).filter((item) => {
      const nome = String(item?.nome || "").trim();
      const endereco = String(item?.endereco || "").trim();
      const descricao = String(item?.descricao || "").trim();
      const local = String(item?.local || "").trim();

      const nomeNormalizado = normalizarTextoBusca(nome);
      const enderecoNormalizado = normalizarTextoBusca(endereco);
      const descricaoNormalizada = normalizarTextoBusca(descricao);
      const localNormalizado = normalizarTextoBusca(local);
      const textoCombinado = [nomeNormalizado, enderecoNormalizado, descricaoNormalizada, localNormalizado]
        .filter(Boolean)
        .join(" ");

      // Remove placeholders genéricos usados como fallback antigo.
      if (descricaoNormalizada.startsWith("sugestao de experiencia em")) {
        return false;
      }

      const nomesGenericos = [
        "city tour historico em",
        "passeio cultural guiado em",
        "experiencia gastronomica local em",
        "roteiro de mirantes em",
        "passeio ao por do sol em",
      ];

      if (nomesGenericos.some((padrao) => nomeNormalizado.startsWith(padrao))) {
        return false;
      }

      if (consultaCompras) {
        const itemTemContextoCompras = palavrasCompras.some((token) => textoCombinado.includes(token));
        if (!itemTemContextoCompras) {
          return false;
        }
      }

      if (exigeCombinacaoIntencaoELocal) {
        const itemTemIntencao = termosIntencaoBusca.some((termo) => textoCombinado.includes(termo));
        const itemTemLocal = termosLocalBusca.some((termo) => textoCombinado.includes(termo));
        if (!itemTemIntencao || !itemTemLocal) {
          return false;
        }
      }

      if (termosBusca.length > 0) {
        const aderenciaConsulta = termosBusca.some((termo) => textoCombinado.includes(termo));
        if (!aderenciaConsulta) {
          return false;
        }
      }

      // Remove duplicados por nome + endereço (ou só nome quando endereço não existir).
      const chave = `${nomeNormalizado}::${enderecoNormalizado || "sem-endereco"}`;
      if (vistos.has(chave)) {
        return false;
      }
      vistos.add(chave);

      return Boolean(nomeNormalizado);
    });
  };

  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultados, setResultados] = useState<any[]>([]);
  const [paginaResultados, setPaginaResultados] = useState(1);
  const [rodadaBuscaIA, setRodadaBuscaIA] = useState(1);
  const [avisoTemporario, setAvisoTemporario] = useState("");
  const [buscou, setBuscou] = useState(false);
  const [selecionado, setSelecionado] = useState<any | null>(null);
  const [mostrarManual, setMostrarManual] = useState(false);
  const [formDetalhes, setFormDetalhes] = useState(formDetalhesVazio);
  const [formManual, setFormManual] = useState(formManualVazio);

  const [voucher, setVoucher] = useState<{
    base64: string; tipo: "pdf" | "imagem"; nome: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formManualRef = useRef<HTMLDivElement>(null);

  // documentos para análise IA
  const [documentosLocais, setDocumentosLocais] = useState<DocumentoExperiencia[]>([]);
  const documentos = documentosExternos ?? documentosLocais;
  const atualizarDocumentos = (novos: DocumentoExperiencia[]) => {
    if (onDocumentosExperienciasChange) {
      onDocumentosExperienciasChange(novos);
    } else {
      setDocumentosLocais(novos);
    }
  };
  const [analisandoIA, setAnalisandoIA] = useState(false);
  const [provedorIA, setProvedorIA] = useState<
    "automatico" | "openai" | "groq" | "gemini" | "wonderful"
  >("automatico");
  const [logAnalise, setLogAnalise] = useState<string[]>([]);
  const [vouchersMinimizado, setVouchersMinimizado] = useState(false);
  const [relatoriosExpandidos, setRelatoriosExpandidos] = useState<Set<number>>(new Set<number>());
  const [experienciaParaExcluir, setExperienciaParaExcluir] = useState<number | null>(null);
  const [buscaMinimizado, setBuscaMinimizado] = useState(true);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [manualMinimizado, setManualMinimizado] = useState(true);
  const docFileInputRef = useRef<HTMLInputElement>(null);
  const [preenchidoComIA, setPreenchidoComIA] = useState(false);

  const lerCacheBuscaExperiencias = (): BuscaExperienciaCacheMap => {
    if (typeof window === "undefined") return {};
    try {
      const bruto = window.localStorage.getItem(EXPERIENCIAS_BUSCA_CACHE_KEY);
      if (!bruto) return {};
      const parsed = JSON.parse(bruto);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  };

  const salvarCacheBuscaExperiencias = (termo: string, itens: any[]) => {
    if (typeof window === "undefined") return;
    const chaveBusca = normalizarTextoBusca(termo);
    if (!chaveBusca || !Array.isArray(itens) || itens.length === 0) return;

    const cacheAtual = lerCacheBuscaExperiencias();
    cacheAtual[chaveBusca] = {
      termoOriginal: termo,
      atualizadoEm: new Date().toISOString(),
      itens,
    };

    const entradasOrdenadas = Object.entries(cacheAtual)
      .sort((a, b) => {
        const dataA = new Date(String(a[1]?.atualizadoEm || "")).getTime() || 0;
        const dataB = new Date(String(b[1]?.atualizadoEm || "")).getTime() || 0;
        return dataB - dataA;
      })
      .slice(0, EXPERIENCIAS_BUSCA_CACHE_LIMIT);

    window.localStorage.setItem(
      EXPERIENCIAS_BUSCA_CACHE_KEY,
      JSON.stringify(Object.fromEntries(entradasOrdenadas)),
    );
  };

  // ─── upload documentos ────────────────────────────────────────────────────
  async function handleDocUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files ?? []);
    if (!arquivos.length) return;
    const novos = await Promise.all(
      arquivos.map((arquivo) =>
        new Promise<DocumentoExperiencia>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({
            id: Date.now() + Math.floor(Math.random() * 10000),
            nome: arquivo.name, tipo: arquivo.type,
            arquivo: String(reader.result || ""), analise: "",
          });
          reader.onerror = () => reject(new Error("Falha ao carregar arquivo."));
          reader.readAsDataURL(arquivo);
        })
      )
    );
    atualizarDocumentos([...documentos, ...novos]);
    e.target.value = "";
  }

  function removerDocumento(id: number) {
    atualizarDocumentos(documentos.filter((d) => d.id !== id));
  }

  // ─── análise IA ──────────────────────────────────────────────────────────
  async function analisarDocumentosComIA() {
    if (!documentos.length) return;
    setAnalisandoIA(true);
    const logEntries: string[] = ["Iniciando análise com IA..."];
    setLogAnalise([...logEntries]);
    const addLog = (msg: string) => { logEntries.push(msg); setLogAnalise([...logEntries]); };

    const cap: Record<string, string> = {
      openai: "OpenAI", groq: "Groq", gemini: "Gemini",
      wonderful: "Wonderful",
    };

    const novasAnalises = await Promise.all(
      documentos.map(async (doc) => {
        let contexto = `Nome do arquivo: ${doc.nome}\n\n`;
        let temConteudo = false;

        if (doc.tipo === "application/pdf" && doc.arquivo) {
          try {
            const pdf = await pdfjsLib.getDocument({ data: atob(doc.arquivo.split(",")[1]) }).promise;
            let texto = "";
            for (let i = 1; i <= pdf.numPages; i++) {
              const pg = await pdf.getPage(i);
              const ct = await pg.getTextContent();
              texto += ct.items.map((it: any) => ("str" in it ? it.str : "")).join(" ") + "\n";
            }
            contexto += `--- Conteúdo: ${doc.nome} ---\n${texto}\n--- Fim ---\n\n`;
            temConteudo = true;
          } catch { contexto += `--- Erro ao ler PDF: ${doc.nome} ---\n`; }
        }

        const prompt = `Você é um assistente especialista em turismo. Analise o documento de experiência/atração turística abaixo e responda SOMENTE com um objeto JSON válido, sem texto extra, sem markdown, sem \`\`\`.

Contexto:
${contexto}

Formato esperado (retorne exatamente este JSON com os campos preenchidos):
{
  "nome": "",
  "local": "",
  "endereco": "",
  "pontoEncontro": "",
  "tipo": "",
  "data": "",
  "horario": "",
  "duracao": "",
  "qtdPessoas": "",
  "preco": "",
  "inclui": "",
  "descricao": "",
  "operador": "",
  "nomeGuia": "",
  "nReserva": "",
  "telefone": "",
  "link": "",
  "googleMaps": "",
  "politicaCancelamento": "",
  "observacoes": ""
}

Regras:
- Para campos não encontrados use string vazia "".
- data: formato DD/MM/AAAA.
- horario: formato HH:MM (ex: "14:30").
- preco: somente o número, sem R$ (ex: "150.00").
- qtdPessoas: somente o número (ex: "2").
- Não invente dados que não estão no documento.
${!temConteudo ? "- O conteúdo do arquivo não pôde ser lido; baseie a análise no nome do arquivo." : ""}`;

        const tentar = (p?: "openai" | "groq" | "gemini" | "wonderful") =>
          enviarMensagemIA([{ role: "user", content: prompt }], p, "web:experiencias:analise_documento");

        try {
          let data: any;
          let provedorUsado: string | undefined;
          if (provedorIA === "automatico") {
            const p: "wonderful" = "wonderful";
            provedorUsado = cap[p];
            addLog(`Analisando "${doc.nome}" com ${provedorUsado}...`);
            data = await tentar(p);
          } else {
            provedorUsado = cap[provedorIA] || provedorIA;
            addLog(`Analisando "${doc.nome}" com ${provedorUsado}...`);
            data = await tentar(provedorIA);
          }
          // Tenta parsear JSON (novo formato); se falhar cai no texto puro
          let relatorio: string;
          try {
            const limpo = data.reply
              .replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
            const j = JSON.parse(limpo);
            // Guarda o JSON serializado no campo analise — mapearRelatorioParaForm lida com ambos
            relatorio =
              `**Relatório da Experiência (Analisado com ${provedorUsado})**\n--------------------\n` +
              `**Nome da Experiência:** ${j.nome || ""}\n` +
              `**Local:** ${j.local || ""}\n` +
              `**Endereço / Ponto de Encontro:** ${j.endereco || ""}\n` +
              `**Ponto de Encontro:** ${j.pontoEncontro || ""}\n` +
              `**Tipo de Experiência:** ${j.tipo || ""}\n` +
              `**Data:** ${j.data || ""}\n` +
              `**Horário:** ${j.horario || ""}\n` +
              `**Duração:** ${j.duracao || ""}\n` +
              `**Quantidade de Pessoas:** ${j.qtdPessoas || ""}\n` +
              `**Preço:** ${j.preco ? `R$ ${j.preco}` : ""}\n` +
              `**Inclui:** ${j.inclui || ""}\n` +
              `**Descrição:** ${j.descricao || ""}\n` +
              `**Operador:** ${j.operador || ""}\n` +
              `**Nome do Guia:** ${j.nomeGuia || ""}\n` +
              `**Nº de Reserva:** ${j.nReserva || ""}\n` +
              `**Telefone:** ${j.telefone || ""}\n` +
              `**Link:** ${j.link || ""}\n` +
              `**Google Maps:** ${j.googleMaps || j.urlMaps || ""}\n` +
              `**Política de Cancelamento:** ${j.politicaCancelamento || ""}\n` +
              `**Observações:** ${j.observacoes || ""}`;
          } catch {
            // IA retornou texto livre — usa como está
            relatorio = `**Relatório da Experiência (Analisado com ${provedorUsado})**\n--------------------\n${data.reply}`;
          }
          addLog(`"${doc.nome}" analisado com sucesso.`);
          return { ...doc, analise: relatorio };
        } catch {
          addLog(`Falha ao analisar "${doc.nome}".`);
          return { ...doc, analise: "Falha na análise com IA. Tente novamente." };
        }
      })
    );

    atualizarDocumentos(novasAnalises);
    setAnalisandoIA(false);
  }

  // ─── preencher form manual com dados do relatório ─────────────────────────
  function preencherFormComRelatorio() {
    const docComAnalise = documentos.find((d) => d.analise && d.analise.trim());
    if (!docComAnalise?.analise) return;
    const m = mapearRelatorioParaForm(docComAnalise.analise);

    // Sobrescreve sempre — o usuário clicou explicitamente em "Preencher com IA"
    setFormManual({
      nome:                 m.nome,
      local:                m.local,
      endereco:             m.endereco,
      descricao:            m.descricao,
      observacoes:          m.observacoes,
      operador:             m.operador,
      nomeGuia:             m.nomeGuia,
      nReserva:             m.nReserva,
      pontoEncontro:        m.pontoEncontro,
      telefoneOperador:     m.telefoneOperador,
      linkIngresso:         m.linkIngresso,
      urlMaps:              m.urlMaps,
      politicaCancelamento: m.politicaCancelamento,
    });

    setFormDetalhes({
      data:       m.data,
      horario:    m.horario,
      duracao:    m.duracao,
      qtdPessoas: m.qtdPessoas,
      preco:      m.preco,
      tipo:       m.tipo,
      inclui:     m.inclui,
    });

    setPreenchidoComIA(true);
    setMostrarManual(true);
    setTimeout(() => formManualRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }

  // ─── busca com IA fallback ────────────────────────────────────────────────
  const consultaIndicaCompras = (consulta: string): boolean => {
    const texto = String(consulta || "").toLowerCase();
    return ["compr", "shopping", "outlet", "loja", "paraguai", "ciudad del este"].some((termo) => texto.includes(termo));
  };

  type BuscaExperienciaIaOptions = {
    rodada?: number;
    evitarNomes?: string[];
  };

  const buscarExperienciaComIA = async (local: string, options: BuscaExperienciaIaOptions = {}): Promise<any[]> => {
    const provedor: "wonderful" = "wonderful";
    const focoCompras = consultaIndicaCompras(local);
    const rodada = Number(options?.rodada || 1);
    const quantidadeSolicitada = 25;
    const nomesParaEvitar = (Array.isArray(options?.evitarNomes) ? options.evitarNomes : [])
      .map((item) => String(item || "").trim())
      .filter(Boolean)
      .slice(0, 30);
    const nomesParaEvitarNormalizados = new Set(
      nomesParaEvitar
        .map((item) => normalizarTextoBusca(item))
        .filter(Boolean)
    );
    const prompt = `Liste ${quantidadeSolicitada} opções reais e relevantes para a busca "${local}".

Regras:
- Rota exata de busca no backend: GET /api/place-experiences?place=<place>&rodada=<n>&evitarNomes=<nome1|nome2|...>.
- Se a busca indicar compras (ex: compras, shopping, outlet, Paraguai), priorize lojas, shoppings, galerias e centros comerciais.
- Não invente locais genéricos sem relação com a consulta.
- Traga endereço completo e link do Google Maps sempre que possível.
- Evite repetir nomes dentro da própria resposta.
- Responda SOMENTE com array JSON, sem texto extra.
- Rodada da pesquisa: ${rodada}.
- Se a rodada for maior que 1, traga opções diferentes da rodada anterior (menos óbvias, mas ainda relevantes e reais).
${nomesParaEvitar.length > 0 ? `- Nao repita estes nomes ja exibidos: ${nomesParaEvitar.join(" | ")}.` : ""}

Formato de cada item:
{"nome":"","local":"","endereco":"","classificacao":0,"totalAvaliacoes":0,"descricao":"","priceLevel":"$$","urlMaps":""}

Observação: ${focoCompras ? "o foco desta consulta é COMPRAS." : "mantenha foco total no termo pesquisado."}`;
    try {
      const data = await enviarMensagemIA(
        [{ role: "user", content: prompt }],
        provedor,
        "web:experiencias:busca_ia_fallback",
      );
      if (!data?.reply) return [];
      const clean = data.reply.replace(/^```json\s*/i,"").replace(/^```\s*/i,"").replace(/```\s*$/i,"").trim();
      const parsed = JSON.parse(clean) as unknown;
      const rawItens = Array.isArray(parsed)
        ? parsed
        : (parsed && typeof parsed === "object" && Array.isArray((parsed as { options?: unknown[] }).options)
          ? (parsed as { options: unknown[] }).options
          : []);

      if (rawItens.length > 0) {
        const nomesJaIncluidos = new Set<string>();
        const itensNormalizados = rawItens
          .map((rawItem) => {
            const it = (rawItem || {}) as Record<string, unknown>;
            const nomeOriginal = String(it.nome || local).trim();
            const nomeNormalizado = normalizarTextoBusca(nomeOriginal);

            if (!nomeNormalizado || nomesParaEvitarNormalizados.has(nomeNormalizado) || nomesJaIncluidos.has(nomeNormalizado)) {
              return null;
            }
            nomesJaIncluidos.add(nomeNormalizado);

            const classificacaoNumero = Number(it.classificacao);
            const totalAvaliacoesNumero = Number(it.totalAvaliacoes);

            return {
              nome: limparNomeComTermoBusca(nomeOriginal || local, local),
              local: String(it.local || local),
              endereco: String(it.endereco || local),
              classificacao: Number.isFinite(classificacaoNumero) ? classificacaoNumero : 4.5,
              totalAvaliacoes: Number.isFinite(totalAvaliacoesNumero) ? totalAvaliacoesNumero : 0,
              descricao: String(it.descricao || ""),
              priceLevel: String(it.priceLevel || "$$"),
              urlMaps: String(it.urlMaps || "").trim(),
            };
          })
          .filter((item): item is {
            nome: string;
            local: string;
            endereco: string;
            classificacao: number;
            totalAvaliacoes: number;
            descricao: string;
            priceLevel: string;
            urlMaps: string;
          } => item !== null)
          .slice(0, 10)
          .map((item, idx) => ({
            placeId: idx + 1,
            ...item,
          }));

        if (itensNormalizados.length > 0) {
          return itensNormalizados;
        }
      }
    } catch {
      return [];
    }
    return [];
  };

  type BuscarExperienciaOptions = {
    forceRefresh?: boolean;
    rodada?: number;
    evitarNomes?: string[];
  };

  const buscarExperiencia = async (options: BuscarExperienciaOptions = {}) => {
    const termoBusca = busca.trim();
    if (!termoBusca) { setErro("Digite um local para buscar"); return; }

    const focoCompras = consultaIndicaCompras(termoBusca);
    const chaveBusca = normalizarTextoBusca(termoBusca);
    const cacheBusca = lerCacheBuscaExperiencias();
    const cacheItem = cacheBusca[chaveBusca];
    const forceRefresh = options?.forceRefresh === true;
    const rodada = Number(options?.rodada || 1);
    const nomesParaEvitar = (Array.isArray(options?.evitarNomes) ? options.evitarNomes : [])
      .map((item) => normalizarTextoBusca(item))
      .filter(Boolean);
    const nomesParaEvitarSet = new Set(nomesParaEvitar);

    if (!forceRefresh) {
      setPaginaResultados(1);
    }
    setCarregando(true);
    setErro("");
    setBuscou(false);
    setMostrarManual(false); setAvisoTemporario("");

    if (!forceRefresh && cacheItem?.itens?.length) {
      setResultados(cacheItem.itens);
      setBuscou(true);
      setAvisoTemporario("Mostrando resultados salvos. Atualizando busca em background...");
    } else if (!forceRefresh) {
      setResultados([]);
    }

    let itensFinais: any[] = [];
    let avisoBusca = "";
    let erroBusca = "";
    let abrirManual = false;

    try {
      const resposta = await buscarExperienciasDestino(termoBusca, {
        rodada,
        evitarNomes: options?.evitarNomes,
      });
      let itens = (Array.isArray(resposta?.itens) ? resposta.itens : []).map((item) => ({
        ...item,
        nome: limparNomeComTermoBusca(item?.nome, termoBusca),
      }));

      // Para busca de compras, prioriza sugestões do Wonderful mais aderentes ao termo.
      if (focoCompras) {
          const iaItensCompras = await buscarExperienciaComIA(termoBusca, { rodada, evitarNomes: options?.evitarNomes });
        if (iaItensCompras.length > 0) {
          itensFinais = iaItensCompras;
          avisoBusca = "Sugestões geradas por IA (Wonderful). Busca focada em compras.";
        }
      }

      if (itensFinais.length === 0 && itens.length === 0) {
        const iaItens = await buscarExperienciaComIA(termoBusca, { rodada, evitarNomes: options?.evitarNomes });
        if (iaItens.length > 0) {
          itensFinais = iaItens;
          avisoBusca = "Sugestões geradas por IA (Wonderful).";
        }
      } else if (itensFinais.length === 0) {
        itensFinais = itens;
        if (resposta?.fallback) avisoBusca = "Sugestões geradas por IA (Wonderful).";
      }

      if (itensFinais.length === 0) {
        erroBusca = "Nenhuma experiência encontrada. Adicione manualmente ou tente outra busca.";
        abrirManual = true;
      }
    } catch {
      try {
        const iaItens = await buscarExperienciaComIA(termoBusca, { rodada, evitarNomes: options?.evitarNomes });
        if (iaItens.length > 0) {
          itensFinais = iaItens;
          avisoBusca = "Sugestões geradas por IA (Wonderful).";
        }
      } catch { /* silencioso */ }

      if (itensFinais.length === 0 && !cacheItem?.itens?.length) {
        erroBusca = "Nenhuma experiência encontrada. Adicione manualmente ou tente outra busca.";
        abrirManual = true;
      }
    } finally {
      if (nomesParaEvitarSet.size > 0 && itensFinais.length > 0) {
        itensFinais = itensFinais.filter((item) => {
          const nome = normalizarTextoBusca(item?.nome);
          return nome ? !nomesParaEvitarSet.has(nome) : true;
        });
      }

      if (itensFinais.length > 0) {
        setResultados(itensFinais);
        salvarCacheBuscaExperiencias(termoBusca, itensFinais);
        setErro("");
      } else if (forceRefresh && resultados.length > 0) {
        avisoBusca = "Nao encontramos novos itens diferentes nesta rodada. Tente refinar a busca.";
        setErro("");
      } else if (cacheItem?.itens?.length) {
        setErro("");
      } else if (erroBusca) {
        setErro(erroBusca);
      }

      if (avisoBusca) {
        setAvisoTemporario(avisoBusca);
      }

      if (abrirManual) {
        setMostrarManual(true);
      }

      setCarregando(false);
      setBuscou(true);
    }
  };

  const buscarProximaPaginaComNovasPesquisas = () => {
    const rodada = rodadaBuscaIA + 1;
    setRodadaBuscaIA(rodada);

    const nomesAtuais = resultadosRender
      .map((item) => String(item?.nome || "").trim())
      .filter(Boolean);

    return buscarExperiencia({
      forceRefresh: true,
      rodada,
      evitarNomes: nomesAtuais,
    });
  };

  // ─── voucher single-file ──────────────────────────────────���─────────────
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const isPDF = file.type === "application/pdf";
    const isImage = file.type.startsWith("image/");
    if (!isPDF && !isImage) { setErro("Apenas PDF ou imagem."); return; }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setVoucher({ base64: ev.target?.result as string, tipo: isPDF ? "pdf" : "imagem", nome: file.name });
      setErro("");
    };
    reader.readAsDataURL(file);
  };
  const removerVoucher = () => { setVoucher(null); if (fileInputRef.current) fileInputRef.current.value = ""; };

  // ─── adicionar via busca ─────────────────────────────────────────────────���
  const abrirDetalhes = (exp: any) => { setSelecionado(exp); setErro(""); };

  const adicionarExperiencia = () => {
    if (!selecionado) { setErro("Selecione uma experiência da busca."); return; }
    if (jaExisteExperiencia({
      nome: selecionado.nome,
      local: selecionado.local,
      endereco: selecionado.endereco,
    })) {
      setErro("Essa experiência já foi adicionada.");
      return;
    }

    onExperienciasChange([...experiencias, {
      id: Date.now(),
      nome: selecionado.nome, local: selecionado.local, endereco: selecionado.endereco,
      urlMaps: String(selecionado.urlMaps || ""),
      tipo: formDetalhes.tipo, data: formDetalhes.data, horario: formDetalhes.horario,
      duracao: formDetalhes.duracao, qtdPessoas: formDetalhes.qtdPessoas,
      preco: formDetalhes.preco, descricao: selecionado.descricao || "",
      inclui: formDetalhes.inclui, observacoes: "",
      operador: "", nomeGuia: "", nReserva: "", pontoEncontro: "",
      telefoneOperador: "", linkIngresso: "", politicaCancelamento: "",
      voucher: voucher?.base64 || null, voucherTipo: voucher?.tipo || null, voucherNome: voucher?.nome || "",
    }]);
    setErro("");
    setSelecionado(null); setFormDetalhes(formDetalhesVazio);
    setVoucher(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const adicionarExperienciaRapida = (exp: any) => {
    if (jaExisteExperiencia({
      nome: exp?.nome || busca || "Experiência",
      local: exp?.local || busca || "",
      endereco: exp?.endereco || "",
    })) {
      setErro("Essa experiência já foi adicionada.");
      return;
    }

    onExperienciasChange([...experiencias, {
      id: Date.now() + Math.floor(Math.random() * 1000),
      nome: String(exp?.nome || busca || "Experiência"),
      local: String(exp?.local || busca || ""),
      endereco: String(exp?.endereco || ""),
      urlMaps: String(exp?.urlMaps || ""),
      tipo: "",
      data: "",
      horario: "",
      duracao: "",
      qtdPessoas: 1,
      preco: 0,
      descricao: String(exp?.descricao || ""),
      inclui: "",
      observacoes: "",
      operador: "",
      nomeGuia: "",
      nReserva: "",
      pontoEncontro: "",
      telefoneOperador: "",
      linkIngresso: "",
      politicaCancelamento: "",
      voucher: null,
      voucherTipo: null,
      voucherNome: "",
    }]);
    setErro("");
  };

  // ─── adicionar manual ────────────────────────────────────────────────────
  const adicionarExperienciaManual = () => {
    if (!formManual.nome.trim()) {
      setErro("Preencha o campo obrigatório: Nome."); return;
    }

    if (editandoId !== null) {
      // Atualizar experiência existente
      onExperienciasChange(experiencias.map((exp) =>
        exp.id === editandoId
          ? {
              ...exp,
              nome: formManual.nome, local: formManual.local, endereco: formManual.endereco,
              tipo: formDetalhes.tipo, data: formDetalhes.data, horario: formDetalhes.horario,
              duracao: formDetalhes.duracao, qtdPessoas: formDetalhes.qtdPessoas,
              preco: formDetalhes.preco, descricao: formManual.descricao,
              inclui: formDetalhes.inclui, observacoes: formManual.observacoes,
              operador: formManual.operador, nomeGuia: formManual.nomeGuia,
              nReserva: formManual.nReserva, pontoEncontro: formManual.pontoEncontro,
              telefoneOperador: formManual.telefoneOperador, linkIngresso: formManual.linkIngresso,
              urlMaps: formManual.urlMaps, politicaCancelamento: formManual.politicaCancelamento,
              voucher: voucher?.base64 || null, voucherTipo: voucher?.tipo || null, voucherNome: voucher?.nome || "",
            }
          : exp
      ));
      setEditandoId(null);
    } else {
      // Adicionar nova experiência
      onExperienciasChange([...experiencias, {
        id: Date.now(),
        nome: formManual.nome, local: formManual.local, endereco: formManual.endereco,
        tipo: formDetalhes.tipo, data: formDetalhes.data, horario: formDetalhes.horario,
        duracao: formDetalhes.duracao, qtdPessoas: formDetalhes.qtdPessoas,
        preco: formDetalhes.preco, descricao: formManual.descricao,
        inclui: formDetalhes.inclui, observacoes: formManual.observacoes,
        operador: formManual.operador, nomeGuia: formManual.nomeGuia,
        nReserva: formManual.nReserva, pontoEncontro: formManual.pontoEncontro,
        telefoneOperador: formManual.telefoneOperador, linkIngresso: formManual.linkIngresso,
        urlMaps: formManual.urlMaps, politicaCancelamento: formManual.politicaCancelamento,
        voucher: voucher?.base64 || null, voucherTipo: voucher?.tipo || null, voucherNome: voucher?.nome || "",
      }]);
    }
    setFormManual(formManualVazio); setFormDetalhes(formDetalhesVazio);
    setVoucher(null); setMostrarManual(false); setErro(""); setPreenchidoComIA(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removerExperiencia = (id: number) => {
    onExperienciasChange(experiencias.filter((e) => e.id !== id));
    setExperienciaParaExcluir(null);
  };

  const abrirFormManual = () => {
    setMostrarManual(true); setResultados([]); setSelecionado(null); setErro(""); setBuscou(false);
    setManualMinimizado(false);
    setTimeout(() => formManualRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  };

  function editarExperiencia(exp: Experiencia) {
    setEditandoId(exp.id);
    setBuscaMinimizado(true);
    setVouchersMinimizado(documentos.length > 0);
    setMostrarManual(true);
    setManualMinimizado(false);
    setSelecionado(null);
    setResultados([]);
    setBuscou(false);
    setErro("");

    setFormManual({
      nome: exp.nome,
      local: exp.local,
      endereco: exp.endereco,
      descricao: exp.descricao,
      observacoes: exp.observacoes,
      operador: exp.operador,
      nomeGuia: exp.nomeGuia,
      nReserva: exp.nReserva,
      pontoEncontro: exp.pontoEncontro,
      telefoneOperador: exp.telefoneOperador,
      linkIngresso: exp.linkIngresso,
      urlMaps: exp.urlMaps,
      politicaCancelamento: exp.politicaCancelamento,
    });

    setFormDetalhes({
      data: exp.data,
      horario: exp.horario,
      duracao: exp.duracao,
      qtdPessoas: exp.qtdPessoas,
      preco: exp.preco,
      tipo: exp.tipo,
      inclui: exp.inclui,
    });

    setVoucher(exp.voucher ? { base64: exp.voucher, tipo: exp.voucherTipo || "pdf", nome: exp.voucherNome } : null);

    setTimeout(() => formManualRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }

  // ─── helpers de renderização ─────────────────────────────────────────────
  const campoTexto = (
    label: string, placeholder: string,
    value: string, onChange: (v: string) => void,
    span2 = false, required = false
  ) => (
    <div className={span2 ? "sm:col-span-2" : ""}>
      <Label className="text-xs">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</Label>
      <Input placeholder={placeholder} value={value}
        onChange={(e) => onChange(e.target.value)} className={`mt-1 ${!value ? 'bg-yellow-50' : 'bg-white'}`} />
    </div>
  );

  const campoTextArea = (
    label: string, placeholder: string,
    value: string, onChange: (v: string) => void,
    rows = 2
  ) => (
    <div className="sm:col-span-2">
      <Label className="text-xs">{label}</Label>
      <textarea value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} rows={rows}
        className={`mt-1 w-full rounded-md border border-input px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring resize-none ${!value ? 'bg-yellow-50' : 'bg-white'}`} />
    </div>
  );

  const hasRelatorio = documentos.some((d) => d.analise && d.analise.trim());

  const formatPriceLevel = (value: unknown): string => {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
      const priceMap: Record<number, string> = {
        0: 'Gratis',
        1: 'Barato',
        2: 'Moderado',
        3: 'Caro',
        4: 'Muito caro',
      };
      return priceMap[Math.round(numeric)] || '';
    }

    if (typeof value === 'string') {
      return value.trim();
    }

    return '';
  };

  const sortByNome = <T extends { nome?: string | null }>(items: T[]): T[] => (
    [...items].sort((a, b) => (
      String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR", {
        sensitivity: "base",
        numeric: true,
      })
    ))
  );

  const chavesExperienciasAdicionadas = new Set(
    experiencias.map((exp) => chaveComparacaoExperiencia(exp))
  );

  const resultadosRender = sortByNome(
    filtrarResultadosNaoGenericos(resultados).filter(
      (item) => !chavesExperienciasAdicionadas.has(chaveComparacaoExperiencia(item))
    )
  );
  const experienciasOrdenadas = sortByNome(experiencias);
  const itensPorPagina = 10;
  const totalPaginasResultados = Math.max(1, Math.ceil(resultadosRender.length / itensPorPagina));
  const inicioPaginaResultados = (paginaResultados - 1) * itensPorPagina;
  const resultadosPagina = resultadosRender.slice(inicioPaginaResultados, inicioPaginaResultados + itensPorPagina);
  const resultadoSelecionadoChave = selecionado
    ? `${String(selecionado?.placeId || "")}-${String(selecionado?.nome || "").trim()}`
    : "";

  useEffect(() => {
    if (paginaResultados > totalPaginasResultados) {
      setPaginaResultados(totalPaginasResultados);
    }
  }, [paginaResultados, totalPaginasResultados]);

  return (
    <div className="flex flex-col space-y-4">
      {/* ── Busca ─────────────────────────────────────────────────────────── */}
      <Card className="order-[-1] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h4 className="font-semibold text-gray-900">
            <Sparkles className="w-4 h-4 inline-block mr-2 text-indigo-500" />
            Buscar Experiências / Atrações
          </h4>
          <Button type="button" variant="ghost" size="sm"
            onClick={() => setBuscaMinimizado((p) => !p)}
            className="gap-2 text-gray-600 hover:text-gray-900">
            {buscaMinimizado ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
        </div>
        {!buscaMinimizado && (
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Local / Cidade / Atração</Label>
              <div className="flex gap-2 mt-1">
                <Input placeholder="Ex: Paris, Nova York, Disney..."
                  value={busca} onChange={(e) => setBusca(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && buscarExperiencia()}
                  className="flex-1" />
                <button
                  onClick={buscarExperiencia} disabled={carregando}
                  className="inline-flex items-center gap-2 px-4 h-9 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>
            {erro && <p className="text-xs text-red-500">{erro}</p>}
            {avisoTemporario && <p className="text-xs text-amber-600">{avisoTemporario}</p>}
          </div>
        )}
      </Card>

      {/* ── Vouchers / IA ─────────────────────────────────────────────────── */}
      <Card className="order-[-2] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h4 className="flex items-center gap-2 font-semibold text-gray-900">
            <Package2 className="h-4 w-4 text-indigo-500" />
            Vouchers / Ingressos
          </h4>
          <Button type="button" variant="ghost" size="sm"
            onClick={() => setVouchersMinimizado((p) => !p)}
            className="gap-2 text-gray-600 hover:text-gray-900">
            {vouchersMinimizado ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
        </div>

        {!vouchersMinimizado && (
          <>
            <div className="space-y-3 mb-4">
              <div onClick={() => docFileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors bg-white">
                <Upload className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                <p className="text-xs text-gray-500">Clique para anexar arquivos</p>
                <p className="text-xs text-gray-400 mt-0.5">PDF, ZIP, JPG, PNG, etc.</p>
              </div>
              <input ref={docFileInputRef} type="file" multiple
                onChange={handleDocUpload} className="hidden" />

              {documentos.length > 0 ? (
                <div className="space-y-1.5">
                  {documentos.map((doc) => (
                    <div key={doc.id}
                      className="rounded-md border border-gray-200 bg-white px-2.5 py-2 text-xs">
                      <div className="flex items-center justify-between">
                        <a href={doc.arquivo} download={doc.nome}
                          className="flex items-center gap-2 truncate text-indigo-600 hover:text-indigo-700">
                          <FileText className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">{doc.nome}</span>
                        </a>
                        <button type="button" onClick={() => removerDocumento(doc.id)}
                          className="ml-2 rounded p-1 text-red-500 hover:bg-red-50">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {doc.analise && (
                        <div className="mt-2 rounded-md border border-indigo-200 bg-indigo-50 text-xs text-indigo-800">
                          <div className="flex items-center justify-between gap-2 p-2">
                            <span className="font-medium">Relatório do arquivo</span>
                            <Button type="button" variant="ghost" size="sm"
                              onClick={() => setRelatoriosExpandidos((prev) => {
                                const next = new Set(prev);
                                next.has(doc.id) ? next.delete(doc.id) : next.add(doc.id);
                                return next;
                              })}
                              className="h-6 gap-1 px-2 text-indigo-700 hover:bg-indigo-100">
                              {relatoriosExpandidos.has(doc.id)
                                ? <ChevronUp className="h-3.5 w-3.5" />
                                : <ChevronDown className="h-3.5 w-3.5" />}
                            </Button>
                          </div>
                          {relatoriosExpandidos.has(doc.id) && (
                            <div className="whitespace-pre-wrap border-t border-indigo-200 px-2 pb-2 pt-2">
                              {doc.analise}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm"
                onClick={analisarDocumentosComIA}
                disabled={analisandoIA || documentos.length === 0}
                className="gap-2 border-indigo-300 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700">
                <Sparkles className={`w-4 h-4 ${analisandoIA ? "animate-spin" : ""}`} />
                {analisandoIA ? "Analisando..." : "Analisar com IA"}
              </Button>
              {!ocultarSelecaoIA && (
                <select value={provedorIA}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (["automatico","openai","groq","gemini","wonderful"].includes(v))
                      setProvedorIA(v as typeof provedorIA);
                  }}
                  disabled={analisandoIA}
                  className="h-9 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:border-ring">
                  <option value="automatico">Automático</option>
                  <option value="groq">Groq</option>
                  <option value="openai">OpenAI</option>
                  <option value="gemini">Gemini</option>
                  <option value="wonderful">Wonderful</option>
                </select>
              )}

              {hasRelatorio && (
                <Button type="button" variant="outline" size="sm"
                  onClick={preencherFormComRelatorio}
                  className="gap-2 border-green-300 text-green-700 hover:bg-green-50">
                  <Sparkles className="w-4 h-4" />
                  Preencher formulário com IA
                </Button>
              )}
            </div>

            {logAnalise.length > 0 && (
              <div className="mt-3 rounded-md border border-gray-200 bg-gray-50 p-2 text-xs text-gray-600 max-h-28 overflow-y-auto space-y-0.5">
                {logAnalise.map((l, i) => <p key={i}>{l}</p>)}
              </div>
            )}
          </>
        )}
      </Card>

      {/* ── Resultados da busca ──────────────────────────────────────────── */}
      {resultadosRender.length > 0 && (
        <Card className="p-4 bg-blue-50 border border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-semibold text-gray-900">
              <Globe className="w-4 h-4 inline-block mr-1 text-blue-500" />
              Experiências Encontradas ({resultadosRender.length})
              {avisoTemporario && (
                <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                  IA
                </span>
              )}
            </h4>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {resultadosPagina.map((exp, idx) => {
              const chaveAtual = `${String(exp?.placeId || "")}-${String(exp?.nome || "").trim()}`;
              const selecionadoNaLista = resultadoSelecionadoChave !== "" && chaveAtual === resultadoSelecionadoChave;
              return (
              <div
                key={exp.placeId || idx}
                role="button"
                tabIndex={0}
                onClick={() => abrirDetalhes(exp)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    abrirDetalhes(exp);
                  }
                }}
                className={`w-full text-left p-3 border rounded-lg transition-all cursor-pointer ${
                  selecionadoNaLista
                    ? "bg-white border-indigo-500 ring-2 ring-indigo-200"
                    : "hover:bg-white hover:border-blue-500"
                }`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <p className="font-medium text-gray-900 truncate">{exp.nome}</p>
                    </div>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{exp.endereco || "Endereço não informado"}</span>
                    </p>
                    {exp.urlMaps && (
                      <p className="mt-1 text-xs text-blue-600">
                        <a href={exp.urlMaps} target="_blank" rel="noopener noreferrer">
                          Abrir no Google Maps
                        </a>
                      </p>
                    )}
                  </div>
                  <div className="ml-3 flex-shrink-0 flex min-w-[44px] flex-col items-center justify-center gap-1 text-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        adicionarExperienciaRapida(exp);
                      }}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-white hover:bg-green-700"
                      title="Adicionar experiência"
                    >
                      <CirclePlus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
          {totalPaginasResultados > 1 && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPaginaResultados((prev) => Math.max(1, prev - 1))}
                disabled={paginaResultados === 1}
              >
                Anterior
              </Button>
              <span className="text-xs text-gray-600">
                Página {paginaResultados} de {totalPaginasResultados}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPaginaResultados((prev) => Math.min(totalPaginasResultados, prev + 1))}
                disabled={paginaResultados === totalPaginasResultados}
              >
                Próxima
              </Button>
            </div>
          )}
          <div className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={buscarProximaPaginaComNovasPesquisas}
              disabled={carregando}
              className="w-full"
            >
              Proxima pagina com novas pesquisas
            </Button>
          </div>
          <div className="mt-3 pt-3 border-t">
            <Button variant="ghost" size="sm"
              onClick={abrirFormManual}
              className="text-xs text-indigo-600 w-full">
              Não encontrou o ideal? <strong className="ml-1">Adicionar manualmente</strong>
            </Button>
          </div>
        </Card>
      )}

      {/* ── Sem resultados ───────────────────────────────────────────────── */}
      {buscou && resultadosRender.length === 0 && !mostrarManual && (
        <Card className="p-6 text-center">
          <Sparkles className="w-10 h-10 mx-auto mb-2 text-gray-300" />
          <p className="text-sm text-gray-500 mb-3">Nenhuma experiência encontrada para "{busca}".</p>
          <Button onClick={abrirFormManual} className="gap-2">
            <Plus className="w-4 h-4" /> Adicionar Manualmente
          </Button>
        </Card>
      )}

      {/* ── Detalhes do selecionado (busca) ──────────────────────────────── */}
      {selecionado && (
        <Card className="p-4 bg-green-50 border border-green-200">
          <h4 className="font-semibold text-gray-900 mb-3">
            <Sparkles className="w-4 h-4 inline-block mr-1" /> {selecionado.nome}
          </h4>
          <div className="bg-white p-3 rounded mb-3 text-sm">
            <p className="font-medium text-gray-900">{selecionado.local}</p>
            <p className="text-xs text-gray-500">{selecionado.endereco || "Endereço não informado"}</p>
            {Number(selecionado.classificacao) > 0 && (
              <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded mt-2 inline-block">
                <Star className="w-3 h-3 inline-block mr-0.5" />{Number(selecionado.classificacao).toFixed(1)}
              </span>
            )}
            {formatPriceLevel(selecionado.priceLevel) && (
              <p className="text-xs text-emerald-700 mt-2">Faixa de preço: {formatPriceLevel(selecionado.priceLevel)}</p>
            )}
            {selecionado.urlMaps && (
              <p className="mt-1 text-xs text-blue-600">
                <a href={selecionado.urlMaps} target="_blank" rel="noopener noreferrer">
                  Abrir no Google Maps
                </a>
              </p>
            )}
            {selecionado.descricao && <p className="text-xs text-gray-500 mt-2">{selecionado.descricao}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <Label className="text-xs">Tipo de Experiência</Label>
              <select value={formDetalhes.tipo}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, tipo: e.target.value })}
                className="mt-1 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm">
                <option value="">Selecione o tipo</option>
                {tiposExperiencia.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-xs">Data</Label>
              <Input type="date" value={formDetalhes.data}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, data: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Horário</Label>
              <Input type="time" value={formDetalhes.horario}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, horario: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Duração</Label>
              <Input placeholder="Ex: 2h, 4h, Dia inteiro" value={formDetalhes.duracao}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, duracao: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Nº de Pessoas</Label>
              <Input type="number" min="1" value={formDetalhes.qtdPessoas}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, qtdPessoas: parseInt(e.target.value) || "" })} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs">Preço (R$)</Label>
              <Input type="number" min="0" step="0.01" placeholder="0,00"
                value={formDetalhes.preco || ""}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, preco: parseFloat(e.target.value) || 0 })} className="mt-1" />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-xs">Inclui</Label>
              <Input placeholder="Ex: Ingresso, transporte, guia..."
                value={formDetalhes.inclui}
                onChange={(e) => setFormDetalhes({ ...formDetalhes, inclui: e.target.value })} className="mt-1" />
            </div>
          </div>
          {/* Voucher */}
          <div className="mb-3">
            <Label className="text-xs">Voucher / Ingresso (PDF ou Imagem)</Label>
            <div className="mt-1">
              {voucher ? (
                <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <FileText className="w-8 h-8 text-red-500 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{voucher.nome}</p>
                    <p className="text-xs text-gray-500">{voucher.tipo === "pdf" ? "Documento PDF" : "Imagem"}</p>
                  </div>
                  <button onClick={removerVoucher} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors">
                  <Upload className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                  <p className="text-xs text-gray-500">Clique para anexar arquivos</p>
                  <p className="text-xs text-gray-400 mt-0.5">PDF ou imagem (JPG, PNG)</p>
                </div>
              )}
              <input ref={fileInputRef} type="file" onChange={handleFileUpload} className="hidden" />
            </div>
          </div>
          {erro && selecionado && <p className="text-xs text-red-500 mb-3">{erro}</p>}
          <div className="flex gap-2">
            <Button onClick={adicionarExperiencia} className="flex-1 gap-2 bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4" /> Adicionar Experiência
            </Button>
            <Button onClick={() => setSelecionado(null)} variant="outline" className="flex-1">Cancelar</Button>
          </div>
        </Card>
      )}

      {/* ── Formulário Manual ─────────────────────────────────────────────── */}
      {mostrarManual && !selecionado && (
        <Card ref={formManualRef} className="p-4 border-2 border-dashed border-indigo-300 bg-indigo-50/50">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold text-gray-900">
              <Sparkles className="w-4 h-4 inline-block mr-1 text-indigo-500" />
              Adicionar Experiência Manualmente
            </h4>
            <div className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="sm"
                onClick={() => setManualMinimizado((p) => !p)}
                className="gap-2 text-gray-600 hover:text-gray-900">
                {manualMinimizado ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </Button>
              <button onClick={() => { setMostrarManual(false); setBuscou(false); setPreenchidoComIA(false); setEditandoId(null); }}
                className="p-1 text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!manualMinimizado && (
            <>
              {preenchidoComIA && (
                <div className="mb-3 flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
                  <Sparkles className="w-3.5 h-3.5 flex-shrink-0" />
                  Campos preenchidos automaticamente com o relatório da IA. Revise antes de adicionar.
                </div>
              )}

              {/* ── Identificação ── */}
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 mt-1">Identificação</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {campoTexto("Nome da Experiência", "Ex: Tour pelo Louvre",
                  formManual.nome, (v) => setFormManual({ ...formManual, nome: v }), false, true)}
                {campoTexto("Local / Cidade", "Ex: Paris, França",
                  formManual.local, (v) => setFormManual({ ...formManual, local: v }), false)}
                {campoTexto("Endereço / Ponto de Encontro", "Ex: Museu do Louvre, Paris",
                  formManual.endereco, (v) => setFormManual({ ...formManual, endereco: v }), true)}
                {campoTexto("Ponto de Encontro (detalhe)", "Ex: Entrada principal, portão A",
                  formManual.pontoEncontro, (v) => setFormManual({ ...formManual, pontoEncontro: v }), true)}
              </div>

              {/* ── Tipo e datas ── */}
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Data e Horário</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <Label className="text-xs">Tipo de Experiência</Label>
                  <select value={formDetalhes.tipo}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, tipo: e.target.value })}
                    className={`mt-1 w-full rounded-md border border-input px-3 py-2 text-sm ${!formDetalhes.tipo ? 'bg-yellow-50' : 'bg-white'}`}>
                    <option value="">Selecione o tipo</option>
                    {tiposExperiencia.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Data</Label>
                  <Input type="date" value={formDetalhes.data}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, data: e.target.value })} className={`mt-1 ${!formDetalhes.data ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs">Horário</Label>
                  <Input type="time" value={formDetalhes.horario}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, horario: e.target.value })} className={`mt-1 ${!formDetalhes.horario ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs">Duração</Label>
                  <Input placeholder="Ex: 2h, 4h, Dia inteiro" value={formDetalhes.duracao}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, duracao: e.target.value })} className={`mt-1 ${!formDetalhes.duracao ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs">Nº de Pessoas</Label>
                  <Input type="number" min="1" value={formDetalhes.qtdPessoas}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, qtdPessoas: parseInt(e.target.value) || "" })} className={`mt-1 ${!formDetalhes.qtdPessoas ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs">Preço (R$)</Label>
                  <Input type="number" min="0" step="0.01" placeholder="0,00"
                    value={formDetalhes.preco || ""}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, preco: parseFloat(e.target.value) || 0 })} className={`mt-1 ${!formDetalhes.preco ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs">Inclui</Label>
                  <Input placeholder="Ex: Ingresso, transporte, guia, alimentação..."
                    value={formDetalhes.inclui}
                    onChange={(e) => setFormDetalhes({ ...formDetalhes, inclui: e.target.value })} className={`mt-1 ${!formDetalhes.inclui ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
              </div>

              {/* ── Operador / Reserva ── */}
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Operador / Reserva</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                <div>
                  <Label className="text-xs"><User className="w-3 h-3 inline-block mr-0.5" />Operador / Fornecedor</Label>
                  <Input placeholder="Ex: GetYourGuide, Civitatis, agência local..."
                    value={formManual.operador}
                    onChange={(e) => setFormManual({ ...formManual, operador: e.target.value })} className={`mt-1 ${!formManual.operador ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs">Nº de Reserva / Código</Label>
                  <Input placeholder="Ex: REF-123456"
                    value={formManual.nReserva}
                    onChange={(e) => setFormManual({ ...formManual, nReserva: e.target.value })} className={`mt-1 ${!formManual.nReserva ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs"><User className="w-3 h-3 inline-block mr-0.5" />Nome do Guia</Label>
                  <Input placeholder="Ex: João Silva"
                    value={formManual.nomeGuia}
                    onChange={(e) => setFormManual({ ...formManual, nomeGuia: e.target.value })} className={`mt-1 ${!formManual.nomeGuia ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div>
                  <Label className="text-xs"><Phone className="w-3 h-3 inline-block mr-0.5" />Telefone / WhatsApp</Label>
                  <Input placeholder="Ex: +55 11 99999-9999"
                    value={formManual.telefoneOperador}
                    onChange={(e) => setFormManual({ ...formManual, telefoneOperador: e.target.value })} className={`mt-1 ${!formManual.telefoneOperador ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs"><Link2 className="w-3 h-3 inline-block mr-0.5" />Link do Ingresso / Voucher</Label>
                  <Input placeholder="https://..."
                    value={formManual.linkIngresso}
                    onChange={(e) => setFormManual({ ...formManual, linkIngresso: e.target.value })} className={`mt-1 ${!formManual.linkIngresso ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs"><MapPin className="w-3 h-3 inline-block mr-0.5" />Link do Google Maps</Label>
                  <Input placeholder="https://..."
                    value={formManual.urlMaps}
                    onChange={(e) => setFormManual({ ...formManual, urlMaps: e.target.value })} className={`mt-1 ${!formManual.urlMaps ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
              </div>

              {/* ── Descrição e Observações ── */}
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Informações Adicionais</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {campoTextArea("Descrição", "Descreva a experiência, o que esperar, etc.",
                  formManual.descricao, (v) => setFormManual({ ...formManual, descricao: v }))}
                {campoTextArea("Observações", "O que levar, restrições, idioma do guia, etc.",
                  formManual.observacoes, (v) => setFormManual({ ...formManual, observacoes: v }))}
                <div className="sm:col-span-2">
                  <Label className="text-xs"><AlertCircle className="w-3 h-3 inline-block mr-0.5" />Política de Cancelamento</Label>
                  <textarea value={formManual.politicaCancelamento}
                    onChange={(e) => setFormManual({ ...formManual, politicaCancelamento: e.target.value })}
                    placeholder="Ex: Cancelamento gratuito até 24h antes. Após esse prazo, não há reembolso."
                    rows={3}
                    className={`mt-1 w-full rounded-md border border-input px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-ring resize-none ${!formManual.politicaCancelamento ? 'bg-yellow-50' : 'bg-white'}`} />
                </div>
              </div>

              {/* ── Voucher single-file ── */}
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Voucher / Comprovante</p>
              <div className="mb-4">
                {voucher ? (
                  <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <FileText className="w-8 h-8 text-red-500 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{voucher.nome}</p>
                      <p className="text-xs text-gray-500">{voucher.tipo === "pdf" ? "Documento PDF" : "Imagem"}</p>
                    </div>
                    <button onClick={removerVoucher} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50 transition-colors">
                    <Upload className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                    <p className="text-xs text-gray-500">Clique para anexar arquivos</p>
                    <p className="text-xs text-gray-400 mt-0.5">PDF ou imagem (JPG, PNG)</p>
                  </div>
                )}
                <input ref={fileInputRef} type="file" onChange={handleFileUpload} className="hidden" />
              </div>

              {erro && mostrarManual && <p className="text-xs text-red-500 mb-3">{erro}</p>}
              <div className="flex gap-2">
                <Button onClick={adicionarExperienciaManual}
                  className="flex-1 gap-2 bg-indigo-600 hover:bg-indigo-700">
                  <Plus className="w-4 h-4" /> Adicionar Experiência
                </Button>
                <Button onClick={() => { setMostrarManual(false); setBuscou(false); setPreenchidoComIA(false); setEditandoId(null); }}
                  variant="outline" className="flex-1">
                  Cancelar
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* ── Lista de Experiências ────────────────────────────────────────── */}
      {experiencias.length > 0 && (
        <Card className="p-4">
          <h4 className="font-semibold text-gray-900 mb-3">
            <Sparkles className="w-4 h-4 inline-block mr-1 text-green-500" />
            Experiências Adicionadas ({experiencias.length})
          </h4>
          <div className="space-y-2">
            {experienciasOrdenadas.map((exp) => (
              <div key={exp.id}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-gray-900 text-sm">{exp.nome}</span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{exp.local}</span>
                    {exp.tipo && <span className="text-xs bg-pink-100 text-pink-700 px-2 py-0.5 rounded">{exp.tipo}</span>}
                    {exp.operador && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">{exp.operador}</span>}
                  </div>

                  <p className="text-xs text-gray-600 mt-1">
                    <Calendar className="w-3 h-3 inline-block mr-0.5" />
                    {exp.data}{exp.horario && <> às {exp.horario}</>}
                    {exp.duracao && <> • {exp.duracao}</>}
                    {exp.qtdPessoas > 0 && <>{" • "}{exp.qtdPessoas} pessoa{exp.qtdPessoas !== 1 ? "s" : ""}</>}
                  </p>

                  {exp.pontoEncontro && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      <MapPin className="w-3 h-3 inline-block mr-0.5" />
                      {exp.pontoEncontro}
                    </p>
                  )}

                  {exp.preco > 0 && (
                    <p className="text-xs font-semibold text-indigo-600 mt-0.5">
                      <DollarSign className="w-3 h-3 inline-block" />
                      R$ {exp.preco.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  )}

                  {exp.nReserva && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      <Info className="w-3 h-3 inline-block mr-0.5" />Reserva: {exp.nReserva}
                    </p>
                  )}
                  {exp.nomeGuia && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      <User className="w-3 h-3 inline-block mr-0.5" />Guia: {exp.nomeGuia}
                    </p>
                  )}
                  {exp.telefoneOperador && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      <Phone className="w-3 h-3 inline-block mr-0.5" />{exp.telefoneOperador}
                    </p>
                  )}
                  {exp.inclui && <p className="text-xs text-gray-500 mt-0.5">Inclui: {exp.inclui}</p>}
                  {exp.descricao && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{exp.descricao}</p>}
                  {exp.linkIngresso && (
                    <a href={exp.linkIngresso} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-indigo-600 hover:underline mt-0.5 block truncate">
                      <Link2 className="w-3 h-3 inline-block mr-0.5" />{exp.linkIngresso}
                    </a>
                  )}
                  {exp.urlMaps && (
                    <a href={exp.urlMaps} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline mt-0.5 block truncate">
                      <MapPin className="w-3 h-3 inline-block mr-0.5" />Ver no Google Maps
                    </a>
                  )}
                  {exp.politicaCancelamento && (
                    <p className="text-xs text-orange-600 mt-0.5 line-clamp-2">
                      <AlertCircle className="w-3 h-3 inline-block mr-0.5" />{exp.politicaCancelamento}
                    </p>
                  )}
                  {exp.voucher && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <FileText className="w-3.5 h-3.5 text-red-500" />
                      <span className="text-xs text-gray-500 truncate max-w-[200px]">{exp.voucherNome}</span>
                      <button onClick={() => {
                        if (!exp.voucher) return;
                        if (exp.voucherTipo === "pdf") {
                          void abrirVoucherPdf(exp.voucher);
                          return;
                        }
                        const win = window.open("");
                        win?.document.write(
                          `<img src="${exp.voucher}" alt="Voucher anexado" style="max-width:100%;max-height:100vh;display:block;margin:auto;" />`
                        );
                      }} className="text-xs text-indigo-600 hover:text-indigo-800 underline">
                        Visualizar
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                  <button
                    onClick={() => editarExperiencia(exp)}
                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="Editar experiência"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <AlertDialog open={experienciaParaExcluir === exp.id} onOpenChange={(open) => !open && setExperienciaParaExcluir(null)}>
                    <AlertDialogTrigger asChild>
                      <button
                        onClick={() => setExperienciaParaExcluir(exp.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                        <AlertDialogDescription>
                          Deseja realmente excluir a experiência "{exp.nome || "Sem nome"}"? Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => removerExperiencia(exp.id)} className="bg-red-600 hover:bg-red-700">
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
          </div>
          {mostrarTotal && (
            <div className="mt-3 pt-3 border-t">
              <p className="text-sm font-semibold text-gray-900">
                Total Experiências: R${" "}
                {experiencias.reduce((s, e) => s + (e.preco || 0), 0)
                  .toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          )}
        </Card>
      )}

      {experiencias.length === 0 && !mostrarManual && !selecionado && !carregando && (
        <div className="text-center py-8 text-gray-500 text-sm">
          Nenhuma experiência adicionada. Busque acima ou adicione manualmente.
        </div>
      )}

      <AlertDialog open={carregando} onOpenChange={() => {}}>
        <AlertDialogContent className="sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center justify-center gap-2 text-center">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              Buscando Experiencias...
            </AlertDialogTitle>
          </AlertDialogHeader>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
