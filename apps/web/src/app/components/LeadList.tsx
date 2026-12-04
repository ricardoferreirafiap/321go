import { useState, useMemo, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { Plus, Edit2, X, ArrowUp, ArrowDown } from "lucide-react";
import { Card } from "./ui/card";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Label } from "./ui/label";
import { toast } from "sonner";
import { listarFuncionarios, type Funcionario } from "../data/funcionariosApi";
import { API_CONFIG } from "../data/apiConfig";
import {
  atualizarLead,
  criarLead,
  LeadsApiError,
  listarLeads,
  type Lead,
  type LeadPayload,
  type StatusCrm,
  type StatusLead,
} from "../data/leadsApi";

const leadVazio = (): LeadPayload => ({
  nome: "",
  email: "",
  whatsapp: "",
  status: "Novo",
  statusCrm: "Novo Lead",
  viagens: 0,
  criadoEm: new Date().toISOString().split("T")[0],
  atendente: "",
});

const textoSeguro = (value: unknown): string => (typeof value === "string" ? value : "");

const leadParaFormulario = (lead: Lead): LeadPayload => ({
  nome: textoSeguro(lead.nome),
  email: textoSeguro(lead.email),
  whatsapp: textoSeguro(lead.whatsapp),
  status: lead.status,
  statusCrm: lead.statusCrm,
  viagens: lead.viagens,
  criadoEm: lead.criadoEm,
  atendente: textoSeguro(lead.atendente),
});

const statusConfig: Record<StatusLead, { bg: string; cor: string }> = {
  "Novo": { bg: "bg-blue-100", cor: "text-blue-700" },
  "Em Contato": { bg: "bg-yellow-100", cor: "text-yellow-700" },
  "Qualificado": { bg: "bg-purple-100", cor: "text-purple-700" },
  "Perdido": { bg: "bg-red-100", cor: "text-red-600" },
  "Vendido": { bg: "bg-green-100", cor: "text-green-700" },
};

const allStatus: StatusLead[] = ["Novo", "Em Contato", "Qualificado", "Perdido", "Vendido"];
const allCrmStatus: StatusCrm[] = ["Novo Lead", "Qualificação", "Reunião", "Follow-ups", "Pagos", "Nutrição", "Finalizados"];
const SAVE_VISUAL_TIMEOUT_MS = 20000;
const SAVE_HARD_TIMEOUT_MS = 30000;
const SAVE_EMERGENCY_TIMEOUT_MS = 45000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timerId = window.setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);

    promise
      .then((value) => resolve(value))
      .catch((error) => reject(error))
      .finally(() => window.clearTimeout(timerId));
  });
}

