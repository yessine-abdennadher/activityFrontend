import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePreferences } from '../../context/AppPreferencesContext';
import { ScrollableModal } from '../ui/ScrollableModal';
import { WIN_COLORS } from '../../theme/colors';
import {
  fetchAdminChatAnalytics,
  fetchAdminChatIssues,
  fetchAdminChatTrace,
  type AdminChatAnalytics,
  type AdminChatIssueItem,
  type AdminChatTraceDetail,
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

  const [traceQuery, setTraceQuery] = useState('');
  const [traceVisible, setTraceVisible] = useState(false);
  const [traceLoading, setTraceLoading] = useState(false);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [traceDetail, setTraceDetail] = useState<AdminChatTraceDetail | null>(null);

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

  const inspectTrace = useCallback(async (id: string) => {
    const clean = id.trim();
    if (!clean) return;
    setTraceVisible(true);
    setTraceLoading(true);
    setTraceError(null);
    setTraceDetail(null);
    try {
      const detail = await fetchAdminChatTrace(clean);
      setTraceDetail(detail);
    } catch (e: any) {
      setTraceError(e?.message || 'Trace introuvable');
    } finally {
      setTraceLoading(false);
    }
  }, []);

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
        <Text style={{ color: WIN_COLORS.danger, fontWeight: '700' }}>{error}</Text>
        <TouchableOpacity onPress={loadData} style={[styles.retryBtn, { backgroundColor: theme.primary }]}>
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const k = analytics?.kpis;
  const th = analytics?.telemetryHealth;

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
            <Text style={[styles.kpiVal, { color: WIN_COLORS.success }]}>${(k?.estimatedCostUsd || 0).toFixed(4)}</Text>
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

      {/* 2. Santé technique + P50 + Santé télémétrie */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="speedometer-outline" size={18} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.textMain }]}>Santé technique</Text>
        </View>
        <Text style={[styles.lineText, { color: theme.textMuted }]}>
          Moy : {k?.avgLatencyMs || 0} ms · P50 : {k?.p50LatencyMs || 0} ms · P95 : {k?.p95LatencyMs || 0} ms · 0 rés. : {k?.zeroResultsRate || 0}%
        </Text>
        {th && (
          <Text
            style={[
              styles.lineText,
              { color: th.dropped > 0 ? WIN_COLORS.danger : theme.textMuted, marginTop: 4 },
            ]}
          >
            Télémétrie : {th.recorded} enr. · {th.retried} retentés · {th.dropped} perdus
          </Text>
        )}
        {(analytics?.topFallbackReasons || []).map((f) => (
          <Text key={f.reason} style={[styles.lineText, { color: WIN_COLORS.warning, marginTop: 4 }]}>
            Rejet Guard ({f.reason}) : {f.count}
          </Text>
        ))}
      </View>

      {/* 3. Trace Explorer */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="git-network-outline" size={18} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.textMain }]}>Trace Explorer</Text>
        </View>
        <View style={[styles.searchRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <TextInput
            value={traceQuery}
            onChangeText={setTraceQuery}
            placeholder="traceId ou turnId..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              { color: theme.textMain, borderColor: theme.cardBorder, textAlign: isRTL ? 'right' : 'left' },
            ]}
          />
          <TouchableOpacity
            onPress={() => void inspectTrace(traceQuery)}
            style={[styles.searchBtn, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="search-outline" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 4. Performance par domaine */}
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

      {/* 5. Boîte à problèmes */}
      <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
        <View style={[styles.cardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <Ionicons name="warning-outline" size={18} color={WIN_COLORS.danger} />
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
          issues.map((it) => {
            const refId = it.traceId || it.turnId || '';
            return (
              <View key={it.id} style={[styles.issueRow, { borderTopColor: theme.cardBorder }]}>
                <Text style={[styles.issueKind, { color: WIN_COLORS.danger }]}>
                  [{it.kind}] {it.intent} ({it.lang})
                </Text>
                <Text style={[styles.issueQuery, { color: theme.textMain }]} numberOfLines={2}>
                  {it.query || '—'}
                </Text>
                {refId ? (
                  <TouchableOpacity
                    onPress={() => void inspectTrace(refId)}
                    style={[styles.traceLink, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                  >
                    <Ionicons name="analytics-outline" size={13} color={theme.primary} />
                    <Text style={[styles.traceLinkText, { color: theme.primary }]}>
                      Inspecter trace
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            );
          })
        )}
      </View>

      {/* Modal détail trace (ScrollableModal) */}
      <ScrollableModal
        visible={traceVisible}
        onClose={() => setTraceVisible(false)}
        title="Détail de la trace"
      >
        <View style={{ gap: 12, paddingBottom: 16 }}>
          {traceLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : traceError ? (
            <Text style={{ color: WIN_COLORS.danger, fontWeight: '700' }}>{traceError}</Text>
          ) : traceDetail?.trace ? (
            <>
              <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                <Text style={[styles.cardTitle, { color: theme.textMain }]}>Identifiants</Text>
                <Text style={[styles.lineText, { color: theme.textMuted }]}>traceId : {traceDetail.trace.traceId || '—'}</Text>
                <Text style={[styles.lineText, { color: theme.textMuted }]}>turnId : {traceDetail.trace.turnId || '—'}</Text>
                <Text style={[styles.lineText, { color: theme.textMuted }]}>requestId : {traceDetail.trace.requestId || '—'}</Text>
                <Text style={[styles.lineText, { color: theme.textMain, marginTop: 4 }]}>
                  {traceDetail.trace.intent} · {traceDetail.trace.source} · {traceDetail.trace.lang}
                </Text>
                {traceDetail.trace.ragFallbackReason && (
                  <Text style={[styles.lineText, { color: WIN_COLORS.warning }]}>
                    Fallback RAG : {traceDetail.trace.ragFallbackReason}
                  </Text>
                )}
              </View>

              {traceDetail.trace.spans && (
                <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={[styles.cardTitle, { color: theme.textMain }]}>Waterfall des spans</Text>
                  <Text style={[styles.lineText, { color: theme.textMuted }]}>
                    Understanding : {traceDetail.trace.spans.understandingMs ?? 0} ms
                  </Text>
                  <Text style={[styles.lineText, { color: theme.textMuted }]}>
                    Mémoire / Live : {traceDetail.trace.spans.memoryMs ?? 0} ms
                  </Text>
                  <Text style={[styles.lineText, { color: theme.textMuted }]}>
                    Explorer / RAG : {traceDetail.trace.spans.explorerMs ?? 0} ms
                  </Text>
                  <Text style={[styles.lineText, { color: theme.textMain, fontWeight: '700' }]}>
                    Total : {traceDetail.trace.spans.totalMs ?? traceDetail.trace.latencyMs ?? 0} ms
                  </Text>
                </View>
              )}

              {(traceDetail.trace.llmCalls || []).length > 0 && (
                <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={[styles.cardTitle, { color: theme.textMain }]}>Appels LLM</Text>
                  {(traceDetail.trace.llmCalls || []).map((c, idx) => (
                    <Text key={idx} style={[styles.lineText, { color: theme.textMuted }]}>
                      [{c.stage}] {c.model} — {(c.promptTokens || 0) + (c.completionTokens || 0)} tok (${(c.estimatedCostUsd || 0).toFixed(5)})
                    </Text>
                  ))}
                </View>
              )}

              {traceDetail.trace.recommendationTrace && (
                <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={[styles.cardTitle, { color: theme.textMain }]}>Trace recommandations</Text>
                  <Text style={[styles.lineText, { color: theme.textMuted }]}>
                    Résultats : {traceDetail.trace.recommendationTrace.resultsCount ?? 0}
                  </Text>
                  {(traceDetail.trace.recommendationTrace.relaxedFields || []).length > 0 && (
                    <Text style={[styles.lineText, { color: WIN_COLORS.warning }]}>
                      Relaxed : {traceDetail.trace.recommendationTrace.relaxedFields?.join(', ')}
                    </Text>
                  )}
                  {(traceDetail.trace.recommendationTrace.selectedActivityIds || []).length > 0 && (
                    <Text style={[styles.lineText, { color: theme.textMuted }]}>
                      IDs : {traceDetail.trace.recommendationTrace.selectedActivityIds?.join(', ')}
                    </Text>
                  )}
                </View>
              )}

              {traceDetail.feedbacks.length > 0 && (
                <View style={[styles.card, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
                  <Text style={[styles.cardTitle, { color: theme.textMain }]}>Feedbacks corrélés</Text>
                  {traceDetail.feedbacks.map((fb, idx) => (
                    <Text key={fb._id || idx} style={[styles.lineText, { color: fb.rating === 'down' ? WIN_COLORS.danger : WIN_COLORS.success }]}>
                      {fb.rating} {fb.reason ? `— ${fb.reason}` : ''}
                    </Text>
                  ))}
                </View>
              )}
            </>
          ) : null}
        </View>
      </ScrollableModal>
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
  searchRow: { gap: 8, alignItems: 'center' },
  searchInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, fontSize: 13 },
  searchBtn: { padding: 10, borderRadius: 10 },
  traceLink: { alignItems: 'center', gap: 4, marginTop: 4, alignSelf: 'flex-start' },
  traceLinkText: { fontSize: 12, fontWeight: '700' },
  retryBtn: { marginTop: 10, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start' },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
