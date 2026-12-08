import { API_CONFIG } from "../data/apiConfig";
import { Users, UserPlus, Package, CheckSquare, Briefcase } from "lucide-react";
import { Card } from "./ui/card";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useEffect, useState } from "react";

interface Counts {
  clientes: number;
  fornecedores: number;
  produtos: number;
  tarefas: number;
  funcionarios: number;
}

const API_BASE_URL = API_CONFIG.apiBase;

const cadastroOptions = [
  {
    icon: Users,
    title: "Clientes",
    description: "Gerenciar cadastro de clientes",
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    activeBgColor: "border-blue-500 bg-blue-50/40",
    countKey: "clientes" as keyof Counts,
    route: "/cadastros/clientes",
  },
  {
    icon: UserPlus,
    title: "Fornecedores",
    description: "Gerenciar fornecedores",
    color: "text-green-600",
    bgColor: "bg-green-100",
    activeBgColor: "border-green-500 bg-green-50/40",
    countKey: "fornecedores" as keyof Counts,
    route: "/cadastros/fornecedores",
  },
  {
    icon: Package,
    title: "Produtos",
    description: "Cadastro de produtos e serviços",
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    activeBgColor: "border-purple-500 bg-purple-50/40",
    countKey: "produtos" as keyof Counts,
    route: "/cadastros/produtos",
  },
  {
    icon: CheckSquare,
    title: "Tarefas",
    description: "Gerenciar tarefas e atividades",
    color: "text-indigo-600",
    bgColor: "bg-indigo-100",
    activeBgColor: "border-indigo-500 bg-indigo-50/40",
    countKey: "tarefas" as keyof Counts,
    route: "/cadastros/tarefas",
  },
  {
    icon: Briefcase,
    title: "Funcionários",
    description: "Gerencie os usuários e colaboradores.",
    color: "text-teal-600",
    bgColor: "bg-teal-100",
    activeBgColor: "border-teal-500 bg-teal-50/40",
    countKey: "funcionarios" as keyof Counts,
    route: "/cadastros/funcionario",
  },
];

export default function Cadastros() {
  const navigate = useNavigate();
  const location = useLocation();
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/counts`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Counts) => setCounts(data))
      .catch(() => {/* silencia erro — os cards ficam sem contagem */});
  }, []);

  return (
    <div className="w-full max-w-6xl mx-auto pb-16 sm:pb-0">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 text-center sm:text-left">Cadastros</h1>
      <p className="text-sm sm:text-base text-gray-500 mb-5 sm:mb-8 text-center sm:text-left">
        Gerencie todos os cadastros do sistema
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {cadastroOptions.map((option) => {
          const Icon = option.icon;
          const count = counts ? counts[option.countKey] : null;
          const ativo = location.pathname === option.route || (location.pathname === "/cadastros" && option.route.endsWith("/clientes"));

          return (
            <Card
              key={option.title}
              onClick={() => navigate(option.route)}
              className={`p-4 sm:p-6 hover:shadow-lg transition-all cursor-pointer hover:border-blue-300 active:scale-[0.99] min-h-[148px] ${ativo ? option.activeBgColor : ""}`}
            >
              <div className="flex items-center justify-between mb-3 sm:mb-4 gap-3">
                <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg ${option.bgColor} flex items-center justify-center flex-shrink-0`}>
                  <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${option.color}`} />
                </div>
                {count !== null && (
                  <span className={`text-xs sm:text-sm font-bold px-2.5 sm:px-3 py-1 rounded-full ${option.bgColor} ${option.color}`}>
                    {count.toLocaleString("pt-BR")}
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-gray-900 mb-1.5 sm:mb-2 text-base sm:text-base">{option.title}</h3>
              <p className="text-sm sm:text-sm text-gray-500 leading-relaxed">{option.description}</p>
            </Card>
          );
        })}
      </div>

      <section className="mt-5 sm:mt-8">
        <Outlet />
      </section>
    </div>
  );
}