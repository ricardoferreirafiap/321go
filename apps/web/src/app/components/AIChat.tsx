import { useEffect, useState, type ReactNode } from "react";
import { Card } from "./ui/card";
import { Bot, MessageSquarePlus, PanelLeftClose, Send } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { enviarMensagemIAConversacional, enviarRoteiroIA } from "../data/aiChatApi";
import { categoricalIntents, type CategoricalIntent } from "../config/aiIntents";
import { listarLeads, type Lead } from "../data/leadsApi";
import { atualizarOrcamento, buscarOrcamentoPorNumero, listarOrcamentos, type StatusOrc, type StatusViagem } from "../data/orcamentosApi";
import { listarClientes } from "../data/clientesApi";
import { listarFornecedores } from "../data/fornecedoresApi";
import { listarProdutos } from "../data/produtosApi";
import { listarTarefas } from "../data/tarefasApi";
import { listarFuncionarios } from "../data/funcionariosApi";
import { listarCidadesDoEstado, listarEstadosDoPais, type LocationOption } from "../data/locationsApi";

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
  source: "Roteiros" | "Vendas";
  numero: string;
  cliente: string;
  status: StatusOrc;
  statusViagem?: StatusViagem;
  linkRelative: string;
  linkAbsolute: string;
};
type ConversationTopic = "Conversar com agente" | "Fazer Roteiro";
type DestinationOption = {
  value: string;
  group: "País" | "Estado" | "Cidade" | "Roteiros";
  country?: string;
  state?: string;
};
type PassengerProfile = "Casal" | "Família" | "Sozinho" | "Comercial";
type BudgetRange = "Econômica" | "Intermediária" | "Premium";
type TravelFocusPreset = "Compras" | "Gastronomia" | "Passeios" | "Digitar manualmente";

const roteiroStatusOptions: StatusOrc[] = ["Rascunho", "Enviado", "Aprovado", "Rejeitado", "Cancelado"];
const roteiroStatusViagemOptions: StatusViagem[] = ["Não Iniciada", "Em Andamento", "Finalizada"];

const topDestinationCountries = [
  "Alemanha",
  "Argentina",
  "Brasil",
  "Canadá",
  "Chile",
  "Espanha",
  "Estados Unidos",
  "França",
  "Itália",
  "Portugal",
] as const;

const countryCodeByNormalizedName: Record<string, string> = {
  alemanha: "DE",
  argentina: "AR",
  brasil: "BR",
  canada: "CA",
  chile: "CL",
  espanha: "ES",
  "estados unidos": "US",
  franca: "FR",
  italia: "IT",
  portugal: "PT",
};

const topDestinationStates: Array<{ country: (typeof topDestinationCountries)[number]; state: string }> = [
  { country: "Alemanha", state: "Baviera" },
  { country: "Alemanha", state: "Berlim" },
  { country: "Alemanha", state: "Hamburgo" },
  { country: "Argentina", state: "Buenos Aires" },
  { country: "Argentina", state: "Córdoba" },
  { country: "Argentina", state: "Mendoza" },
  { country: "Brasil", state: "Bahia" },
  { country: "Brasil", state: "Paraná" },
  { country: "Brasil", state: "São Paulo" },
  { country: "Canadá", state: "British Columbia" },
  { country: "Canadá", state: "Ontario" },
  { country: "Canadá", state: "Quebec" },
  { country: "Chile", state: "Antofagasta" },
  { country: "Chile", state: "Região de Coquimbo" },
  { country: "Chile", state: "Região Metropolitana de Santiago" },
  { country: "Espanha", state: "Andaluzia" },
  { country: "Espanha", state: "Catalunha" },
  { country: "Espanha", state: "Comunidade de Madrid" },
  { country: "Estados Unidos", state: "Califórnia" },
  { country: "Estados Unidos", state: "Flórida" },
  { country: "Estados Unidos", state: "Nova York" },
  { country: "França", state: "Ilha de França" },
  { country: "França", state: "Nova Aquitânia" },
  { country: "França", state: "Provença-Alpes-Costa Azul" },
  { country: "Itália", state: "Lácio" },
  { country: "Itália", state: "Lombardia" },
  { country: "Itália", state: "Toscana" },
  { country: "Portugal", state: "Algarve" },
  { country: "Portugal", state: "Lisboa" },
  { country: "Portugal", state: "Porto" },
];

const topDestinationCities: Array<{ country: (typeof topDestinationCountries)[number]; state: string; city: string }> = [
  { country: "Alemanha", state: "Baviera", city: "Munique" },
  { country: "Alemanha", state: "Berlim", city: "Berlim" },
  { country: "Alemanha", state: "Hamburgo", city: "Hamburgo" },
  { country: "Argentina", state: "Buenos Aires", city: "Buenos Aires" },
  { country: "Argentina", state: "Córdoba", city: "Córdoba" },
  { country: "Argentina", state: "Mendoza", city: "Mendoza" },
  { country: "Brasil", state: "Bahia", city: "Salvador" },
  { country: "Brasil", state: "Paraná", city: "Curitiba" },
  { country: "Brasil", state: "São Paulo", city: "São Paulo" },
  { country: "Canadá", state: "British Columbia", city: "Vancouver" },
  { country: "Canadá", state: "Ontario", city: "Toronto" },
  { country: "Canadá", state: "Quebec", city: "Montreal" },
  { country: "Chile", state: "Antofagasta", city: "San Pedro de Atacama" },
  { country: "Chile", state: "Região de Coquimbo", city: "La Serena" },
  { country: "Chile", state: "Região Metropolitana de Santiago", city: "Santiago" },
  { country: "Espanha", state: "Andaluzia", city: "Sevilha" },
  { country: "Espanha", state: "Catalunha", city: "Barcelona" },
  { country: "Espanha", state: "Comunidade de Madrid", city: "Madrid" },
  { country: "Estados Unidos", state: "Califórnia", city: "Los Angeles" },
  { country: "Estados Unidos", state: "Flórida", city: "Orlando" },
  { country: "Estados Unidos", state: "Nova York", city: "Nova York" },
  { country: "França", state: "Ilha de França", city: "Paris" },
  { country: "França", state: "Nova Aquitânia", city: "Bordeaux" },
  { country: "França", state: "Provença-Alpes-Costa Azul", city: "Nice" },
  { country: "Itália", state: "Lácio", city: "Roma" },
  { country: "Itália", state: "Lombardia", city: "Milão" },
  { country: "Itália", state: "Toscana", city: "Florença" },
  { country: "Portugal", state: "Algarve", city: "Faro" },
  { country: "Portugal", state: "Lisboa", city: "Lisboa" },
  { country: "Portugal", state: "Porto", city: "Porto" },
];

