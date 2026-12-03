type SectionKey =
  | 'titulo'
  | 'resumo'
  | 'sugestoes_principais'
  | 'dia_a_dia_sugerido'
  | 'compras_na_cidade'
  | 'estimativa_de_custos'
  | 'hospedagem_por_faixa_de_orcamento'
  | 'dicas_praticas'
  | 'checklist_final';

export type ParsedRoteiroCompleto = {
  secoes: Record<SectionKey, string[]>;
  estimativaDeCustos: {
    transporte: string;
    demaisItens: Record<string, string>;
  };
  dicasPraticas: {
    transporte: string;
    melhoresHorarios: string;
    seguranca: string;
    faixaDePrecos: string;
    clima: string;
    documentos: string;
    conectividade: string;
    demaisItens: Record<string, string>;
  };
};

const SECTION_HEADERS: Array<{ key: SectionKey; label: string }> = [
  { key: 'titulo', label: 'titulo' },
  { key: 'resumo', label: 'resumo' },
  { key: 'sugestoes_principais', label: 'sugestoes principais' },
  { key: 'dia_a_dia_sugerido', label: 'dia a dia sugerido' },
  { key: 'compras_na_cidade', label: 'compras na cidade' },
  { key: 'estimativa_de_custos', label: 'estimativa de custos' },
  { key: 'hospedagem_por_faixa_de_orcamento', label: 'hospedagem por faixa de orcamento' },
  { key: 'dicas_praticas', label: 'dicas praticas' },
  { key: 'checklist_final', label: 'checklist final' },
];

function normalizeText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\*+/g, '')
    .trim()
    .toLowerCase();
}

function removeLeadingListMarker(value: string): string {
  return value.replace(/^[-*•]\s*/, '').replace(/^\d+\s*[.)-]\s*/, '').trim();
}

function parseSectionHeaderLine(line: string): { key: SectionKey; inlineContent: string } | null {
  const cleanedLine = removeLeadingListMarker(String(line || '').trim());
  const normalized = normalizeText(cleanedLine);

  for (const section of SECTION_HEADERS) {
    if (normalized === section.label) {
      return { key: section.key, inlineContent: '' };
    }

    const prefix = `${section.label}:`;
    if (normalized.startsWith(prefix)) {
      const inlineContent = cleanedLine.slice(cleanedLine.indexOf(':') + 1).trim();
      return { key: section.key, inlineContent };
    }
  }

  return null;
}

function parseKeyValueLines(lines: string[]): Record<string, string> {
  const parsed: Record<string, string> = {};

  for (const line of lines) {
    const cleanedLine = removeLeadingListMarker(line);
    if (!cleanedLine) continue;

    const separatorIndex = cleanedLine.indexOf(':');
    if (separatorIndex <= 0) continue;

    const key = normalizeText(cleanedLine.slice(0, separatorIndex));
    const value = cleanedLine.slice(separatorIndex + 1).trim();

    if (!key || !value) continue;
    parsed[key] = value;
  }

  return parsed;
}

function createEmptySections(): Record<SectionKey, string[]> {
  return {
    titulo: [],
    resumo: [],
    sugestoes_principais: [],
    dia_a_dia_sugerido: [],
    compras_na_cidade: [],
    estimativa_de_custos: [],
    hospedagem_por_faixa_de_orcamento: [],
    dicas_praticas: [],
    checklist_final: [],
  };
}

export function parseRoteiroCompleto(texto: string): ParsedRoteiroCompleto {
  const secoes = createEmptySections();
  const linhas = String(texto || '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => String(line || '').trim())
    .filter(Boolean);

  let secaoAtual: SectionKey | null = null;

  for (const linha of linhas) {
    const sectionHeader = parseSectionHeaderLine(linha);
    if (sectionHeader) {
      secaoAtual = sectionHeader.key;
      if (sectionHeader.inlineContent) {
        secoes[secaoAtual].push(sectionHeader.inlineContent);
      }
      continue;
    }

    if (!secaoAtual) {
      continue;
    }

    secoes[secaoAtual].push(removeLeadingListMarker(linha));
  }

  const custosMap = parseKeyValueLines(secoes.estimativa_de_custos);
  const dicasMap = parseKeyValueLines(secoes.dicas_praticas);

  const custoTransporte =
    custosMap['custo de transporte'] ||
    custosMap['transporte'] ||
    '';

  const dicasPraticas = {
    transporte: dicasMap['transporte'] || '',
    melhoresHorarios: dicasMap['melhores horarios'] || '',
    seguranca: dicasMap['seguranca'] || '',
    faixaDePrecos: dicasMap['faixa de precos'] || '',
    clima: dicasMap['clima'] || '',
    documentos: dicasMap['documentos'] || '',
    conectividade: dicasMap['conectividade'] || '',
    demaisItens: dicasMap,
  };

  return {
    secoes,
    estimativaDeCustos: {
      transporte: custoTransporte,
      demaisItens: custosMap,
    },
    dicasPraticas,
  };
}
