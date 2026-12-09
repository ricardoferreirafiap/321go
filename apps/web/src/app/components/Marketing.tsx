import { Mail, Share2, Target, TrendingUp } from "lucide-react";
import { Card } from "./ui/card";

export default function Marketing() {
  const campaigns = [
    {
      name: "Campanha de Verão 2026",
      status: "Ativa",
      reach: "12.5K",
      engagement: "8.2%",
      statusColor: "bg-green-500",
    },
    {
      name: "Promoção Dia dos Pais",
      status: "Agendada",
      reach: "-",
      engagement: "-",
      statusColor: "bg-blue-500",
    },
    {
      name: "Newsletter Mensal",
      status: "Ativa",
      reach: "8.3K",
      engagement: "12.5%",
      statusColor: "bg-green-500",
    },
  ];

  const marketingTools = [
    {
      icon: Mail,
      title: "E-mail Marketing",
      description: "Envie campanhas por e-mail",
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      icon: Share2,
      title: "Redes Sociais",
      description: "Gerencie suas redes sociais",
      color: "text-purple-600",
      bgColor: "bg-purple-100",
    },
    {
      icon: Target,
      title: "Campanhas",
      description: "Crie e gerencie campanhas",
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      icon: TrendingUp,
      title: "Análise",
      description: "Métricas e desempenho",
      color: "text-orange-600",
      bgColor: "bg-orange-100",
    },
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">Marketing</h1>
        <p className="text-sm text-gray-600 md:text-base">Gerencie suas campanhas e estratégias de marketing</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
        {marketingTools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Card
              key={tool.title}
              className="cursor-pointer p-4 transition-shadow hover:shadow-lg md:p-6"
            >
              <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg ${tool.bgColor} md:mb-4 md:h-12 md:w-12`}>
                <Icon className={`w-6 h-6 ${tool.color}`} />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">{tool.title}</h3>
              <p className="text-sm text-gray-600">{tool.description}</p>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 md:p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Campanhas Recentes</h3>
        <div className="space-y-3 md:hidden">
          {campaigns.map((campaign) => (
            <div key={campaign.name} className="rounded-lg border border-gray-200 p-3">
              <p className="font-medium text-gray-900">{campaign.name}</p>
              <div className="mt-2 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">Status</p>
                  <span className="inline-flex items-center gap-1">
                    <span className={`h-2 w-2 rounded-full ${campaign.statusColor}`}></span>
                    <span className="text-gray-700">{campaign.status}</span>
                  </span>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">Alcance</p>
                  <p className="text-gray-700">{campaign.reach}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500">Engajamento</p>
                  <p className="text-gray-700">{campaign.engagement}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Campanha</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Alcance</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Engajamento</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.name} className="border-b last:border-b-0">
                  <td className="py-3 px-4 font-medium text-gray-900">{campaign.name}</td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${campaign.statusColor}`}></span>
                      <span className="text-sm text-gray-600">{campaign.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{campaign.reach}</td>
                  <td className="py-3 px-4 text-gray-600">{campaign.engagement}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