const destinationBaseOptions: DestinationOption[] = [
  ...topDestinationCountries.map((value) => ({ value, group: "País" as const })),
  ...topDestinationStates.map(({ country, state }) => ({ value: state, group: "Estado" as const, country })),
  ...topDestinationCities.map(({ country, state, city }) => ({ value: city, group: "Cidade" as const, country, state })),
];

const conversationTopics: ConversationTopic[] = ["Conversar com agente", "Fazer Roteiro"];
const passengerProfileOptions: PassengerProfile[] = ["Casal", "Família", "Sozinho", "Comercial"];
const budgetRangeOptions: BudgetRange[] = ["Econômica", "Intermediária", "Premium"];
const travelFocusPresetOptions: TravelFocusPreset[] = ["Compras", "Gastronomia", "Passeios", "Digitar manualmente"];
const travelerQuantityOptions = Array.from({ length: 10 }, (_, index) => String(index + 1));

const quickQuestionLabelByKey: Record<keyof TravelContextDraft, string> = {
  destination: "Destino",
  period: "Período",
  travelers: "Perfil da viagem",
  budget: "Orçamento",
};

const initialMessages: ChatMessage[] = [
  {
    sender: "ai",
    text: "Olá! Sou seu Agente de Viagens 321Go. Como posso ajudar?",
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
    options: [],
  },
  {
    key: "travelers",
    label: "Perfil da viagem",
    options: ["Casal", "Família", "Sozinho", "Comercial"],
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

function sanitizeAiReply(text: string): string {
  return text
    .replace(
      /Perfeito, já captei parte do contexto\. Para montar sua sugestão, confirme: período\/datas, quantidade de viajantes e faixa de orçamento \(econômica, intermediária ou premium\)\.?/i,
      "",
    )
    .replace(
      /Perfeito, já captei parte do contexto\.[\s\S]*?Selecionados:\s*\d+\s*\/\s*\d+\.?/i,
      "",
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseBrDate(value: string): Date | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  return date;
}

function renderMarkdownInline(text: string): ReactNode[] {
  const tokenPattern = /(\[([^\x5D]+)]\(([^)]+)\)|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|`([^`]+)`|\*([^*]+)\*)/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const key = `inline-${match.index}`;
    if (match[2] && match[3]) {
      if (/^https?:\/\//i.test(match[3])) {
        nodes.push(
          <a key={key} href={match[3]} target="_blank" rel="noopener noreferrer" className="underline">
            {match[2]}
          </a>,
        );
      } else {
        nodes.push(match[2]);
      }
    } else if (match[4] || match[5]) {
      nodes.push(<strong key={key}>{match[4] || match[5]}</strong>);
    } else if (match[6]) {
      nodes.push(<del key={key}>{match[6]}</del>);
    } else if (match[7]) {
      nodes.push(<code key={key} className="rounded bg-black/5 px-1">{match[7]}</code>);
    } else if (match[8]) {
      nodes.push(<em key={key}>{match[8]}</em>);
    }

    lastIndex = tokenPattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderMarkdown(text: string): ReactNode[] {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) {
      index++;
      continue;
    }

    const fence = line.match(/^\s*```/);
    if (fence) {
      const codeLines: string[] = [];
      index++;
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        codeLines.push(lines[index++]);
      }
      if (index < lines.length) index++;
      blocks.push(
        <pre key={`block-${index}`} className="overflow-x-auto rounded bg-black/5 p-2 text-xs">
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const HeadingTag = `h${heading[1].length}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      blocks.push(
        <HeadingTag key={`block-${index}`} className="font-semibold">
          {renderMarkdownInline(heading[2])}
        </HeadingTag>,
      );
      index++;
      continue;
    }

    if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) {
      blocks.push(<hr key={`block-${index}`} className="border-current/20" />);
      index++;
      continue;
    }

    const listItem = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.+)$/);
    if (listItem) {
      const ordered = /^\s*\d+[.)]/.test(line);
      const items: string[] = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s*(?:[-*+]|\d+[.)])\s+(.+)$/);
        if (!item || /^\s*\d+[.)]/.test(lines[index]) !== ordered) break;
        items.push(item[1]);
        index++;
      }
      const ListTag = ordered ? "ol" : "ul";
      blocks.push(
        <ListTag key={`block-${index}`} className={`${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-5`}>
          {items.map((item, itemIndex) => <li key={itemIndex}>{renderMarkdownInline(item)}</li>)}
        </ListTag>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^\s{0,3}#{1,6}\s+/.test(lines[index]) &&
      !/^\s*(?:[-*+]|\d+[.)])\s+/.test(lines[index]) &&
      !/^\s*```/.test(lines[index]) &&
      !/^\s*(?:[-*_]\s*){3,}$/.test(lines[index])
    ) {
      paragraph.push(lines[index++].trim());
    }
    blocks.push(<p key={`block-${index}`}>{renderMarkdownInline(paragraph.join(" "))}</p>);
  }

  return blocks;
}

