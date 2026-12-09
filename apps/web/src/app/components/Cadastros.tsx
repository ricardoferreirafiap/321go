import { API_CONFIG } from "../data/apiConfig";
import { Users, UserPlus, Package, CheckSquare, Briefcase } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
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
    <div className="w-full pb-16 sm:pb-0">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Cadastros</h1>
      <p className="text-sm sm:text-base text-gray-500 mb-5 sm:mb-8">
        Gerencie todos os cadastros do sistema
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-5 lg:gap-3">
        {cadastroOptions.map((option) => {
          const Icon = option.icon;
          const count = counts ? counts[option.countKey] : null;
          const ativo = location.pathname === option.route || (location.pathname === "/cadastros" && option.route.endsWith("/clientes"));

          return (
            <Card
              key={option.title}
              onClick={() => navigate(option.route)}
              className={`cursor-pointer bg-white transition-all hover:border-blue-300 hover:shadow-md active:scale-[0.99] ${ativo ? option.activeBgColor : ""}`}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 pb-2 pt-4">
                <CardTitle className="text-sm font-medium text-gray-900">{option.title}</CardTitle>
                <div className="flex items-center gap-2">
                  <Icon className={`h-5 w-5 ${option.color}`} />
                  {count !== null && (
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${option.bgColor} ${option.color}`}>
                      {count.toLocaleString("pt-BR")}
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <p className="text-sm leading-relaxed text-gray-500">{option.description}</p>
              </CardContent>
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