export default function LeadList() {
  const location = useLocation();
  const navigate = useNavigate();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [funcionariosAtivos, setFuncionariosAtivos] = useState<Funcionario[]>([]);
  const [filtroNome, setFiltroNome] = useState("");
  const [filtroEmail, setFiltroEmail] = useState("");
  const [filtroWhatsapp, setFiltroWhatsapp] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"Todos" | StatusLead>("Todos");
  const [filtroAtendente, setFiltroAtendente] = useState<"Todos" | string>("Todos");
  const [modalAberto, setModalAberto] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Lead; direction: 'asc' | 'desc' } | null>({ key: 'criadoEm', direction: 'desc' });
  const [editando, setEditando] = useState<Lead | null>(null);
  const [form, setForm] = useState<LeadPayload>(leadVazio());
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [salvamentoDemorado, setSalvamentoDemorado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function carregarDados() {
    try {
      setErro(null);
      const [listaLeads, funcionarios] = await Promise.all([listarLeads(), listarFuncionarios()]);
      setLeads(listaLeads);
      setFuncionariosAtivos(funcionarios.filter((funcionario) => funcionario.status === "Ativo"));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Erro ao carregar leads.");
      setLeads([]);
      setFuncionariosAtivos([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  useEffect(() => {
    const state = location.state as { editLeadId?: number };
    if (state?.editLeadId) {
      const leadToEdit = leads.find(l => l.id === state.editLeadId);
      if (leadToEdit) {
        abrirEdicao(leadToEdit);
        // Limpa o state da navegação para não reabrir o modal ao atualizar a página
        navigate(location.pathname, { replace: true });
      }
    }
  }, [location.state, leads]);

  const atendentesDisponiveis = useMemo(() => {
    const nomesFuncionarios = funcionariosAtivos.map((funcionario) => funcionario.name).filter(Boolean);
    const nomesLeads = leads.map((lead) => lead.atendente).filter(Boolean);
    return Array.from(new Set([...nomesFuncionarios, ...nomesLeads])).sort((a, b) => a.localeCompare(b));
  }, [funcionariosAtivos, leads]);

  const leadsFiltrados = leads.filter((lead) => {
    const matchNome = filtroNome ? lead.nome.toLowerCase().includes(filtroNome.toLowerCase()) : true;
    const matchEmail = filtroEmail ? textoSeguro(lead.email).toLowerCase().includes(filtroEmail.toLowerCase()) : true;
    const matchWhatsapp = filtroWhatsapp ? textoSeguro(lead.whatsapp).includes(filtroWhatsapp) : true;
    const matchStatus = filtroStatus === "Todos" || lead.status === filtroStatus;
    const matchAtendente = filtroAtendente === "Todos" || textoSeguro(lead.atendente) === filtroAtendente;
    return matchNome && matchEmail && matchWhatsapp && matchStatus && matchAtendente;
  });

  const sortedLeads = useMemo(() => {
    let sortableItems = [...leadsFiltrados];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [leadsFiltrados, sortConfig]);

  const requestSort = (key: keyof Lead) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  function abrirNovo() {
    setEditando(null);
    setForm(leadVazio());
    setModalAberto(true);
  }

  function abrirEdicao(lead: Lead) {
    setEditando(lead);
    setForm(leadParaFormulario(lead));
    setModalAberto(true);
  }

  function fecharModal() {
    setModalAberto(false);
    setEditando(null);
  }

  async function salvar() {
    if (!form.nome.trim()) return;
    const startedAt = Date.now();
    console.log(`[LeadList] Iniciando salvamento (${editando ? "edicao" : "criacao"})`);
    setSalvando(true);
    setSalvamentoDemorado(false);
    setErro(null);
    let concluded = false;
    const visualTimeoutId = window.setTimeout(() => {
      setSalvamentoDemorado(true);
    }, SAVE_VISUAL_TIMEOUT_MS);
    const heartbeatIntervalId = window.setInterval(() => {
      console.warn('[LeadList] Salvamento ainda em andamento', {
        modo: editando ? 'edicao' : 'criacao',
        leadId: editando?.id,
        elapsedMs: Date.now() - startedAt,
      });
    }, 5000);
    const emergencyTimeoutId = window.setTimeout(() => {
      if (concluded) return;
      console.error('[LeadList] Timeout de emergencia no salvamento', {
        modo: editando ? 'edicao' : 'criacao',
        leadId: editando?.id,
        elapsedMs: Date.now() - startedAt,
      });
      setErro(`Timeout de emergência após ${SAVE_EMERGENCY_TIMEOUT_MS / 1000}s. Abra o console e verifique logs [LeadList] e [leadsApi].`);
      setSalvando(false);
      setSalvamentoDemorado(false);
    }, SAVE_EMERGENCY_TIMEOUT_MS);

    try {
      const payload: LeadPayload = {
        nome: textoSeguro(form.nome).trim(),
        email: textoSeguro(form.email).trim(),
        whatsapp: textoSeguro(form.whatsapp).trim(),
        status: form.status,
        statusCrm: form.statusCrm,
        viagens: Math.max(0, Number(form.viagens || 0)),
        criadoEm: form.criadoEm || new Date().toISOString().split("T")[0],
        atendente: textoSeguro(form.atendente).trim(),
      };

      console.info('[LeadList] Fluxo de salvar lead', {
        modo: editando ? 'edicao' : 'criacao',
        leadId: editando?.id,
        apiBase: API_CONFIG.apiBase,
        payload,
      });

      if (editando) {
        const atualizado = await withTimeout(
          atualizarLead(editando.id, payload),
          SAVE_HARD_TIMEOUT_MS,
          `Timeout ao salvar lead (>${SAVE_HARD_TIMEOUT_MS / 1000}s). Verifique backend/API URL.`,
        );
        setLeads((prev) => prev.map((lead) => (lead.id === editando.id ? atualizado : lead)));
        toast.success("Lead salvo com sucesso.");
      } else {
        const criado = await withTimeout(
          criarLead(payload),
          SAVE_HARD_TIMEOUT_MS,
          `Timeout ao criar lead (>${SAVE_HARD_TIMEOUT_MS / 1000}s). Verifique backend/API URL.`,
        );
        setLeads((prev) => [criado, ...prev]);
        toast.success("Lead criado com sucesso.");
      }

      console.log(`[LeadList] Salvamento concluido em ${Date.now() - startedAt}ms`);
      fecharModal();
    } catch (error) {
      console.warn(`[LeadList] Erro ao salvar apos ${Date.now() - startedAt}ms`, error);
      console.error('[LeadList] Contexto da tentativa de salvamento', {
        modo: editando ? 'edicao' : 'criacao',
        leadId: editando?.id,
        elapsedMs: Date.now() - startedAt,
        form,
      });
      if (error instanceof LeadsApiError) {
        const { requestId, status, url } = error.details;
        console.error('[LeadList] Detalhes da falha de API', error.details);
        setErro(`${error.message} (requestId: ${requestId}${status ? `, status: ${status}` : ''}, url: ${url})`);
      } else {
        setErro(error instanceof Error ? error.message : "Erro ao salvar lead.");
      }
    } finally {
      concluded = true;
      window.clearTimeout(visualTimeoutId);
      window.clearTimeout(emergencyTimeoutId);
      window.clearInterval(heartbeatIntervalId);
      setSalvando(false);
      setSalvamentoDemorado(false);
    }
  }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Lista de Leads</h1>
          <p className="text-sm text-gray-500 mt-1">{carregando ? "Carregando..." : `${leads.length} leads no total`}</p>
        </div>
        <Button onClick={abrirNovo} className="flex w-full items-center justify-center gap-2 bg-blue-600 text-white hover:bg-blue-700 sm:w-auto">
          <Plus className="w-4 h-4" />
          Novo Lead
        </Button>
      </div>

      {/* Filtros */}
      <Card className="p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Input placeholder="Nome..." value={filtroNome} onChange={(e) => setFiltroNome(e.target.value)} />
          <Input placeholder="Email..." value={filtroEmail} onChange={(e) => setFiltroEmail(e.target.value)} />
          <Input placeholder="Whatsapp..." value={filtroWhatsapp} onChange={(e) => setFiltroWhatsapp(e.target.value)} />
          <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value as any)} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm">
            <option value="Todos">Todos Status</option>
            {allStatus.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filtroAtendente} onChange={(e) => setFiltroAtendente(e.target.value)} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm">
            <option value="Todos">Todos Atendentes</option>
            {atendentesDisponiveis.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </Card>

      {erro && (
        <Card className="mb-4 border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {erro}
        </Card>
      )}

      {/* Lista mobile */}
      <div className="space-y-3 md:hidden">
        {sortedLeads.map((lead) => (
          <Card key={lead.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-gray-900 truncate">{lead.nome}</p>
                <p className="text-sm text-gray-500 truncate">{lead.email || "Sem email"}</p>
                <p className="text-sm text-gray-500">{lead.whatsapp || "Sem whatsapp"}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => abrirEdicao(lead)} className="h-8 w-8 shrink-0 text-blue-600 hover:text-blue-600">
                <Edit2 className="w-4 h-4" />
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <Badge className={`${statusConfig[lead.status].bg} ${statusConfig[lead.status].cor} hover:${statusConfig[lead.status].bg}`}>
                {lead.status}
              </Badge>
              <span>Viagens: {lead.viagens}</span>
              <span>Criado em: {new Date(lead.criadoEm).toLocaleDateString('pt-BR')}</span>
            </div>
          </Card>
        ))}
        {!carregando && sortedLeads.length === 0 && (
          <Card className="px-4 py-8 text-center text-sm text-gray-500">
            Nenhum lead encontrado.
          </Card>
        )}
      </div>

      {/* Tabela de Leads */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr className="text-left text-gray-600 font-semibold">
                <th className="px-4 py-3"><button onClick={() => requestSort('nome')} className="flex items-center gap-1">Nome {sortConfig?.key === 'nome' && (sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button></th>
                <th className="px-4 py-3 hidden lg:table-cell"><button onClick={() => requestSort('email')} className="flex items-center gap-1">Email {sortConfig?.key === 'email' && (sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button></th>
                <th className="px-4 py-3"><button onClick={() => requestSort('status')} className="flex items-center gap-1">Status {sortConfig?.key === 'status' && (sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button></th>
                <th className="px-4 py-3 hidden md:table-cell text-center"><button onClick={() => requestSort('viagens')} className="flex items-center gap-1 mx-auto">Viagens {sortConfig?.key === 'viagens' && (sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button></th>
                <th className="px-4 py-3 hidden md:table-cell"><button onClick={() => requestSort('criadoEm')} className="flex items-center gap-1">Criado em {sortConfig?.key === 'criadoEm' && (sortConfig.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}</button></th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {sortedLeads.map((lead) => (
                <tr key={lead.id} className="border-b border-gray-100 hover:bg-blue-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{lead.nome}</div>
                    <div className="text-gray-500 lg:hidden">{lead.email}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{lead.email}</td>
                  <td className="px-4 py-3">
                    <Badge className={`${statusConfig[lead.status].bg} ${statusConfig[lead.status].cor} hover:${statusConfig[lead.status].bg}`}>
                      {lead.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-500 hidden md:table-cell">{lead.viagens}</td>
                  <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{new Date(lead.criadoEm).toLocaleDateString('pt-BR')}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => abrirEdicao(lead)} className="h-8 w-8 text-blue-600 hover:text-blue-600">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!carregando && sortedLeads.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">
                    Nenhum lead encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal de Cadastro/Edição */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-lg bg-white p-4 shadow-xl sm:mx-4 sm:max-h-[85vh] sm:max-w-2xl sm:rounded-lg sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">{editando ? "Editar Lead" : "Novo Lead"}</h2>
              <Button variant="ghost" size="icon" onClick={fecharModal} className="h-8 w-8 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="grid gap-4">
              <div>
                <Label htmlFor="nome">Nome *</Label>
                <Input id="nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Nome do lead" className="mt-1" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="lead@email.com" className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="whatsapp">Whatsapp</Label>
                  <div className="relative mt-1">
                    <Input
                      id="whatsapp"
                      value={form.whatsapp}
                      onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                      placeholder="(00) 00000-0000"
                      className="pr-10"
                    />
                    {form.whatsapp && (
                      <a href={`https://wa.me/${form.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" title="Abrir no WhatsApp" className="absolute inset-y-0 right-0 flex items-center pr-3 text-green-600 hover:text-green-700">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="status">Status</Label>
                  <select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as StatusLead })} className="mt-1 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm">
                    {allStatus.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="statusCrm">Status CRM</Label>
                  <select id="statusCrm" value={form.statusCrm} onChange={(e) => setForm({ ...form, statusCrm: e.target.value as StatusCrm })} className="mt-1 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm">
                    {allCrmStatus.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="atendente">Atendente</Label>
                  <Input
                    id="atendente"
                    value={form.atendente}
                    onChange={(e) => setForm({ ...form, atendente: e.target.value })}
                    placeholder="Selecione ou digite outro atendente"
                    className="mt-1"
                    list="atendentes-list"
                  />
                  <datalist id="atendentes-list">
                    {funcionariosAtivos.map((funcionario) => (
                      <option key={funcionario.id} value={funcionario.name} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="viagens">Nº de Viagens</Label>
                  <Input id="viagens" type="number" min="0" value={form.viagens} onChange={(e) => setForm({ ...form, viagens: parseInt(e.target.value) || 0 })} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="criadoEm">Criado em</Label>
                  <Input id="criadoEm" type="date" value={form.criadoEm} onChange={(e) => setForm({ ...form, criadoEm: e.target.value })} className="mt-1" />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={fecharModal} disabled={salvando} className="w-full sm:w-auto">Cancelar</Button>
              <Button onClick={salvar} disabled={salvando || !form.nome.trim()} className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto">
                {salvando ? (salvamentoDemorado ? "Ainda salvando..." : "Salvando...") : editando ? "Salvar Alterações" : "Criar Lead"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}