import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../context/AppPreferencesContext';
import {
  fetchAdminChatAnalytics,
  fetchAdminChatIssues,
  type AdminChatAnalytics,
  type AdminChatIssueItem,
} from '../../services/adminService';

type RangeKey = '24h' | '7d' | '30d';
type IssueFilter = 'all' | 'negative' | 'unknown' | 'zero_results' | 'rag_fallback';

export const AdminChatbotTab: React.FC = () => {
  const { theme, language } = usePreferences();
  const isRTL = language === 'ar';

  const [range, setRange] = useState<RangeKey>('7d');
  const [issueFilter, setIssueFilter] = useState<IssueFilter>('all');
  const [analytics, setAnalytics] = useState<AdminChatAnalytics | null>(null);
  const [issues, setIssues] = useState<AdminChatIssueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ana, iss] = await Promise.all([
        fetchAdminChatAnalytics(range),
        fetchAdminChatIssues(issueFilter, 1, 15),
      ]);
      setAnalytics(ana);
      setIssues(iss.issues || []);
    } catch (e: any) {
      setError(e?.message || 'Erreur chargement télémétrie IA');
    } finally {
      setLoading(false);
    }
  }, [range, issueFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading && !analytics) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (error && !analytics) {
    return (
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <Text style={{ color: '#EF4444', fontWeight: '700' }}>{error}</Text>
        <TouchableOpacity onPress={loadData} style={[styles.retryBtn, { backgroundColor: theme.primary }]}>
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const k = analytics?.kpis;

  return (
    <View style={styles.container}>
      {/* Sélecteur de période */}
      <View style={[styles.chipRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {(['24h', '7d', '30d'] as RangeKey[]).map((r) => {
          const active = range === r;
          return (
            <TouchableOpacity
              key={r}
              onPress={() => setRange(r)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.cardBg,
                  borderColor: active ? theme.primary : theme.cardBorder,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMain }]}>{r}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 1. Tokens & Budget */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="sparkles-outline" size={18} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.textMain }]}>Tokens & Budget LLM</Text>
        </View>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: theme.textMain }]}>{(k?.totalTokens || 0).toLocaleString()}</Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Tokens totaux</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: '#10B981' }]}>${(k?.estimatedCostUsd || 0).toFixed(4)}</Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Coût estimé</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: theme.textMain }]}>{k?.totalTurns || 0}</Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Tours traités</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: theme.primary }]}>{k?.ragCacheHits || 0}</Text>
            <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Cache RAG hits</Text>
          </View>
        </View>
      </View>

      {/* 2. Santé technique */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="speedometer-outline" size={18} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.textMain }]}>Santé technique</Text>
        </View>
        <Text style={[styles.lineText, { color: theme.textMuted }]}>
          Latence moyenne : {k?.avgLatencyMs || 0} ms · P95 : {k?.p95LatencyMs || 0} ms · 0 résultat : {k?.zeroResultsRate || 0}%
        </Text>
        {(analytics?.topFallbackReasons || []).map((f) => (
          <Text key={f.reason} style={[styles.lineText, { color: '#F59E0B', marginTop: 4 }]}>
            Rejet Guard ({f.reason}) : {f.count}
          </Text>
        ))}
      </View>

      {/* 3. Performance par domaine */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="layers-outline" size={18} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.textMain }]}>Performance par domaine</Text>
        </View>
        {(analytics?.domains || []).map((d) => (
          <View key={d.domain} style={styles.domainRow}>
            <Text style={[styles.domainName, { color: theme.textMain }]}>{d.domain}</Text>
            <Text style={[styles.domainMeta, { color: theme.textMuted }]}>
              {d.turns} tours · {d.zeroResultsRate}% 0-res · {d.avgLatencyMs} ms
            </Text>
          </View>
        ))}
      </View>

      {/* 4. Boîte à problèmes */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="warning-outline" size={18} color="#EF4444" />
          <Text style={[styles.cardTitle, { color: theme.textMain }]}>Boîte à problèmes</Text>
        </View>
        <View style={[styles.chipRow, { flexWrap: 'wrap', marginBottom: 10 }]}>
          {(['all', 'negative', 'unknown', 'zero_results', 'rag_fallback'] as IssueFilter[]).map((f) => {
            const active = issueFilter === f;
            return (
              <TouchableOpacity
                key={f}
                onPress={() => setIssueFilter(f)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : 'transparent',
                    borderColor: active ? theme.primary : theme.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.textMuted }]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {issues.length === 0 ? (
          <Text style={[styles.lineText, { color: theme.textMuted }]}>Aucun problème détecté sur ce filtre.</Text>
        ) : (
          issues.map((it) => (
            <View key={it.id} style={[styles.issueRow, { borderTopColor: theme.cardBorder }]}>
              <Text style={[styles.issueKind, { color: '#EF4444' }]}>
                [{it.kind}] {it.intent} ({it.lang})
              </Text>
              <Text style={[styles.issueQuery, { color: theme.textMain }]} numberOfLines={2}>
                {it.query || '—'}
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  center: { paddingVertical: 40, alignItems: 'center' },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '700' },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  kpiBox: { width: '47%', paddingVertical: 6 },
  kpiVal: { fontSize: 18, fontWeight: '900' },
  kpiLabel: { fontSize: 11, fontWeight: '600' },
  lineText: { fontSize: 12.5, lineHeight: 18 },
  domainRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  domainName: { fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
  domainMeta: { fontSize: 12 },
  issueRow: { borderTopWidth: 1, paddingTop: 8, marginTop: 6, gap: 2 },
  issueKind: { fontSize: 11, fontWeight: '800' },
  issueQuery: { fontSize: 13 },
  retryBtn: { marginTop: 10, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start' },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
