import { useState } from "react";
import { Card } from "./ui/card";
import { Bot, MessageSquarePlus, PanelLeftClose, Send } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { enviarMensagemIAConversacional } from "../data/aiChatApi";
import { categoricalIntents, type CategoricalIntent } from "../config/aiIntents";
import { listarLeads } from "../data/leadsApi";
import { atualizarOrcamento, buscarOrcamentoPorNumero, listarOrcamentos, type StatusOrc, type StatusViagem } from "../data/orcamentosApi";
import { listarClientes } from "../data/clientesApi";
import { listarFornecedores } from "../data/fornecedoresApi";
import { listarProdutos } from "../data/produtosApi";
import { listarTarefas } from "../data/tarefasApi";
import { listarFuncionarios } from "../data/funcionariosApi";

interface AIChatProps {
  setAiChatOpen: (open: boolean) => void;
  isMobile?: boolean;
}

type ChatMessage = {
  sender: "ai" | "user";
  text: string;
  includeInContext?: boolean;
};

type TravelContextDraft = {
  destination: string;
  period: string;
  travelers: string;
  budget: string;
};

type QuickQuestion = {
  key: keyof TravelContextDraft;
  label: string;
  options: string[];
};

type StartMenuStep = "main" | "consultas" | "conversation_topic" | "destination" | "hidden";
type ConsultaOption = "Leads" | "Roteiros" | "Vendas" | "Cadastros";
type ConsultaChoice = { label: string; prompt: string; source: ConsultaOption };
type ConsultaResult = { message: string; choices: ConsultaChoice[] };
type SelectedCadastroAction = { link: string; label: string };
type SelectedRoteiro = {
  id: number;
  numero: string;
  cliente: string;
  status: StatusOrc;
  statusViagem?: StatusViagem;
  linkRelative: string;
  linkAbsolute: string;
};
type ConversationTopic = "Viagens" | "Roteiros" | "Dúvidas" | "Outros";
type DestinationOption = { value: string; group: "País" | "Estado" | "Cidade" | "Roteiros" };

const roteiroStatusOptions: StatusOrc[] = ["Rascunho", "Enviado", "Aprovado", "Rejeitado", "Cancelado"];
const roteiroStatusViagemOptions: StatusViagem[] = ["Não Iniciada", "Em Andamento", "Finalizada"];

const destinationBaseOptions: DestinationOption[] = [
  { value: "Estados Unidos", group: "País" },
  { value: "Paraguai", group: "País" },
  { value: "Argentina", group: "País" },
  { value: "Chile", group: "País" },
  { value: "Brasil", group: "País" },
  { value: "Paraná", group: "Estado" },
  { value: "São Paulo", group: "Estado" },
  { value: "Rio de Janeiro", group: "Estado" },
  { value: "Paraíba", group: "Estado" },
  { value: "Foz do Iguaçu", group: "Cidade" },
  { value: "São Paulo", group: "Cidade" },
  { value: "Rio de Janeiro", group: "Cidade" },
  { value: "João Pessoa", group: "Cidade" },
];

const conversationTopics: ConversationTopic[] = ["Viagens", "Roteiros", "Dúvidas", "Outros"];

const quickQuestionLabelByKey: Record<keyof TravelContextDraft, string> = {
  destination: "Destino",
  period: "Período",
  travelers: "Viajantes",
  budget: "Orçamento",
};

const initialMessages: ChatMessage[] = [
  {
    sender: "ai",
    text: "Olá! Sou seu Agente de Viagens 321Go",
    includeInContext: false,
  },
];

const initialQuickContext: TravelContextDraft = {
  destination: "",
  period: "",
  travelers: "",
  budget: "",
};

const quickQuestions: QuickQuestion[] = [
  {
    key: "destination",
    label: "Destino",
    options: ["Estados Unidos", "Paraguai", "Argentina", "Chile"],
  },
  {
    key: "period",
    label: "Período",
    options: ["Esta semana", "Próxima semana", "Uma semana"],
  },
  {
    key: "travelers",
    label: "Viajantes",
    options: ["Casal", "Família", "Sozinho"],
  },
  {
    key: "budget",
    label: "Orçamento",
    options: ["Econômica", "Intermediária", "Premium"],
  },
];

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function extractTravelFieldsFromAiReply(text: string): Array<keyof TravelContextDraft> {
  const normalized = normalizeText(text);

  const fields: Array<keyof TravelContextDraft> = [];

  if (/\bdestino\b/.test(normalized)) {
    fields.push("destination");
  }
  if (/\bperiodo\b|\bdatas?\b|\bdias?\b/.test(normalized)) {
    fields.push("period");
  }
  if (/\bviajantes\b|\bpessoas\b|\bcasal\b|\bfamilia\b|\bgrupo\b|\bsozinho\b/.test(normalized)) {
    fields.push("travelers");
  }
  if (/\borcamento\b|\beconomica\b|\bintermediaria\b|\bpremium\b/.test(normalized)) {
    fields.push("budget");
  }

  return fields;
}

function extractTravelDestinationFromText(text: string): string | null {
  const normalized = normalizeText(text);

  if (/\b(estados unidos|eua|usa)\b/.test(normalized)) {
    return "Estados Unidos (EUA)";
  }

  const destinationMatch = text.match(/\b(?:para|pra|em|ir para|viajar para)\s+([^,.!?\n]+)/i);
  if (!destinationMatch?.[1]) {
    return null;
  }

  return destinationMatch[1].trim();
}

