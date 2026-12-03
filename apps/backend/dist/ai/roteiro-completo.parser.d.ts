type SectionKey = 'titulo' | 'resumo' | 'sugestoes_principais' | 'dia_a_dia_sugerido' | 'compras_na_cidade' | 'estimativa_de_custos' | 'hospedagem_por_faixa_de_orcamento' | 'dicas_praticas' | 'checklist_final';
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
export declare function parseRoteiroCompleto(texto: string): ParsedRoteiroCompleto;
export {};