export default function AIChat({ setAiChatOpen, isMobile = false }: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isGeneratingItinerary, setIsGeneratingItinerary] = useState(false);
  const [quickContext, setQuickContext] = useState<TravelContextDraft>(initialQuickContext);
  const [startMenuStep, setStartMenuStep] = useState<StartMenuStep>("main");
  const [dismissedContextualPromptIndex, setDismissedContextualPromptIndex] = useState<number | null>(null);
  const [consultaChoices, setConsultaChoices] = useState<ConsultaChoice[]>([]);
  const [consultaChoicesTitle, setConsultaChoicesTitle] = useState("");
  const [selectedCadastroAction, setSelectedCadastroAction] = useState<SelectedCadastroAction | null>(null);
  const [selectedRoteiro, setSelectedRoteiro] = useState<SelectedRoteiro | null>(null);
  const [statusPickerMode, setStatusPickerMode] = useState<"menu" | "comercial" | "viagem" | null>(null);
  const [selectedConversationTopic, setSelectedConversationTopic] = useState<ConversationTopic | null>(null);
  const [isLoadingDestinations, setIsLoadingDestinations] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [apiStates, setApiStates] = useState<LocationOption[]>([]);
  const [apiCities, setApiCities] = useState<LocationOption[]>([]);
  const [isLoadingStates, setIsLoadingStates] = useState(false);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [locationLoadError, setLocationLoadError] = useState("");
  const [tripStartDate, setTripStartDate] = useState("");
  const [tripEndDate, setTripEndDate] = useState("");
  const [tripTravelers, setTripTravelers] = useState("");
  const [selectedBudgetRange, setSelectedBudgetRange] = useState<BudgetRange | "">("");
  const [selectedPassengerProfile, setSelectedPassengerProfile] = useState<PassengerProfile | "">("");
  const [selectedTravelFocusPreset, setSelectedTravelFocusPreset] = useState<TravelFocusPreset | "">("");
  const [customTravelFocus, setCustomTravelFocus] = useState("");
  const [periodStartDate, setPeriodStartDate] = useState("");
  const [periodEndDate, setPeriodEndDate] = useState("");
  const [contextualStepIndex, setContextualStepIndex] = useState(0);

  useEffect(() => {
    if (!selectedCountry) {
      setApiStates([]);
      setApiCities([]);
      setIsLoadingStates(false);
      setIsLoadingCities(false);
      return;
    }

    const countryCode = countryCodeByNormalizedName[normalizeText(selectedCountry)];
    if (!countryCode) {
      setApiStates([]);
      setLocationLoadError(`Não foi possível identificar o código do país "${selectedCountry}".`);
      return;
    }

    const controller = new AbortController();
    setApiStates([]);
    setApiCities([]);
    setIsLoadingStates(true);
    setLocationLoadError("");
    listarEstadosDoPais(countryCode, controller.signal)
      .then(setApiStates)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setApiStates([]);
          setLocationLoadError(error instanceof Error ? error.message : "Não foi possível carregar os estados.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingStates(false);
        }
      });

    return () => controller.abort();
  }, [selectedCountry]);

  useEffect(() => {
    const countryCode = countryCodeByNormalizedName[normalizeText(selectedCountry)];
    const selectedStateOption = apiStates.find((option) => option.name === selectedState);
    if (!countryCode || !selectedStateOption) {
      setApiCities([]);
      setIsLoadingCities(false);
      return;
    }

    const controller = new AbortController();
    setApiCities([]);
    setIsLoadingCities(true);
    setLocationLoadError("");
    listarCidadesDoEstado(countryCode, selectedStateOption.code, controller.signal)
      .then(setApiCities)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setApiCities([]);
          setLocationLoadError(error instanceof Error ? error.message : "Não foi possível carregar as cidades.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoadingCities(false);
        }
      });

    return () => controller.abort();
  }, [apiStates, selectedCountry, selectedState]);

  const lastAiMessageIndex = [...messages].map((message, index) => ({ message, index })).reverse().find((entry) => entry.message.sender === "ai")?.index ?? -1;
  const lastAiMessage = lastAiMessageIndex >= 0 ? messages[lastAiMessageIndex] : null;
  const lastUserMessage = [...messages].reverse().find((message) => message.sender === "user") ?? null;
  const isLatestMessageFromAi = messages[messages.length - 1]?.sender === "ai";
  const contextualFieldKeys = lastAiMessage ? extractTravelFieldsFromAiReply(lastAiMessage.text) : [];
  const contextualDestinationHint = lastUserMessage ? extractTravelDestinationFromText(lastUserMessage.text) : null;
  const contextualQuestions = quickQuestions
    .filter((question) => question.key !== "destination" && contextualFieldKeys.includes(question.key))
    .map((question) => ({
      ...question,
      options: buildContextualOptions(question, contextualDestinationHint),
    }));
  const contextualQuestionKeys = contextualQuestions.map((question) => question.key);
  const currentContextualQuestion = contextualQuestions[contextualStepIndex] ?? null;
  const hasContextualQuestions = contextualQuestions.length > 0;
  const matchedCategoricalIntent = lastAiMessage ? detectCategoricalIntent(lastAiMessage.text) : undefined;
  const shouldShowCategoricalQuickReply =
    startMenuStep === "hidden" &&
    isLatestMessageFromAi &&
    !hasContextualQuestions &&
    !!matchedCategoricalIntent &&
    matchedCategoricalIntent.id !== "travel_focus" &&
    lastAiMessageIndex !== dismissedContextualPromptIndex;
  const shouldShowContextualQuickReply =
    false;
  const shouldShowRoteiroFormQuickReply = (() => {
    if (!isLatestMessageFromAi || !lastAiMessage || startMenuStep === "destination") {
      return false;
    }

    const normalizedAiText = normalizeText(lastAiMessage.text);
    return normalizedAiText.includes("para montar sua sugestao, confirme") && normalizedAiText.includes("fazer roteiro");
  })();
  const shouldShowCostEstimateQuickReply = (() => {
    if (!isLatestMessageFromAi || !lastAiMessage || startMenuStep === "destination") {
      return false;
    }

    const normalizedAiText = normalizeText(lastAiMessage.text);
    return normalizedAiText.includes("para estimar custos com mais precisao, confirme");
  })();
  const optionGroupClass = "flex flex-col gap-2";
  const optionButtonClass = "h-9 w-full justify-start px-3 text-left";

  const countryOptions = topDestinationCountries.slice().sort((a, b) => a.localeCompare(b, "pt-BR")).slice(0, 10);
  const stateOptions = apiStates.map((option) => option.name)
    .slice()
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  const cityOptions = apiCities.map((option) => option.name)
    .slice()
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  const selectedDestinationParts = [selectedCountry, selectedState, selectedCity].filter((value) => value.trim().length > 0);
  const hasFullDestinationSelection = !!selectedCountry && !!selectedState && !!selectedCity;
  const isTripDateRangeInvalid = !!tripStartDate && !!tripEndDate && tripEndDate < tripStartDate;
  const selectedTravelFocus = selectedTravelFocusPreset === "Digitar manualmente" ? customTravelFocus.trim() : selectedTravelFocusPreset;
  const isTravelFormComplete =
    hasFullDestinationSelection &&
    !!tripStartDate &&
    !!tripEndDate &&
    !!tripTravelers.trim() &&
    !!selectedBudgetRange &&
    !!selectedPassengerProfile &&
    !!selectedTravelFocus &&
    !isTripDateRangeInvalid;

  const isContextualQuestionAnswered = (question: QuickQuestion): boolean => {
    if (question.key === "period") {
      return !!parseBrDate(periodStartDate) && !!parseBrDate(periodEndDate);
    }

    return !!quickContext[question.key];
  };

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
    const linkRelative = `/financeiro/orcamentos/roteiro/${numero}`;
    const linkAbsolute = typeof window !== "undefined" ? `${window.location.origin}${linkRelative}` : linkRelative;
    return { linkRelative, linkAbsolute };
  };

  const buildResumoVendaLink = (numero: string) => {
    const linkRelative = `/financeiro/orcamentos/resumo/${numero}`;
    const linkAbsolute = typeof window !== "undefined" ? `${window.location.origin}${linkRelative}` : linkRelative;
    return { linkRelative, linkAbsolute };
  };

  const formatRoteiroDetalhes = (orcamento: Awaited<ReturnType<typeof buscarOrcamentoPorNumero>>) => {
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
    ].join("\n");
  };

  const formatVendaDetalhes = (orcamento: Awaited<ReturnType<typeof buscarOrcamentoPorNumero>>) => {
    const totalItens = (orcamento.itens || []).reduce((acc, item) => {
      const subtotal = (Number(item.valorUnitario) || 0) * (Number(item.quantidade) || 0);
      const desconto = Number(item.desconto) || 0;
      return acc + Math.max(subtotal - desconto, 0);
    }, 0);

    const { linkAbsolute: resumoLink } = buildResumoVendaLink(orcamento.numero);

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

  const formatLeadDetalhes = (lead: Lead) => {
    return [
      "Ficha do lead",
      `- Nome: ${normalizeDisplayValue(lead.nome, "Não informado")}`,
      `- Email: ${normalizeDisplayValue(lead.email, "Não informado")}`,
      `- WhatsApp: ${normalizeDisplayValue(lead.whatsapp, "Não informado")}`,
      `- Status: ${normalizeDisplayValue(lead.status, "Não informado")}`,
      `- Status CRM: ${normalizeDisplayValue(lead.statusCrm, "Não informado")}`,
      `- Viagens: ${Number(lead.viagens ?? 0)}`,
      `- Atendente: ${normalizeDisplayValue(lead.atendente, "Não informado")}`,
      `- Criado em: ${normalizeDisplayValue(lead.criadoEm, "Não informado")}`,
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
    setStatusPickerMode(null);
    setSelectedConversationTopic(null);
    setSelectedCountry("");
    setSelectedState("");
    setSelectedCity("");
    setTripStartDate("");
    setTripEndDate("");
    setTripTravelers("");
    setSelectedBudgetRange("");
    setSelectedPassengerProfile("");
    setSelectedTravelFocusPreset("");
    setCustomTravelFocus("");
    setPeriodStartDate("");
    setPeriodEndDate("");
    setContextualStepIndex(0);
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
        const key = `${option.group}|${(option.country || "").toLowerCase()}|${(option.state || "").toLowerCase()}|${option.value.toLowerCase()}`;
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, option);
        }
      });

      Array.from(uniqueMap.values());
    } catch (error) {
      console.error("Falha ao carregar opções de roteiros do chat:", error);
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
  const periodStartDateParsed = parseBrDate(periodStartDate);
  const periodEndDateParsed = parseBrDate(periodEndDate);
  const isPeriodFormatInvalid =
    contextualQuestionKeys.includes("period") &&
    ((periodStartDate.trim().length > 0 && !periodStartDateParsed) || (periodEndDate.trim().length > 0 && !periodEndDateParsed));
  const isPeriodRangeInvalid =
    contextualQuestionKeys.includes("period") && !!periodStartDateParsed && !!periodEndDateParsed && periodEndDateParsed < periodStartDateParsed;
  const hasAllContextualSelections =
    contextualQuestionKeys.length > 0 &&
    contextualQuestions.every((question) => isContextualQuestionAnswered(question)) &&
    !isPeriodFormatInvalid &&
    !isPeriodRangeInvalid;
  const isCurrentQuestionAnswered = currentContextualQuestion ? isContextualQuestionAnswered(currentContextualQuestion) : false;

  useEffect(() => {
    setContextualStepIndex(0);
  }, [lastAiMessageIndex]);

  useEffect(() => {
    if (contextualQuestions.length === 0) {
      if (contextualStepIndex !== 0) {
        setContextualStepIndex(0);
      }
      return;
    }

    if (contextualStepIndex > contextualQuestions.length - 1) {
      setContextualStepIndex(contextualQuestions.length - 1);
    }
  }, [contextualQuestions.length, contextualStepIndex]);

  const sendMessage = async (rawText: string, isItineraryRequest = false) => {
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
    setSelectedCountry("");
    setSelectedState("");
    setSelectedCity("");
    setTripStartDate("");
    setTripEndDate("");
    setTripTravelers("");
    setSelectedBudgetRange("");
    setSelectedPassengerProfile("");
    setSelectedTravelFocusPreset("");
    setCustomTravelFocus("");
    setPeriodStartDate("");
    setPeriodEndDate("");
    setContextualStepIndex(0);

    const userMessage: ChatMessage = { sender: "user", text: trimmedInput };
    const nextMessages = [...messages, userMessage];

    setMessages(nextMessages);
    setInput("");
    setIsSending(true);
    setIsGeneratingItinerary(isItineraryRequest);

    try {
      const history = nextMessages
        .slice(0, -1)
        .filter((message) => message.includeInContext !== false)
        .slice(-12)
        .map((message) => `${message.sender === "user" ? "Viajante" : "Agente"}: ${message.text}`)
        .join("\n");
      const { reply } = isItineraryRequest
        ? await enviarRoteiroIA(trimmedInput, "web:ai-chat:roteiro")
        : await enviarMensagemIAConversacional(trimmedInput, "web:ai-chat", history);
      const sanitizedReply = sanitizeAiReply(reply);
      setMessages((prev) => [...prev, { sender: "ai", text: sanitizedReply || reply }]);
    } catch (error) {
      const fallbackMessage =
        error instanceof Error
          ? error.message
          : "Nao foi possivel obter resposta da IA no momento.";
      setMessages((prev) => [...prev, { sender: "ai", text: fallbackMessage }]);
    } finally {
      setIsSending(false);
      setIsGeneratingItinerary(false);
    }
  };

  const handleSend = async () => {
    await sendMessage(input);
  };

  const handleStartMainOption = async (option: "Consultas" | "Escreva" | "IniciarConversa") => {
    if (isSending) {
      return;
    }

    if (option === "Consultas") {
      setStartMenuStep("consultas");
      return;
    }

    if (option === "IniciarConversa") {
      setSelectedConversationTopic(null);
      setStartMenuStep("conversation_topic");
      return;
    }

    setStartMenuStep("hidden");
  };

  const handleConversationTopicSelect = async (topic: ConversationTopic) => {
    if (isSending) {
      return;
    }

    if (topic === "Conversar com agente") {
      await sendMessage("Quero conversar sobre uma viagem e entender minhas opções.");
      return;
    }

    setSelectedConversationTopic(topic);

    setSelectedCountry("");
    setSelectedState("");
    setSelectedCity("");
    setTripStartDate("");
    setTripEndDate("");
    setTripTravelers("");
    setSelectedBudgetRange("");
    setSelectedPassengerProfile("");
    setSelectedTravelFocusPreset("");
    setCustomTravelFocus("");
    setStartMenuStep("destination");
    await loadDestinationOptions();
  };

  const handleDestinationContinue = async () => {
    if (
      !selectedConversationTopic ||
      isSending ||
      !hasFullDestinationSelection ||
      !tripStartDate ||
      !tripEndDate ||
      !tripTravelers.trim() ||
      !selectedBudgetRange ||
      !selectedPassengerProfile ||
      !selectedTravelFocus ||
      isTripDateRangeInvalid
    ) {
      return;
    }

    const destinationSummary = selectedDestinationParts.length > 0 ? selectedDestinationParts.join(" / ") : "não informado";
    await sendMessage(
      `Crie um roteiro com os dados: destino ${destinationSummary}; data da viagem ${tripStartDate} a ${tripEndDate}; viajantes ${tripTravelers}; faixa de orçamento ${selectedBudgetRange}; perfil da viagem ${selectedPassengerProfile}; foco da viagem ${selectedTravelFocus}.`,
      true,
    );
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
    } catch (error) {
      appendAiMessage(error instanceof Error ? error.message : "Não foi possível carregar os dados da consulta.");
      setConsultaChoices([]);
      setConsultaChoicesTitle("");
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

    if (choice.source === "Leads") {
      setIsSending(true);

      try {
        const [nameRaw, emailRaw, statusRaw] = choice.label.split("|");
        const targetName = normalizeText(String(nameRaw || "").trim());
        const targetEmail = normalizeText(normalizeDisplayValue(emailRaw, ""));
        const targetStatus = normalizeText(normalizeDisplayValue(statusRaw, ""));
        const leads = await listarLeads();

        const lead =
          leads.find((item) => {
            if (normalizeText(item.nome) !== targetName) {
              return false;
            }

            const sameEmail = !targetEmail || normalizeText(normalizeDisplayValue(item.email, "")) === targetEmail;
            const sameStatus = !targetStatus || normalizeText(normalizeDisplayValue(item.status, "")) === targetStatus;
            return sameEmail && sameStatus;
          }) ||
          leads.find((item) => normalizeText(item.nome).includes(targetName) || targetName.includes(normalizeText(item.nome)));

        if (!lead) {
          appendAiMessage("Lead não encontrado.");
          return;
        }

        appendAiMessage(formatLeadDetalhes(lead));
      } catch (error) {
        appendAiMessage(error instanceof Error ? error.message : "Não foi possível exibir os detalhes do lead selecionado.");
      } finally {
        setIsSending(false);
      }

      return;
    }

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
            appendAiMessage("Cliente não encontrado.");
            return;
          }
          const link = `${origin}/cadastros/clientes?editId=${item.id}`;
          appendAiMessage(formatClienteDetalhes(item, link));
          setSelectedCadastroAction(null);
        } else if (entity === "Fornecedor") {
          const fornecedores = await listarFornecedores();
          const target = normalizeText(name);
          const item =
            fornecedores.find((fornecedor) => normalizeText(fornecedor.nomeFantasia) === target) ||
            fornecedores.find((fornecedor) => normalizeText(fornecedor.nomeFantasia).includes(target) || target.includes(normalizeText(fornecedor.nomeFantasia)));
          if (!item) {
            appendAiMessage("Fornecedor não encontrado.");
            return;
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
            appendAiMessage("Produto não encontrado.");
            return;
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
            appendAiMessage("Tarefa não encontrada.");
            return;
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
            appendAiMessage("Funcionário não encontrado.");
            return;
          }
          const link = `${origin}/funcionario`;
          appendAiMessage(formatFuncionarioDetalhes(item, link));
          setSelectedCadastroAction({ link, label: "Abrir cadastro de funcionário" });
        } else {
          appendAiMessage("Tipo de cadastro não reconhecido.");
          return;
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
        appendAiMessage("Não foi possível identificar o número do item selecionado.");
        return;
      }

      const orcamento = await buscarOrcamentoPorNumero(numero);
      const links = buildRoteiroLinks(numero);

      if (choice.source === "Roteiros") {
        appendAiMessage(formatRoteiroDetalhes(orcamento));
      } else {
        appendAiMessage(formatVendaDetalhes(orcamento));
      }

      setSelectedRoteiro({
        id: orcamento.id,
        source: choice.source,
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

  const handlePeriodDateChange = (nextStartDate: string, nextEndDate: string) => {
    setPeriodStartDate(nextStartDate);
    setPeriodEndDate(nextEndDate);

    setQuickContext((prev) => ({
      ...prev,
      period: parseBrDate(nextStartDate) && parseBrDate(nextEndDate) ? `${nextStartDate} a ${nextEndDate}` : "",
    }));
  };

  const handleContextualContinue = async () => {
    if (isSending || !currentContextualQuestion || !isCurrentQuestionAnswered || isPeriodFormatInvalid || isPeriodRangeInvalid) {
      return;
    }

    if (contextualStepIndex < contextualQuestions.length - 1) {
      setContextualStepIndex((prev) => prev + 1);
      return;
    }

    if (!hasAllContextualSelections) {
      return;
    }

    const composedMessage = contextualQuestionKeys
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

  const handleRoteiroQuickAction = async (action: "alterar_status" | "atualizar_status" | "atualizar_status_viagem") => {
    if (!selectedRoteiro || isSending) {
      return;
    }

    if (action === "alterar_status") {
      setStatusPickerMode("menu");
      appendAiMessage(`Selecione qual status deseja alterar no roteiro ${selectedRoteiro.numero}.`);
      return;
    }

    if (action === "atualizar_status") {
      setStatusPickerMode("comercial");
      const itemLabel = selectedRoteiro.source === "Vendas" ? "venda" : "roteiro";
      appendAiMessage(`Selecione o novo status comercial da ${itemLabel} ${selectedRoteiro.numero}.`);
      return;
    }

    if (action === "atualizar_status_viagem") {
      setStatusPickerMode("viagem");
      appendAiMessage(`Selecione o novo status da viagem do roteiro ${selectedRoteiro.numero}.`);
      return;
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
      const itemLabel = selectedRoteiro.source === "Vendas" ? "da venda" : "do roteiro";
      appendAiMessage(`Status comercial ${itemLabel} atualizado com sucesso para ${updated.status}.`);
      setSelectedRoteiro(null);
      setSelectedCadastroAction(null);
      setStatusPickerMode(null);
    } catch (error) {
      const fallbackMessage =
        selectedRoteiro.source === "Vendas"
          ? "Não foi possível atualizar o status da venda."
          : "Não foi possível atualizar o status do roteiro.";
      appendAiMessage(error instanceof Error ? error.message : fallbackMessage);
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
      appendAiMessage(`Status da viagem atualizado com sucesso para ${updated.statusViagem || newStatusViagem}.`);
      setSelectedRoteiro(null);
      setSelectedCadastroAction(null);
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

  const handleOpenRoteiro = () => {
    if (!selectedRoteiro) {
      return;
    }

    window.open(selectedRoteiro.linkAbsolute, "_blank", "noopener,noreferrer");
  };

  const handleOpenResumo = () => {
    if (!selectedRoteiro) {
      return;
    }

    const { linkAbsolute } = buildResumoVendaLink(selectedRoteiro.numero);
    window.open(linkAbsolute, "_blank", "noopener,noreferrer");
  };

  return (
    <Card className={`${isMobile ? 'h-full' : 'h-[80vh]'} flex flex-col p-4`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bot className="w-6 h-6 text-blue-600" />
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
            <div className={`${message.sender === "ai" ? "max-w-xl bg-blue-100 text-blue-900" : "max-w-xs bg-white shadow-sm"} space-y-2 px-3 py-2 rounded-lg text-sm`}>
              {message.sender === "ai" ? renderMarkdown(message.text) : <p className="whitespace-pre-wrap">{message.text}</p>}
            </div>
          </div>
        ))}

        {isGeneratingItinerary && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-blue-100 px-3 py-2 text-sm text-blue-900" role="status" aria-live="polite">
              Estamos montando seu roteiro, isso pode levar alguns minutos.
            </div>
          </div>
        )}

        {startMenuStep === "main" && messages.length === 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Como deseja continuar?</p>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 w-full justify-start px-3 text-left"
                  onClick={() => handleStartMainOption("Consultas")}
                  disabled={isSending}
                >
                  Ver consultas
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 w-full justify-start px-3 text-left"
                  onClick={() => handleStartMainOption("IniciarConversa")}
                  disabled={isSending}
                >
                  Planejar viagem
                </Button>
              </div>
            </div>
          </div>
        )}

        {startMenuStep === "consultas" && messages.length === 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Selecione uma consulta:</p>
              <div className={optionGroupClass}>
                {["Leads", "Roteiros", "Vendas", "Cadastros"].map((option) => (
                  <Button
                    key={`consulta-${option}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={optionButtonClass}
                    onClick={() => handleConsultaOptionSelect(option as ConsultaOption)}
                    disabled={isSending}
                  >
                    {option}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {startMenuStep === "conversation_topic" && messages.length >= 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha o tipo de conversa:</p>
              <div className={optionGroupClass}>
                {conversationTopics.map((topic) => (
                  <Button
                    key={`conversation-topic-${topic}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={optionButtonClass}
                    onClick={() => handleConversationTopicSelect(topic)}
                    disabled={isSending || isLoadingDestinations}
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {startMenuStep === "destination" && messages.length >= 1 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-3">
              <p className="text-sm text-gray-700">Selecione o destino:</p>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Data da Viagem</p>
                <Input
                  type="date"
                  value={tripStartDate}
                  onChange={(event) => setTripStartDate(event.target.value)}
                  disabled={isSending || isLoadingDestinations}
                />
                <Input
                  type="date"
                  value={tripEndDate}
                  onChange={(event) => setTripEndDate(event.target.value)}
                  disabled={isSending || isLoadingDestinations}
                />
                {isTripDateRangeInvalid && <p className="text-xs text-red-500">A data final deve ser maior ou igual à data inicial.</p>}
              </div>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">País</p>
                <select
                  value={selectedCountry}
                  onChange={(event) => {
                    setSelectedCountry(event.target.value);
                    setSelectedState("");
                    setSelectedCity("");
                    setApiStates([]);
                    setApiCities([]);
                    setIsLoadingStates(false);
                    setIsLoadingCities(false);
                    setLocationLoadError("");
                  }}
                  disabled={isSending || isLoadingDestinations}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Selecione</option>
                  {countryOptions.map((option) => (
                    <option key={`country-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Estado</p>
                <select
                  value={selectedState}
                  onChange={(event) => {
                    setSelectedState(event.target.value);
                    setSelectedCity("");
                  }}
                  disabled={isSending || isLoadingDestinations || isLoadingStates || !selectedCountry}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">{isLoadingStates ? "Carregando estados..." : "Selecione"}</option>
                  {stateOptions.map((option) => (
                    <option key={`state-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Cidade</p>
                <select
                  value={selectedCity}
                  onChange={(event) => setSelectedCity(event.target.value)}
                  disabled={isSending || isLoadingDestinations || isLoadingCities || !selectedState}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">{isLoadingCities ? "Carregando cidades..." : "Selecione"}</option>
                  {cityOptions.map((option) => (
                    <option key={`city-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {locationLoadError && <p className="text-xs text-red-500">{locationLoadError}</p>}

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Viajantes</p>
                <select
                  value={tripTravelers}
                  onChange={(event) => setTripTravelers(event.target.value)}
                  disabled={isSending || isLoadingDestinations}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Selecione</option>
                  {travelerQuantityOptions.map((option) => (
                    <option key={`travelers-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Faixa de orçamento</p>
                <select
                  value={selectedBudgetRange}
                  onChange={(event) => setSelectedBudgetRange(event.target.value as BudgetRange | "")}
                  disabled={isSending || isLoadingDestinations}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Selecione</option>
                  {budgetRangeOptions.map((option) => (
                    <option key={`budget-range-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Perfil da viagem</p>
                <select
                  value={selectedPassengerProfile}
                  onChange={(event) => setSelectedPassengerProfile(event.target.value as PassengerProfile | "")}
                  disabled={isSending || isLoadingDestinations}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Selecione</option>
                  {passengerProfileOptions.map((option) => (
                    <option key={`passenger-profile-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-gray-600">Foco da viagem</p>
                <select
                  value={selectedTravelFocusPreset}
                  onChange={(event) => {
                    const nextValue = event.target.value as TravelFocusPreset | "";
                    setSelectedTravelFocusPreset(nextValue);
                    if (nextValue !== "Digitar manualmente") {
                      setCustomTravelFocus("");
                    }
                  }}
                  disabled={isSending || isLoadingDestinations}
                  className="h-9 w-full rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Selecione</option>
                  {travelFocusPresetOptions.map((option) => (
                    <option key={`travel-focus-${option}`} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {selectedTravelFocusPreset === "Digitar manualmente" && (
                  <Input
                    type="text"
                    value={customTravelFocus}
                    onChange={(event) => setCustomTravelFocus(event.target.value)}
                    placeholder="Digite o foco da viagem"
                    disabled={isSending || isLoadingDestinations}
                  />
                )}
              </div>

              <div className={optionGroupClass}>
                <Button
                  type="button"
                  size="sm"
                  className={`${isMobile ? "h-9 w-full" : "h-8 px-3"} bg-blue-600 hover:bg-blue-700`}
                  onClick={handleDestinationContinue}
                  disabled={!isTravelFormComplete || isSending || isLoadingDestinations}
                >
                  Continuar
                </Button>
              </div>
            </div>
          </div>
        )}

        {consultaChoices.length > 0 && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">{consultaChoicesTitle}: selecione uma opção</p>
              <div className={`${optionGroupClass} max-h-56 overflow-y-auto pr-1`}>
                {consultaChoices.map((choice) => (
                  <Button
                    key={`consulta-choice-${choice.label}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={isMobile ? "h-auto w-full justify-start px-3 py-2 text-left whitespace-normal" : "h-auto px-2 py-1 text-left whitespace-normal"}
                    onClick={() => handleConsultaChoiceSelect(choice)}
                    disabled={isSending}
                  >
                    {choice.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedRoteiro && selectedRoteiro.source === "Roteiros" && statusPickerMode === null && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <div className={optionGroupClass}>
                <Button type="button" variant="outline" size="sm" className={optionButtonClass} onClick={handleOpenRoteiro} disabled={isSending}>
                  Abrir Roteiro
                </Button>
                <Button type="button" variant="outline" size="sm" className={optionButtonClass} onClick={() => handleRoteiroQuickAction("alterar_status")} disabled={isSending}>
                  Alterar status
                </Button>
              </div>
            </div>
          </div>
        )}

        {selectedRoteiro && selectedRoteiro.source === "Vendas" && statusPickerMode === null && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <div className={optionGroupClass}>
                <Button type="button" variant="outline" size="sm" className={optionButtonClass} onClick={handleOpenResumo} disabled={isSending}>
                  Abrir Resumo
                </Button>
                <Button type="button" variant="outline" size="sm" className={optionButtonClass} onClick={() => handleRoteiroQuickAction("atualizar_status")} disabled={isSending}>
                  Alterar status
                </Button>
              </div>
            </div>
          </div>
        )}

        {selectedRoteiro && selectedRoteiro.source === "Roteiros" && statusPickerMode === "menu" && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha qual status deseja alterar:</p>
              <div className={optionGroupClass}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={optionButtonClass}
                  onClick={() => handleRoteiroQuickAction("atualizar_status")}
                  disabled={isSending}
                >
                  Comercial
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={optionButtonClass}
                  onClick={() => handleRoteiroQuickAction("atualizar_status_viagem")}
                  disabled={isSending}
                >
                  Viagem
                </Button>
              </div>
            </div>
          </div>
        )}

        {selectedCadastroAction && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={optionButtonClass}
                onClick={handleOpenCadastro}
                disabled={isSending}
              >
                {selectedCadastroAction.label}
              </Button>
            </div>
          </div>
        )}

        {selectedRoteiro && (selectedRoteiro.source === "Roteiros" || selectedRoteiro.source === "Vendas") && statusPickerMode === "comercial" && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha o novo status comercial:</p>
              <div className={optionGroupClass}>
                {roteiroStatusOptions.map((status) => (
                  <Button
                    key={`roteiro-status-${status}`}
                    type="button"
                    variant={selectedRoteiro.status === status ? "default" : "outline"}
                    size="sm"
                    className={optionButtonClass}
                    onClick={() => handleRoteiroStatusSelect(status)}
                    disabled={isSending}
                  >
                    {status}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedRoteiro && selectedRoteiro.source === "Roteiros" && statusPickerMode === "viagem" && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Escolha o novo status da viagem:</p>
              <div className={optionGroupClass}>
                {roteiroStatusViagemOptions.map((statusViagem) => (
                  <Button
                    key={`roteiro-status-viagem-${statusViagem}`}
                    type="button"
                    variant={selectedRoteiro.statusViagem === statusViagem ? "default" : "outline"}
                    size="sm"
                    className={optionButtonClass}
                    onClick={() => handleRoteiroStatusViagemSelect(statusViagem)}
                    disabled={isSending}
                  >
                    {statusViagem}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}

        {shouldShowContextualQuickReply && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <div className="space-y-2">
                {currentContextualQuestion && (
                  <div key={`contextual-group-${currentContextualQuestion.key}`} className="space-y-1">
                    <p className="text-xs text-gray-600">{currentContextualQuestion.label}</p>
                    {currentContextualQuestion.key === "period" ? (
                      <div className="grid grid-cols-1 gap-2">
                        <Input
                          type="text"
                          value={periodStartDate}
                          onChange={(event) => handlePeriodDateChange(event.target.value, periodEndDate)}
                          placeholder="dd/mm/aaaa"
                          disabled={isSending}
                        />
                        <Input
                          type="text"
                          value={periodEndDate}
                          onChange={(event) => handlePeriodDateChange(periodStartDate, event.target.value)}
                          placeholder="dd/mm/aaaa"
                          disabled={isSending}
                        />
                        {isPeriodFormatInvalid && <p className="text-xs text-red-500">Use o formato dd/mm/aaaa.</p>}
                        {isPeriodRangeInvalid && <p className="text-xs text-red-500">A data final deve ser maior ou igual à data inicial.</p>}
                      </div>
                    ) : (
                      <div className={optionGroupClass}>
                        {currentContextualQuestion.options.map((option) => {
                          const isSelected = quickContext[currentContextualQuestion.key].toLowerCase() === option.toLowerCase();
                          return (
                            <Button
                              key={`contextual-${currentContextualQuestion.key}-${option}`}
                              type="button"
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              className={optionButtonClass}
                              onClick={() => handleContextualOptionSelect(currentContextualQuestion.key, option)}
                              disabled={isSending}
                            >
                              {option}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
                <Button
                  type="button"
                  size="sm"
                  className={`${isMobile ? "h-9 w-full" : "h-8 px-3"} bg-blue-600 hover:bg-blue-700`}
                  onClick={handleContextualContinue}
                  disabled={isSending || !isCurrentQuestionAnswered || isPeriodFormatInvalid || isPeriodRangeInvalid}
                >
                  Continuar
                </Button>
              </div>
            </div>
          </div>
        )}

        {shouldShowCategoricalQuickReply && matchedCategoricalIntent && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">{matchedCategoricalIntent.title}: escolha uma opção</p>
              <div className={optionGroupClass}>
                {matchedCategoricalIntent.options.map((option) => (
                  <Button
                    key={`categorical-${matchedCategoricalIntent.id}-${option}`}
                    type="button"
                    variant="outline"
                    size="sm"
                    className={optionButtonClass}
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
                  className={optionButtonClass}
                  onClick={() => setDismissedContextualPromptIndex(lastAiMessageIndex)}
                  disabled={isSending}
                >
                  Digitar manualmente
                </Button>
              </div>
            </div>
          </div>
        )}

        {shouldShowRoteiroFormQuickReply && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Quer agilizar? Abra o formulário de roteiro:</p>
              <div className={optionGroupClass}>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className={`${optionButtonClass} bg-blue-600 hover:bg-blue-700`}
                  onClick={() => {
                    void handleConversationTopicSelect("Fazer Roteiro");
                  }}
                  disabled={isSending || isLoadingDestinations}
                >
                  Fazer Roteiro
                </Button>
              </div>
            </div>
          </div>
        )}

        {shouldShowCostEstimateQuickReply && (
          <div className="flex justify-start">
            <div className="max-w-xs rounded-lg bg-white shadow-sm px-3 py-2 space-y-2">
              <p className="text-sm text-gray-700">Quer agilizar? Abra o formulário para estimar custos:</p>
              <div className={optionGroupClass}>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className={`${optionButtonClass} bg-blue-600 hover:bg-blue-700`}
                  onClick={() => {
                    void sendMessage("Quero estimar os custos da viagem considerando o contexto da conversa.");
                  }}
                  disabled={isSending || isLoadingDestinations}
                >
                  Estimar custos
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