function buildContextualOptions(question: QuickQuestion, destinationHint: string | null): string[] {
  if (question.key !== "destination") {
    return question.options;
  }

  if (!destinationHint) {
    return question.options;
  }

  const normalizedHint = normalizeText(destinationHint);
  if (/\b(estados unidos|eua|usa)\b/.test(normalizedHint)) {
    return ["Estados Unidos", "Nova York", "Orlando", "Miami"];
  }

  const normalizedSet = new Set<string>();
  const merged: string[] = [];

  [destinationHint, ...question.options].forEach((value) => {
    const key = normalizeText(value);
    if (!normalizedSet.has(key)) {
      normalizedSet.add(key);
      merged.push(value);
    }
  });

  return merged;
}

function detectCategoricalIntent(text: string): CategoricalIntent | undefined {
  const normalized = normalizeText(text);

  return categoricalIntents.find((intent) => {
    const hasRequiredTerms = intent.requiredTerms.every((term) => normalized.includes(term));
    return hasRequiredTerms && intent.triggerPattern.test(normalized);
  });
}

export default function AIChat({ setAiChatOpen, isMobile = false }: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [quickContext, setQuickContext] = useState<TravelContextDraft>(initialQuickContext);
  const [startMenuStep, setStartMenuStep] = useState<StartMenuStep>("main");
  const [dismissedContextualPromptIndex, setDismissedContextualPromptIndex] = useState<number | null>(null);
  const [consultaChoices, setConsultaChoices] = useState<ConsultaChoice[]>([]);
  const [consultaChoicesTitle, setConsultaChoicesTitle] = useState("");
  const [selectedCadastroAction, setSelectedCadastroAction] = useState<SelectedCadastroAction | null>(null);
  const [selectedRoteiro, setSelectedRoteiro] = useState<SelectedRoteiro | null>(null);
  const [isRoteiroConsultaFlow, setIsRoteiroConsultaFlow] = useState(false);
  const [statusPickerMode, setStatusPickerMode] = useState<"comercial" | "viagem" | null>(null);
  const [selectedConversationTopic, setSelectedConversationTopic] = useState<ConversationTopic | null>(null);
  const [destinationInput, setDestinationInput] = useState("");
  const [destinationOptions, setDestinationOptions] = useState<DestinationOption[]>(destinationBaseOptions);
  const [isLoadingDestinations, setIsLoadingDestinations] = useState(false);

  const lastAiMessageIndex = [...messages].map((message, index) => ({ message, index })).reverse().find((entry) => entry.message.sender === "ai")?.index ?? -1;
  const lastAiMessage = lastAiMessageIndex >= 0 ? messages[lastAiMessageIndex] : null;
  const lastUserMessage = [...messages].reverse().find((message) => message.sender === "user") ?? null;
  const isLatestMessageFromAi = messages[messages.length - 1]?.sender === "ai";
  const contextualFieldKeys = lastAiMessage ? extractTravelFieldsFromAiReply(lastAiMessage.text) : [];
  const contextualDestinationHint = lastUserMessage ? extractTravelDestinationFromText(lastUserMessage.text) : null;
  const contextualQuestions = quickQuestions
    .filter((question) => contextualFieldKeys.includes(question.key))
    .map((question) => ({
      ...question,
      options: buildContextualOptions(question, contextualDestinationHint),
    }));
  const hasContextualQuestions = contextualQuestions.length > 0;
  const matchedCategoricalIntent = lastAiMessage ? detectCategoricalIntent(lastAiMessage.text) : undefined;
  const shouldShowCategoricalQuickReply =
    startMenuStep === "hidden" &&
    isLatestMessageFromAi &&
    !hasContextualQuestions &&
    !!matchedCategoricalIntent &&
    lastAiMessageIndex !== dismissedContextualPromptIndex;
  const shouldShowContextualQuickReply =
    startMenuStep === "hidden" &&
    !isRoteiroConsultaFlow &&
    isLatestMessageFromAi &&
    hasContextualQuestions &&
    lastAiMessageIndex !== dismissedContextualPromptIndex;

  const appendUserMessage = (text: string) => {
    setMessages((prev) => [...prev, { sender: "user", text }]);
  };

  const appendAiMessage = (text: string) => {
    setMessages((prev) => [...prev, { sender: "ai", text }]);
  };

  const formatBulletList = (title: string, lines: string[]) => {
    if (!lines.length) {
      return `${title}\nNenhum item cadastrado.`;
    }

    return `${title} (${lines.length})\n${lines.map((line) => `- ${line}`).join("\n")}`;
  };

  const buildRoteiroLinks = (numero: string) => {
    const linkRelative = `/roteiro/${numero}`;
    const linkAbsolute = typeof window !== "undefined" ? `${window.location.origin}${linkRelative}` : linkRelative;
    return { linkRelative, linkAbsolute };
  };

  const formatRoteiroDetalhes = (orcamento: Awaited<ReturnType<typeof buscarOrcamentoPorNumero>>, linkAbsolute: string) => {
    const itensCount = Array.isArray(orcamento.itens) ? orcamento.itens.length : 0;
    const passageirosCount = Array.isArray(orcamento.passageiros) ? orcamento.passageiros.length : 0;
    return [
      "Ficha do roteiro",
      `- Número: ${orcamento.numero}`,
      `- Cliente: ${orcamento.cliente}`,
      `- Destino: ${orcamento.destino || "Sem destino"}`,
      `- Status comercial: ${orcamento.status}`,
      `- Status da viagem: ${orcamento.statusViagem || "Não informado"}`,
      `- Agente: ${orcamento.agenteViagem || "Não informado"}`,
      `- Email: ${orcamento.email}`,
      `- Data de criação: ${orcamento.dataCriacao || "Não informada"}`,
      `- Data de validade: ${orcamento.dataValidade || "Não informada"}`,
      `- Passageiros: ${passageirosCount}`,
      `- Itens: ${itensCount}`,
      `- Forma de pagamento: ${orcamento.formaPagamento || "Não informada"}`,
      `- Link do roteiro: ${linkAbsolute}`,
    ].join("\n");
  };

  const formatVendaDetalhes = (orcamento: Awaited<ReturnType<typeof buscarOrcamentoPorNumero>>) => {
    const totalItens = (orcamento.itens || []).reduce((acc, item) => {
      const subtotal = (Number(item.valorUnitario) || 0) * (Number(item.quantidade) || 0);
      const desconto = Number(item.desconto) || 0;
      return acc + Math.max(subtotal - desconto, 0);
    }, 0);

    const resumoPath = `/financeiro/orcamentos/resumo/${orcamento.numero}`;
    const resumoLink = typeof window !== "undefined" ? `${window.location.origin}${resumoPath}` : resumoPath;

    return [
      "Ficha da venda",
      `- Número: ${orcamento.numero}`,
      `- Cliente: ${orcamento.cliente}`,
      `- Status comercial: ${orcamento.status}`,
      `- Forma de pagamento: ${orcamento.formaPagamento || "Não informada"}`,
      `- Parcelas: ${orcamento.parcelas ?? "Não informado"}`,
      `- Total estimado dos itens: R$ ${totalItens.toFixed(2)}`,
      `- Link da venda: ${resumoLink}`,
    ].join("\n");
  };

  const formatClienteDetalhes = (cliente: Awaited<ReturnType<typeof listarClientes>>[number], link: string) => {
    return [
      "Ficha do cliente",
      `- Nome: ${cliente.nomeCompleto}`,
      `- Email: ${cliente.email}`,
      `- Telefone: ${cliente.telefone}`,
      `- Cidade/UF: ${cliente.cidade}/${cliente.estado}`,
      `- Status: ${cliente.status}`,
      `- Link do cadastro: ${link}`,
    ].join("\n");
  };

  const normalizeDisplayValue = (value: unknown, fallback: string) => {
    const text = String(value ?? "").trim();
    if (!text || text.toLowerCase() === "null" || text.toLowerCase() === "undefined") {
      return fallback;
    }
    return text;
  };

  const formatFornecedorDetalhes = (fornecedor: Awaited<ReturnType<typeof listarFornecedores>>[number], link: string) => {
    return [
      "Ficha do fornecedor",
      `- Nome fantasia: ${normalizeDisplayValue(fornecedor.nomeFantasia, "Não informado")}`,
      `- Razão social: ${normalizeDisplayValue(fornecedor.razaoSocial, "Não informado")}`,
      `- CNPJ: ${normalizeDisplayValue(fornecedor.cnpj, "Não informado")}`,
      `- Categoria: ${normalizeDisplayValue(fornecedor.categoria, "Não informado")}`,
      `- Email: ${normalizeDisplayValue(fornecedor.email, "Não informado")}`,
      `- Status: ${normalizeDisplayValue(fornecedor.status, "Não informado")}`,
      `- Link do cadastro: ${link}`,
    ].join("\n");
  };

  const formatProdutoDetalhes = (produto: Awaited<ReturnType<typeof listarProdutos>>[number], link: string) => {
    return [
      "Ficha do produto",
      `- Nome: ${normalizeDisplayValue(produto.nome, "Não informado")}`,
      `- Código: ${normalizeDisplayValue(produto.codigo, "Não informado")}`,
      `- Categoria: ${normalizeDisplayValue(produto.categoria, "Não informado")}`,
      `- Preço: R$ ${Number(produto.preco || 0).toFixed(2)}`,
      `- Fornecedor: ${normalizeDisplayValue(produto.fornecedor, "Não informado")}`,
      `- Status: ${normalizeDisplayValue(produto.status, "Não informado")}`,
      `- Link do cadastro: ${link}`,
    ].join("\n");
  };

  const formatTarefaDetalhes = (tarefa: Awaited<ReturnType<typeof listarTarefas>>[number], link: string) => {
    return [
      "Ficha da tarefa",
      `- Título: ${normalizeDisplayValue(tarefa.titulo, "Não informado")}`,
      `- Responsável: ${normalizeDisplayValue(tarefa.responsavel, "Não informado")}`,
      `- Prioridade: ${normalizeDisplayValue(tarefa.prioridade, "Não informado")}`,
      `- Status: ${normalizeDisplayValue(tarefa.status, "Não informado")}`,
      `- Prazo: ${normalizeDisplayValue(tarefa.prazo, "Não informado")}`,
      `- Link do cadastro: ${link}`,
    ].join("\n");
  };

  const formatFuncionarioDetalhes = (funcionario: Awaited<ReturnType<typeof listarFuncionarios>>[number], link: string) => {
    return [
      "Ficha do funcionário",
      `- Nome: ${normalizeDisplayValue(funcionario.name, "Não informado")}`,
      `- Email: ${normalizeDisplayValue(funcionario.email, "Não informado")}`,
      `- Departamento: ${normalizeDisplayValue(funcionario.department, "Não informado")}`,
      `- Cargo: ${normalizeDisplayValue(funcionario.role, "Não informado")}`,
      `- Nível de acesso: ${normalizeDisplayValue(funcionario.accessLevel, "Não informado")}`,
      `- Status: ${normalizeDisplayValue(funcionario.status, "Não informado")}`,
      `- Link do cadastro: ${link}`,
    ].join("\n");
  };

  const resetChat = () => {
    setMessages(initialMessages);
    setInput("");
    setIsSending(false);
    setQuickContext(initialQuickContext);
    setStartMenuStep("main");
    setDismissedContextualPromptIndex(null);
    setConsultaChoices([]);
    setConsultaChoicesTitle("");
    setSelectedCadastroAction(null);
    setSelectedRoteiro(null);
    setIsRoteiroConsultaFlow(false);
    setStatusPickerMode(null);
    setSelectedConversationTopic(null);
    setDestinationInput("");
    setDestinationOptions(destinationBaseOptions);
    setIsLoadingDestinations(false);
  };

  const loadDestinationOptions = async () => {
    setIsLoadingDestinations(true);

    try {
      const orcamentos = await listarOrcamentos();
      const fromRoteiros: DestinationOption[] = orcamentos
        .map((item) => String(item.destino || "").trim())
        .filter((value) => value && !/^sem destino$/i.test(value))
        .map((value) => ({ value, group: "Roteiros" as const }));

      const merged = [...destinationBaseOptions, ...fromRoteiros];
      const uniqueMap = new Map<string, DestinationOption>();
      merged.forEach((option) => {
        const key = option.value.toLowerCase();
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, option);
        }
      });

      setDestinationOptions(Array.from(uniqueMap.values()));
    } catch {
      setDestinationOptions(destinationBaseOptions);
    } finally {
      setIsLoadingDestinations(false);
    }
  };

  const listarConsulta = async (option: ConsultaOption): Promise<ConsultaResult> => {
    if (option === "Leads") {
      const leads = await listarLeads();
      const lines = leads.map((lead) => `${lead.nome} | ${lead.email} | ${lead.status}`);
      return {
        message: formatBulletList("Leads cadastrados", lines),
        choices: lines.map((line) => ({
          label: line,
          prompt: `Consulta de Lead selecionado: ${line}`,
          source: "Leads",
        })),
      };
    }

    if (option === "Roteiros") {
      const orcamentos = await listarOrcamentos();
      const lines = orcamentos.map((orcamento) => `${orcamento.numero} | ${orcamento.cliente} | ${orcamento.destino || "Sem destino"}`);
      return {
        message: "Roteiros: selecione uma opção",
        choices: lines.map((line) => ({
          label: line,
          prompt: `Quero detalhes deste roteiro: ${line}`,
          source: "Roteiros",
        })),
      };
    }

    if (option === "Vendas") {
      const orcamentos = await listarOrcamentos();
      const lines = orcamentos.map((orcamento) => `${orcamento.numero} | ${orcamento.cliente} | ${orcamento.destino || "Sem destino"} | ${orcamento.status}`);
      return {
        message: "Vendas: selecione uma opção",
        choices: lines.map((line) => ({
          label: line,
          prompt: `Quero detalhes desta venda: ${line}`,
          source: "Vendas",
        })),
      };
    }

    const [clientes, fornecedores, produtos, tarefas, funcionarios] = await Promise.all([
      listarClientes(),
      listarFornecedores(),
      listarProdutos(),
      listarTarefas(),
      listarFuncionarios(),
    ]);

    const header = "Cadastros: selecione uma opção";

    const choices: ConsultaChoice[] = [
      ...clientes.map((item) => {
        const email = normalizeDisplayValue(item.email, "Sem email");
        return { label: `Cliente: ${item.nomeCompleto} | ${email}`, prompt: `Quero detalhes deste cliente: ${item.nomeCompleto} | ${email}`, source: "Cadastros" as const };
      }),
      ...fornecedores.map((item) => ({ label: `Fornecedor: ${item.nomeFantasia} | ${normalizeDisplayValue(item.categoria, "Sem categoria")}`, prompt: `Quero detalhes deste fornecedor: ${item.nomeFantasia} | ${normalizeDisplayValue(item.categoria, "Sem categoria")}`, source: "Cadastros" as const })),
      ...produtos.map((item) => ({ label: `Produto: ${item.nome} | ${normalizeDisplayValue(item.status, "Sem status")}`, prompt: `Quero detalhes deste produto: ${item.nome} | ${normalizeDisplayValue(item.status, "Sem status")}`, source: "Cadastros" as const })),
      ...tarefas.map((item) => ({ label: `Tarefa: ${item.titulo} | ${normalizeDisplayValue(item.status, "Sem status")}`, prompt: `Quero detalhes desta tarefa: ${item.titulo} | ${normalizeDisplayValue(item.status, "Sem status")}`, source: "Cadastros" as const })),
      ...funcionarios.map((item) => ({ label: `Funcionário: ${item.name} | ${normalizeDisplayValue(item.department, "Sem departamento")}`, prompt: `Quero detalhes deste funcionário: ${item.name} | ${normalizeDisplayValue(item.department, "Sem departamento")}`, source: "Cadastros" as const })),
    ];

    return { message: header, choices };
  };
  const contextualSelectedCount = contextualFieldKeys.filter((fieldKey) => !!quickContext[fieldKey]).length;
  const hasAllContextualSelections = contextualFieldKeys.length > 0 && contextualSelectedCount === contextualFieldKeys.length;

  const sendMessage = async (rawText: string) => {
    const trimmedInput = rawText.trim();
    if (!trimmedInput || isSending) {
      return;
    }

    setStartMenuStep("hidden");
    setConsultaChoices([]);
    setConsultaChoicesTitle("");
    setSelectedCadastroAction(null);
    setSelectedRoteiro(null);
    setStatusPickerMode(null);
    setSelectedConversationTopic(null);
    setDestinationInput("");

    const userMessage: ChatMessage = { sender: "user", text: trimmedInput };
    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setIsSending(true);

    try {
      const { reply } = await enviarMensagemIAConversacional(trimmedInput, "web:ai-chat");
      setMessages((prev) => [...prev, { sender: "ai", text: reply }]);
    } catch (error) {
      const fallbackMessage =
        error instanceof Error
          ? error.message
          : "Nao foi possivel obter resposta da IA no momento.";
      setMessages((prev) => [...prev, { sender: "ai", text: fallbackMessage }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = async () => {
    await sendMessage(input);
  };

  const handleStartMainOption = async (option: "Consultas" | "Criar" | "Escreva" | "IniciarConversa") => {
    if (isSending) {
      return;
    }

    if (option === "Consultas") {
      setStartMenuStep("consultas");
      return;
    }

    if (option === "Criar") {
      setIsRoteiroConsultaFlow(false);
      appendUserMessage("Criar");
      await sendMessage("Quero criar um novo cadastro.");
      return;
    }

    if (option === "IniciarConversa") {
      setIsRoteiroConsultaFlow(false);
      setSelectedConversationTopic(null);
      setDestinationInput("");
      setStartMenuStep("conversation_topic");
      return;
    }

    setIsRoteiroConsultaFlow(false);
    setStartMenuStep("hidden");
  };

  const handleConversationTopicSelect = async (topic: ConversationTopic) => {
    if (isSending) {
      return;
    }

    setSelectedConversationTopic(topic);

    if (topic === "Viagens" || topic === "Roteiros") {
      setDestinationInput("");
      setStartMenuStep("destination");
      await loadDestinationOptions();
      return;
    }

    if (topic === "Outros") {
      await sendMessage("Quero iniciar uma conversa sobre outros assuntos.");
      return;
    }

    await sendMessage(`Quero iniciar uma conversa sobre ${topic.toLowerCase()}.`);
  };

  const handleDestinationContinue = async () => {
    const destination = destinationInput.trim();
    if (!selectedConversationTopic || !destination || isSending) {
      return;
    }

    await sendMessage(`Quero conversar sobre ${selectedConversationTopic.toLowerCase()} com destino em ${destination}.`);
  };

  const handleConsultaOptionSelect = async (option: ConsultaOption) => {
    if (isSending) {
      return;
    }

    appendUserMessage(`Consulta: ${option}`);
    setIsSending(true);

    try {
      const response = await listarConsulta(option);
      appendAiMessage(response.message);
      setConsultaChoices(response.choices);
      setConsultaChoicesTitle(option);
      setIsRoteiroConsultaFlow(option === "Roteiros" || option === "Vendas" || option === "Cadastros");
    } catch (error) {
      appendAiMessage(error instanceof Error ? error.message : "Não foi possível carregar os dados da consulta.");
      setConsultaChoices([]);
      setConsultaChoicesTitle("");
      setIsRoteiroConsultaFlow(false);
    } finally {
      setIsSending(false);
      setStartMenuStep("hidden");
    }
  };

  const handleConsultaChoiceSelect = async (choice: ConsultaChoice) => {
    if (isSending) {
      return;
    }

    appendUserMessage(choice.prompt);
    setConsultaChoices([]);
    setConsultaChoicesTitle("");
    setSelectedCadastroAction(null);
    setSelectedRoteiro(null);
    setStatusPickerMode(null);

    if (choice.source !== "Roteiros" && choice.source !== "Vendas" && choice.source !== "Cadastros") {
      await sendMessage(choice.prompt);
      return;
    }

    if (choice.source === "Cadastros") {
      setIsSending(true);

      try {
        const [entityPartRaw, detailPartRaw] = choice.label.split(":");
        const entity = String(entityPartRaw || "").trim();
        const name = String((detailPartRaw || "").split("|")[0] || "").trim();
        const origin = typeof window !== "undefined" ? window.location.origin : "";

        if (entity === "Cliente") {
          const clientes = await listarClientes();
          const target = normalizeText(name);
          const item =
            clientes.find((cliente) => normalizeText(cliente.nomeCompleto) === target) ||
            clientes.find((cliente) => normalizeText(cliente.nomeCompleto).includes(target) || target.includes(normalizeText(cliente.nomeCompleto)));
          if (!item) {
            throw new Error("Cliente não encontrado.");
          }
          const link = `${origin}/cadastros/clientes?editId=${item.id}`;
          appendAiMessage(formatClienteDetalhes(item, link));
          setSelectedCadastroAction({ link, label: "Abrir tela Editar Cliente" });
        } else if (entity === "Fornecedor") {
          const fornecedores = await listarFornecedores();
          const target = normalizeText(name);
          const item =
            fornecedores.find((fornecedor) => normalizeText(fornecedor.nomeFantasia) === target) ||
            fornecedores.find((fornecedor) => normalizeText(fornecedor.nomeFantasia).includes(target) || target.includes(normalizeText(fornecedor.nomeFantasia)));
          if (!item) {
            throw new Error("Fornecedor não encontrado.");
          }
          const link = `${origin}/cadastros/fornecedores?editId=${item.id}`;
          appendAiMessage(formatFornecedorDetalhes(item, link));
          setSelectedCadastroAction({ link, label: "Abrir tela Editar Fornecedor" });
        } else if (entity === "Produto") {
          const produtos = await listarProdutos();
          const target = normalizeText(name);
          const item =
            produtos.find((produto) => normalizeText(produto.nome) === target) ||
            produtos.find((produto) => normalizeText(produto.nome).includes(target) || target.includes(normalizeText(produto.nome)));
          if (!item) {
            throw new Error("Produto não encontrado.");
          }
          const link = `${origin}/cadastros/produtos?editId=${item.id}`;
          appendAiMessage(formatProdutoDetalhes(item, link));
          setSelectedCadastroAction({ link, label: "Abrir tela Editar Produto" });
        } else if (entity === "Tarefa") {
          const tarefas = await listarTarefas();
          const target = normalizeText(name);
          const item =
            tarefas.find((tarefa) => normalizeText(tarefa.titulo) === target) ||
            tarefas.find((tarefa) => normalizeText(tarefa.titulo).includes(target) || target.includes(normalizeText(tarefa.titulo)));
          if (!item) {
            throw new Error("Tarefa não encontrada.");
          }
          const link = `${origin}/cadastros/tarefas?editId=${item.id}`;
          appendAiMessage(formatTarefaDetalhes(item, link));
          setSelectedCadastroAction({ link, label: "Abrir tela Editar Tarefa" });
        } else if (entity === "Funcionário") {
          const funcionarios = await listarFuncionarios();
          const target = normalizeText(name);
          const item =
            funcionarios.find((funcionario) => normalizeText(funcionario.name) === target) ||
            funcionarios.find((funcionario) => normalizeText(funcionario.name).includes(target) || target.includes(normalizeText(funcionario.name)));
          if (!item) {
            throw new Error("Funcionário não encontrado.");
          }
          const link = `${origin}/funcionario`;
          appendAiMessage(formatFuncionarioDetalhes(item, link));
          setSelectedCadastroAction({ link, label: "Abrir cadastro de funcionário" });
        } else {
          throw new Error("Tipo de cadastro não reconhecido.");
        }
      } catch (error) {
        appendAiMessage(error instanceof Error ? error.message : "Não foi possível exibir os detalhes do cadastro selecionado.");
      } finally {
        setIsSending(false);
      }

      return;
    }

    setIsSending(true);

    try {
      const numero = choice.label.split("|")[0]?.trim();
      const cliente = choice.label.split("|")[1]?.trim() || "Cliente não informado";
      if (!numero) {
        throw new Error("Não foi possível identificar o número do item selecionado.");
      }

      const orcamento = await buscarOrcamentoPorNumero(numero);
      const links = buildRoteiroLinks(numero);

      if (choice.source === "Roteiros") {
        appendAiMessage(formatRoteiroDetalhes(orcamento, links.linkAbsolute));
      } else {
        appendAiMessage(formatVendaDetalhes(orcamento));
      }

      setSelectedRoteiro({
        id: orcamento.id,
        numero,
        cliente,
        status: orcamento.status,
        statusViagem: orcamento.statusViagem,
        linkRelative: links.linkRelative,
        linkAbsolute: links.linkAbsolute,
      });
      setStatusPickerMode(null);
      setSelectedCadastroAction(null);
    } catch (error) {
      appendAiMessage(error instanceof Error ? error.message : "Não foi possível exibir os detalhes do item selecionado.");
    } finally {
      setIsSending(false);
    }
  };

  const handleContextualOptionSelect = async (fieldKey: keyof TravelContextDraft, value: string) => {
    if (isSending) {
      return;
    }

    const updatedContext: TravelContextDraft = {
      ...quickContext,
      [fieldKey]: value,
    };
    setQuickContext(updatedContext);
  };

  const handleContextualContinue = async () => {
    if (isSending || !hasAllContextualSelections) {
      return;
    }

    const composedMessage = contextualFieldKeys
      .map((fieldKey) => `${quickQuestionLabelByKey[fieldKey]}: ${quickContext[fieldKey]}`)
      .join("; ");
    await sendMessage(`${composedMessage}.`);
  };

  const handleCategoricalOptionSelect = async (intent: CategoricalIntent, value: string) => {
    if (isSending) {
      return;
    }

    await sendMessage(intent.buildReply(value));
  };

  const handleRoteiroQuickAction = async (action: "ver_venda" | "atualizar_status" | "atualizar_status_viagem" | "abrir_cliente" | "abrir_roteiro") => {
    if (!selectedRoteiro || isSending) {
      return;
    }

    if (action === "abrir_roteiro") {
      window.open(selectedRoteiro.linkAbsolute, "_blank", "noopener,noreferrer");
      return;
    }

    if (action === "ver_venda") {
      setStatusPickerMode(null);
      appendUserMessage(`Quero ver a venda do roteiro ${selectedRoteiro.numero}.`);
      setIsSending(true);

      try {
        const venda = await buscarOrcamentoPorNumero(selectedRoteiro.numero);
        appendAiMessage(formatVendaDetalhes(venda));
      } catch (error) {
        appendAiMessage(error instanceof Error ? error.message : "Não foi possível carregar os dados da venda.");
      } finally {
        setIsSending(false);
      }
      return;
    }

    if (action === "atualizar_status") {
      setStatusPickerMode("comercial");
      appendAiMessage(`Selecione o novo status comercial do roteiro ${selectedRoteiro.numero}.`);
      return;
    }

    if (action === "atualizar_status_viagem") {
      setStatusPickerMode("viagem");
      appendAiMessage(`Selecione o novo status da viagem do roteiro ${selectedRoteiro.numero}.`);
      return;
    }

    setStatusPickerMode(null);
    appendUserMessage(`Quero abrir o cadastro do cliente ${selectedRoteiro.cliente}.`);
    setIsSending(true);

    try {
      const clientes = await listarClientes();
      const alvo = normalizeText(selectedRoteiro.cliente);
      const cliente =
        clientes.find((item) => normalizeText(item.nomeCompleto) === alvo) ||
        clientes.find((item) => normalizeText(item.nomeCompleto).includes(alvo) || alvo.includes(normalizeText(item.nomeCompleto)));

      const cadastroPath = "/cadastros/clientes";
      const cadastroLink = typeof window !== "undefined" ? `${window.location.origin}${cadastroPath}` : cadastroPath;

      if (cliente) {
        appendAiMessage(formatClienteDetalhes(cliente, cadastroLink));
      } else {
        appendAiMessage(`Não encontrei cadastro exato para ${selectedRoteiro.cliente}. Abra em: ${cadastroLink}`);
      }
    } catch (error) {
      appendAiMessage(error instanceof Error ? error.message : "Não foi possível carregar os dados do cliente.");
    } finally {
      setIsSending(false);
    }
  };

  const handleRoteiroStatusSelect = async (newStatus: StatusOrc) => {
    if (!selectedRoteiro || isSending) {
      return;
    }

    appendUserMessage(`Alterar status para ${newStatus}`);
    setIsSending(true);

    try {
      const updated = await atualizarOrcamento(selectedRoteiro.id, { status: newStatus });
      setSelectedRoteiro((prev) => (prev ? { ...prev, status: updated.status } : prev));
      appendAiMessage(`Status atualizado com sucesso para ${updated.status}.`);
      setStatusPickerMode(null);
    } catch (error) {
      appendAiMessage(error instanceof Error ? error.message : "Não foi possível atualizar o status do roteiro.");
    } finally {
      setIsSending(false);
    }
  };

  const handleRoteiroStatusViagemSelect = async (newStatusViagem: StatusViagem) => {
    if (!selectedRoteiro || isSending) {
      return;
    }

    appendUserMessage(`Alterar status da viagem para ${newStatusViagem}`);
    setIsSending(true);

    try {
      const updated = await atualizarOrcamento(selectedRoteiro.id, { statusViagem: newStatusViagem });
      setSelectedRoteiro((prev) => (prev ? { ...prev, statusViagem: updated.statusViagem } : prev));
      appendAiMessage(`Status da viagem atualizado com sucesso para ${updated.statusViagem || newStatusViagem}.`);
      setStatusPickerMode(null);
    } catch (error) {
      appendAiMessage(error instanceof Error ? error.message : "Não foi possível atualizar o status da viagem.");
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenCadastro = () => {
    if (!selectedCadastroAction) {
      return;
    }

    window.open(selectedCadastroAction.link, "_blank", "noopener,noreferrer");
  };

  return (
    <Card className={`${isMobile ? 'h-full' : 'h-[80vh]'} flex flex-col p-4`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bot className="w-6 h-6 text-blue-600" />
          <h3 className="font-semibold text-lg text-gray-900">Agente 321Go</h3>
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-gray-500 hover:text-gray-800" onClick={resetChat} disabled={isSending} title="Novo chat">
            <MessageSquarePlus className="w-4 h-4" />
          </Button>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setAiChatOpen(false)} className="h-8 w-8 text-gray-500 hover:text-gray-800" title="Minimizar painel">
          <PanelLeftClose className="w-5 h-5" />
        </Button>
      </div>

      <div className="flex-1 min-h-0 space-y-4 overflow-y-auto p-2 bg-gray-50 rounded-lg">
        {messages.map((message, index) => (
          <div key={`${message.sender}-${index}`} className={`flex ${message.sender === "ai" ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-xs px-3 py-2 rounded-lg ${message.sender === "ai" ? "bg-blue-100 text-blue-900" : "bg-white shadow-sm"}`}>
              <p className="text-sm whitespace-pre-wrap">{message.text}</p>
            </div>
          </div>
        ))}

        {startMenuStep === "main" && messages.length === 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Como deseja continuar?</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => handleStartMainOption("Consultas")}
                  disabled={isSending}
                >
                  Consultas
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => handleStartMainOption("Criar")}
                  disabled={isSending}
                >
                  Criar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => handleStartMainOption("IniciarConversa")}
                  disabled={isSending}
                >
                    Mais opções
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => handleStartMainOption("Escreva")}
                  disabled={isSending}
                >
                  Escreva o que precisa
                </Button>
              </div>
            </div>
          </div>
        )}

        {startMenuStep === "consultas" && messages.length === 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Selecione uma consulta:</p>
              <div className="flex flex-wrap gap-2">
                {["Leads", "Roteiros", "Vendas", "Cadastros"].map((option) => (
                  <Button
                    key={`consulta-${option}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => handleConsultaOptionSelect(option as ConsultaOption)}
                    disabled={isSending}
                  >
                    {option}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setStartMenuStep("main")}
                  disabled={isSending}
                >
                  Voltar
                </Button>
              </div>
            </div>
          </div>
        )}

        {startMenuStep === "conversation_topic" && messages.length >= 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha o tipo de conversa:</p>
              <div className="flex flex-wrap gap-2">
                {conversationTopics.map((topic) => (
                  <Button
                    key={`conversation-topic-${topic}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => handleConversationTopicSelect(topic)}
                    disabled={isSending || isLoadingDestinations}
                  >
                    {topic}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setStartMenuStep("main")}
                  disabled={isSending || isLoadingDestinations}
                >
                  Voltar
                </Button>
              </div>
            </div>
          </div>
        )}

        {startMenuStep === "destination" && messages.length >= 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Selecione o destino ({selectedConversationTopic}):</p>
              <Input
                value={destinationInput}
                onChange={(event) => setDestinationInput(event.target.value)}
                placeholder="Digite país, estado ou cidade"
                list="ai-destination-options"
                disabled={isSending || isLoadingDestinations}
              />
              <datalist id="ai-destination-options">
                {destinationOptions.map((option) => (
                  <option key={`dest-${option.group}-${option.value}`} value={option.value}>
                    {option.group}
                  </option>
                ))}
              </datalist>
              <p className="text-xs text-gray-500">Inclui destinos por país/estado/cidade e destinos usados em roteiros.</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="h-8 px-3 bg-blue-600 hover:bg-blue-700"
                  onClick={handleDestinationContinue}
                  disabled={!destinationInput.trim() || isSending || isLoadingDestinations}
                >
                  Continuar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-3"
                  onClick={() => setStartMenuStep("conversation_topic")}
                  disabled={isSending || isLoadingDestinations}
                >
                  Voltar
                </Button>
              </div>
            </div>
          </div>
        )}

        {consultaChoices.length > 0 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">{consultaChoicesTitle}: selecione uma opção</p>
              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1">
                {consultaChoices.map((choice) => (
                  <Button
                    key={`consulta-choice-${choice.label}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto px-2 py-1 text-left whitespace-normal"
                    onClick={() => handleConsultaChoiceSelect(choice)}
                    disabled={isSending}
                  >
                    {choice.label}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => {
                    setConsultaChoices([]);
                    setConsultaChoicesTitle("");
                  }}
                  disabled={isSending}
                >
                  Fechar opções
                </Button>
              </div>
            </div>
          </div>
        )}

        {selectedRoteiro && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Informe o Status Atual:</p>
              <p className="text-xs text-gray-500">- Status comercial: {selectedRoteiro.status}</p>
              <p className="text-xs text-gray-500">- Status da viagem: {selectedRoteiro.statusViagem || "Não informado"}</p>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => handleRoteiroQuickAction("ver_venda")} disabled={isSending}>
                  Ver venda
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => handleRoteiroQuickAction("atualizar_status")} disabled={isSending}>
                  Alterar status comercial
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => handleRoteiroQuickAction("atualizar_status_viagem")} disabled={isSending}>
                  Alterar status da viagem
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => handleRoteiroQuickAction("abrir_cliente")} disabled={isSending}>
                  Abrir cliente
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => handleRoteiroQuickAction("abrir_roteiro")} disabled={isSending}>
                  Abrir roteiro
                </Button>
              </div>
              <a className="text-xs text-blue-700 underline break-all" href={selectedRoteiro.linkAbsolute} target="_blank" rel="noreferrer">
                {selectedRoteiro.linkAbsolute}
              </a>
            </div>
          </div>
        )}

        {selectedCadastroAction && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Ações do cadastro</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2"
                onClick={handleOpenCadastro}
                disabled={isSending}
              >
                {selectedCadastroAction.label}
              </Button>
            </div>
          </div>
        )}

        {selectedRoteiro && statusPickerMode === "comercial" && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha o novo status comercial:</p>
              <div className="flex flex-wrap gap-2">
                {roteiroStatusOptions.map((status) => (
                  <Button
                    key={`roteiro-status-${status}`}
                    type="button"
                    variant={selectedRoteiro.status === status ? "default" : "outline"}
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => handleRoteiroStatusSelect(status)}
                    disabled={isSending}
                  >
                    {status}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setStatusPickerMode(null)}
                  disabled={isSending}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        )}

        {selectedRoteiro && statusPickerMode === "viagem" && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha o novo status da viagem:</p>
              <div className="flex flex-wrap gap-2">
                {roteiroStatusViagemOptions.map((statusViagem) => (
                  <Button
                    key={`roteiro-status-viagem-${statusViagem}`}
                    type="button"
                    variant={selectedRoteiro.statusViagem === statusViagem ? "default" : "outline"}
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => handleRoteiroStatusViagemSelect(statusViagem)}
                    disabled={isSending}
                  >
                    {statusViagem}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setStatusPickerMode(null)}
                  disabled={isSending}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        )}

        {shouldShowContextualQuickReply && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">
                {contextualDestinationHint
                  ? `Para montar sugestões de viagem para ${contextualDestinationHint}, complete os dados solicitados:`
                  : "Complete os dados solicitados para continuar:"}
              </p>
              <p className="text-xs text-gray-500">Escolha as opções e clique em Continuar.</p>
              <p className="text-xs text-gray-500">Selecionados: {contextualSelectedCount}/{contextualFieldKeys.length}</p>
              <div className="space-y-2">
                {contextualQuestions.map((question) => (
                  <div key={`contextual-group-${question.key}`} className="space-y-1">
                    <p className="text-xs text-gray-600">{question.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {question.options.map((option) => {
                        const isSelected = quickContext[question.key].toLowerCase() === option.toLowerCase();
                        return (
                          <Button
                            key={`contextual-${question.key}-${option}`}
                            type="button"
                            variant={isSelected ? "default" : "outline"}
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => handleContextualOptionSelect(question.key, option)}
                            disabled={isSending}
                          >
                            {option}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 px-3 bg-blue-600 hover:bg-blue-700"
                  onClick={handleContextualContinue}
                  disabled={isSending || !hasAllContextualSelections}
                >
                  Continuar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setDismissedContextualPromptIndex(lastAiMessageIndex)}
                  disabled={isSending}
                >
                  Digitar manualmente
                </Button>
              </div>
            </div>
          </div>
        )}

        {shouldShowCategoricalQuickReply && matchedCategoricalIntent && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">{matchedCategoricalIntent.title}: escolha uma opção</p>
              <div className="flex flex-wrap gap-2">
                {matchedCategoricalIntent.options.map((option) => (
                  <Button
                    key={`categorical-${matchedCategoricalIntent.id}-${option}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => handleCategoricalOptionSelect(matchedCategoricalIntent, option)}
                    disabled={isSending}
                  >
                    {option}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => setDismissedContextualPromptIndex(lastAiMessageIndex)}
                  disabled={isSending}
                >
                  Digitar manualmente
                </Button>
              </div>
            </div>
          </div>
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className="max-w-xs px-3 py-2 rounded-lg bg-blue-100 text-blue-900">
              <p className="text-sm">Buscando...</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSend();
            }
          }}
          placeholder="Ex: quero um roteiro de 5 dias para o Paraguai"
          disabled={isSending}
        />
        <Button onClick={handleSend} size="icon" className="bg-blue-600 hover:bg-blue-700 flex-shrink-0" disabled={isSending}>
          <Send size={20} />
        </Button>
      </div>
    </Card>
  );
}