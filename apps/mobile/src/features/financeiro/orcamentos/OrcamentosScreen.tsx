import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { listarOrcamentos } from './orcamentosApi';
import { Orcamento, OrcamentoItem, OrcamentoStatus } from './types';

const statusColors: Record<string, { background: string; text: string }> = {
  Rascunho: { background: '#E5E7EB', text: '#1F2937' },
  Enviado: { background: '#DBEAFE', text: '#1D4ED8' },
  Aprovado: { background: '#DCFCE7', text: '#166534' },
  Rejeitado: { background: '#FEE2E2', text: '#B91C1C' },
  Cancelado: { background: '#F3F4F6', text: '#4B5563' },
};

function formatDate(value?: string) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

function normalizeMoney(value: unknown) {
  const num = typeof value === 'string' ? Number(value) : Number(value || 0);
  return Number.isFinite(num) ? num : 0;
}

function calculateTotal(itens?: OrcamentoItem[]) {
  return (itens || []).reduce((total, item) => {
    const quantidade = normalizeMoney(item.quantidade);
    const valorUnitario = normalizeMoney(item.valorUnitario);
    const desconto = normalizeMoney(item.desconto);
    const subtotal = quantidade * valorUnitario - desconto;
    return total + Math.max(subtotal, 0);
  }, 0);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

function getStatusColor(status: OrcamentoStatus) {
  return statusColors[status] || { background: '#E0E7FF', text: '#3730A3' };
}

function OrcamentoCard({ item }: { item: Orcamento }) {
  const total = calculateTotal(item.itens);
  const colors = getStatusColor(item.status);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>#{item.numero || '-'}</Text>
        <View style={[styles.badge, { backgroundColor: colors.background }]}>
          <Text style={[styles.badgeText, { color: colors.text }]}>{item.status || 'Sem status'}</Text>
        </View>
      </View>

      <Text style={styles.cardClient}>{item.cliente || 'Cliente nao informado'}</Text>
      <Text style={styles.cardMeta}>Criado em: {formatDate(item.dataCriacao)}</Text>
      <Text style={styles.cardMeta}>Validade: {formatDate(item.dataValidade)}</Text>
      <Text style={styles.cardTotal}>Total: {formatCurrency(total)}</Text>
    </View>
  );
}

export function OrcamentosScreen() {
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const loadData = useCallback(async (mode: 'loading' | 'refresh' = 'loading') => {
    if (mode === 'loading') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);

    setError(null);

    try {
      const data = await listarOrcamentos();
      setOrcamentos(data);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : 'Nao foi possivel carregar os orcamentos.';
      setError(message);
    } finally {
      if (mode === 'loading') setLoading(false);
      if (mode === 'refresh') setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return orcamentos;

    return orcamentos.filter((orcamento) => {
      return (
        String(orcamento.numero || '').toLowerCase().includes(term) ||
        String(orcamento.cliente || '').toLowerCase().includes(term) ||
        String(orcamento.status || '').toLowerCase().includes(term)
      );
    });
  }, [orcamentos, query]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1D4ED8" />
        <Text style={styles.loadingText}>Carregando orcamentos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Orcamentos</Text>
      <Text style={styles.subtitle}>/financeiro/orcamentos</Text>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar por numero, cliente ou status"
        autoCapitalize="none"
        style={styles.searchInput}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <OrcamentoCard item={item} />}
        contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : styles.listContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadData('refresh')} />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {query ? 'Nenhum orcamento encontrado com esse filtro.' : 'Nenhum orcamento cadastrado.'}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: '#F8FAFC',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#334155',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    marginTop: 2,
    marginBottom: 12,
    fontSize: 13,
    color: '#64748B',
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  errorText: {
    marginBottom: 8,
    color: '#B91C1C',
    fontSize: 13,
  },
  listContainer: {
    paddingBottom: 24,
    rowGap: 10,
  },
  emptyContainer: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardClient: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  cardMeta: {
    fontSize: 13,
    color: '#475569',
  },
  cardTotal: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '700',
    color: '#0F766E',
  },
});

