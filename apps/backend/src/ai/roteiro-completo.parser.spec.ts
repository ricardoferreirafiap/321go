import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoteiroCompleto } from './roteiro-completo.parser';

describe('parseRoteiroCompleto', () => {
  it('mantem compatibilidade quando custos usa Transporte: e Dicas praticas tambem usa Transporte:', () => {
    const texto = [
      'Titulo:',
      'Roteiro Foz do Iguacu',
      'Resumo:',
      'Viagem de 4 dias.',
      'Sugestoes principais:',
      '- Cataratas',
      'Dia a dia sugerido:',
      'Dia 1 - Centro',
      'Compras na cidade:',
      '- Shopping Catua',
      'Estimativa de custos:',
      'Transporte: R$ 240 total',
      'Alimentacao: R$ 600 total',
      'Hospedagem por faixa de orcamento:',
      '- Economico: Centro',
      'Dicas praticas:',
      'Transporte: Use aplicativo e taxi credenciado',
      'Melhores horarios: 8h as 10h',
      'Seguranca: Evite locais desertos a noite',
      'Faixa de precos: $$',
      'Clima: Quente e umido',
      'Documentos: RG ou passaporte valido',
      'Conectividade: 4G e eSIM funcionam bem',
      'Checklist final:',
      '- Confirmar vouchers',
    ].join('\n');

    const parsed = parseRoteiroCompleto(texto);

    assert.equal(parsed.estimativaDeCustos.transporte, 'R$ 240 total');
    assert.equal(parsed.dicasPraticas.transporte, 'Use aplicativo e taxi credenciado');
    assert.equal(parsed.dicasPraticas.melhoresHorarios, '8h as 10h');
  });

  it('aceita rename para Custo de transporte: sem quebrar parser legado', () => {
    const texto = [
      'Titulo: Roteiro Sao Paulo',
      'Resumo: Viagem urbana.',
      'Sugestoes principais:',
      '- Avenida Paulista',
      'Dia a dia sugerido:',
      'Dia 1 - Paulista',
      'Compras na cidade:',
      '- Shopping Cidade Sao Paulo',
      'Estimativa de custos:',
      'Custo de transporte: R$ 180 total',
      'Alimentacao: R$ 500 total',
      'Hospedagem por faixa de orcamento:',
      '- Intermediario: Jardins',
      'Dicas praticas:',
      'Transporte: Metro e carro por app',
      'Melhores horarios: 10h as 16h',
      'Seguranca: Cuidado com pertences',
      'Faixa de precos: $$',
      'Clima: Variavel',
      'Documentos: Documento com foto',
      'Conectividade: Wi-Fi em cafes e hoteis',
      'Checklist final:',
      '- Reservas confirmadas',
    ].join('\n');

    const parsed = parseRoteiroCompleto(texto);

    assert.equal(parsed.estimativaDeCustos.transporte, 'R$ 180 total');
    assert.equal(parsed.dicasPraticas.transporte, 'Metro e carro por app');
    assert.equal(parsed.secoes.dicas_praticas[0], 'Transporte: Metro e carro por app');
  });
});

