export type CategoricalIntent = {
  id: string;
  title: string;
  options: string[];
  requiredTerms: string[];
  triggerPattern: RegExp;
  buildReply: (option: string) => string;
};

export const categoricalIntents: CategoricalIntent[] = [
  {
    id: "travel_focus",
    title: "Foco da viagem",
    options: ["Compras", "Gastronomia", "Passeios"],
    requiredTerms: ["compras", "gastronomia", "passeios"],
    triggerPattern: /\bfoco\b|\bprefere\b/,
    buildReply: (option) => `Prefiro foco em ${option.toLowerCase()}.`,
  },
  {
    id: "stay_type",
    title: "Tipo de hospedagem",
    options: ["Hotel", "Hostel", "Apartamento", "Resort"],
    requiredTerms: ["hospedagem"],
    triggerPattern: /\btipo\b|\bprefer\w*\b/,
    buildReply: (option) => `Prefiro hospedagem em ${option.toLowerCase()}.`,
  },
  {
    id: "transport_mode",
    title: "Meio de transporte",
    options: ["Aviao", "Onibus", "Carro", "Misto"],
    requiredTerms: ["transporte"],
    triggerPattern: /\bmeio\b|\bprefer\w*\b/,
    buildReply: (option) => `Prefiro ir de ${option.toLowerCase()}.`,
  },
  {
    id: "itinerary_style",
    title: "Estilo de roteiro",
    options: ["Tranquilo", "Equilibrado", "Intenso"],
    requiredTerms: ["roteiro"],
    triggerPattern: /\bestilo\b|\bprefer\w*\b/,
    buildReply: (option) => `Prefiro um roteiro ${option.toLowerCase()}.`,
  },
];

