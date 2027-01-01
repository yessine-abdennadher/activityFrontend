import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../../ui/ScrollableModal';
import { usePreferences } from '../../../context/AppPreferencesContext';
import { chatbotService } from '../../../services/chatbotService';
import { WIN_COLORS } from '../../../theme/colors';

interface ChatMemorySettingsModalProps {
  visible: boolean;
  onClose: () => void;
}

interface MemoryItem {
  key: string;
  value: any;
  category?: string;
}

const KEY_LABELS: Record<string, { fr: string; en: string; ar: string }> = {
  preferredCity: { fr: 'Ville favorite', en: 'Favorite city', ar: 'المدينة المفضلة' },
  preferredBudgetLevel: { fr: 'Niveau de budget', en: 'Budget level', ar: 'مستوى الميزانية' },
  preferredMaxBudget: { fr: 'Budget max (DT, 0 = gratuit)', en: 'Max budget (DT, 0 = free)', ar: 'أقصى ميزانية (0 = مجاني)' },
  preferredCategory: { fr: 'Catégorie favorite', en: 'Favorite category', ar: 'التصنيف المفضل' },
  preferredAmenities: { fr: 'Ambiances / équipements', en: 'Vibes / amenities', ar: 'الأجواء والمرافق' },
};

const BUDGET_LEVEL_OPTIONS: Array<{ value: string; fr: string; en: string; ar: string }> = [
  { value: 'low', fr: 'Éco', en: 'Low', ar: 'اقتصادي' },
  { value: 'medium', fr: 'Moyen', en: 'Medium', ar: 'متوسط' },
  { value: 'high', fr: 'Premium', en: 'High', ar: 'مرتفع' },
];

const CATEGORY_OPTIONS: Array<{ value: string; fr: string; en: string; ar: string }> = [
  { value: 'cafe', fr: 'Café', en: 'Cafe', ar: 'مقهى' },
  { value: 'restaurant', fr: 'Restaurant', en: 'Restaurant', ar: 'مطعم' },
  { value: 'loisirs', fr: 'Loisirs', en: 'Leisure', ar: 'ترفيه' },
  { value: 'nature', fr: 'Nature', en: 'Nature', ar: 'طبيعة' },
  { value: 'culture', fr: 'Culture', en: 'Culture', ar: 'ثقافة' },
  { value: 'sport', fr: 'Sport', en: 'Sport', ar: 'رياضة' },
];

export const ChatMemorySettingsModal: React.FC<ChatMemorySettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme, language } = usePreferences();
  const isRTL = language === 'ar';
  const langKey = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';

  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [cityInput, setCityInput] = useState('');
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetLevel, setBudgetLevel] = useState('');
  const [category, setCategory] = useState('');

  const loadMemories = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const items = await chatbotService.getMemories();
      setMemories(items);
      const city = items.find((m) => m.key === 'preferredCity')?.value;
      const budget = items.find((m) => m.key === 'preferredMaxBudget')?.value;
      const level = items.find((m) => m.key === 'preferredBudgetLevel')?.value;
      const cat = items.find((m) => m.key === 'preferredCategory')?.value;
      setCityInput(typeof city === 'string' ? city : '');
      setBudgetInput(budget !== undefined && budget !== null ? String(budget) : '');
      setBudgetLevel(typeof level === 'string' ? level : '');
      setCategory(typeof cat === 'string' ? cat : '');
    } catch {
      setErrorMsg(
        langKey === 'ar'
          ? 'تعذر تحميل التفضيلات من الخادم.'
          : langKey === 'en'
          ? 'Unable to load preferences from the server.'
          : 'Impossible de charger vos préférences depuis le serveur.'
      );
    } finally {
      setLoading(false);
    }
  }, [langKey]);

  useEffect(() => {
    if (visible) {
      setStatusMsg(null);
      void loadMemories();
    }
  }, [visible, loadMemories]);

  const handleSaveDefaults = async () => {
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const trimmedBudget = budgetInput.trim();
      if (trimmedBudget !== '') {
        const num = Number(trimmedBudget);
        if (!Number.isFinite(num) || num < 0) {
          setErrorMsg(
            langKey === 'ar'
              ? 'يرجى إدخال ميزانية صحيحة (0 أو أكثر).'
              : langKey === 'en'
              ? 'Please enter a valid budget (0 or more).'
              : 'Veuillez saisir un budget valide (0 DT ou plus).'
          );
          return;
        }
      }

      const tasks: Array<Promise<boolean>> = [];
      if (cityInput.trim()) {
        tasks.push(chatbotService.saveMemory('preferredCity', cityInput.trim(), 'preference'));
      }
      if (trimmedBudget !== '') {
        tasks.push(chatbotService.saveMemory('preferredMaxBudget', Number(trimmedBudget), 'constraint'));
      }
      if (budgetLevel) {
        tasks.push(chatbotService.saveMemory('preferredBudgetLevel', budgetLevel, 'preference'));
      }
      if (category) {
        tasks.push(chatbotService.saveMemory('preferredCategory', category, 'preference'));
      }

      if (tasks.length === 0) return;

      const results = await Promise.all(tasks);
      if (results.some((ok) => !ok)) {
        setErrorMsg(
          langKey === 'ar'
            ? 'فشل حفظ بعض التفضيلات.'
            : langKey === 'en'
            ? 'Failed to save some preferences.'
            : 'Certaines préférences n’ont pas pu être enregistrées.'
        );
        return;
      }

      await loadMemories();
      setStatusMsg(
        langKey === 'ar'
          ? 'تم حفظ تفضيلاتك بنجاح.'
          : langKey === 'en'
          ? 'Preferences saved successfully.'
          : 'Préférences enregistrées.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (key: string) => {
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const ok = await chatbotService.deleteMemory(key);
      if (!ok) {
        setErrorMsg(
          langKey === 'ar'
            ? 'تعذر حذف هذا التفضيل.'
            : langKey === 'en'
            ? 'Could not delete this preference.'
            : 'Impossible de supprimer cette préférence.'
        );
        return;
      }
      await loadMemories();
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = async () => {
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const ok = await chatbotService.clearMemories();
      if (!ok) {
        setErrorMsg(
          langKey === 'ar'
            ? 'تعذر مسح الذاكرة على الخادم.'
            : langKey === 'en'
            ? 'Could not clear memories on the server.'
            : 'Impossible d’effacer la mémoire sur le serveur.'
        );
        return;
      }
      setMemories([]);
      setCityInput('');
      setBudgetInput('');
      setBudgetLevel('');
      setCategory('');
      setStatusMsg(
        langKey === 'ar'
          ? 'تم مسح جميع التفضيلات.'
          : langKey === 'en'
          ? 'All preferences cleared.'
          : 'Toutes vos préférences ont été effacées.'
      );
    } finally {
      setLoading(false);
    }
  };

  const title =
    langKey === 'ar'
      ? 'ذاكرة المساعد الذكي'
      : langKey === 'en'
      ? 'Assistant memory'
      : 'Mémoire de KharjaBot';

  return (
    <ScrollableModal visible={visible} onClose={onClose} title={title}>
      <View style={styles.container}>
        <Text style={[styles.desc, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {langKey === 'ar'
            ? 'يستخدم المساعد هذه التفضيلات كقيم افتراضية فقط. طلبك المباشر له دائماً الأولوية.'
            : langKey === 'en'
            ? 'KharjaBot uses these preferences as defaults only. Your explicit request always takes priority.'
            : 'KharjaBot utilise ces préférences uniquement par défaut. Votre demande explicite reste toujours prioritaire.'}
        </Text>

        {errorMsg && (
          <View style={[styles.banner, { borderColor: WIN_COLORS.danger }, isRTL && styles.rowReverse]}>
            <Ionicons name="alert-circle-outline" size={16} color={WIN_COLORS.danger} />
            <Text style={[styles.bannerText, { color: WIN_COLORS.danger, textAlign: isRTL ? 'right' : 'left' }]}>
              {errorMsg}
            </Text>
          </View>
        )}

        {statusMsg && !errorMsg && (
          <View style={[styles.banner, { borderColor: theme.primary }, isRTL && styles.rowReverse]}>
            <Ionicons name="checkmark-circle-outline" size={16} color={theme.primary} />
            <Text style={[styles.bannerText, { color: theme.primary, textAlign: isRTL ? 'right' : 'left' }]}>
              {statusMsg}
            </Text>
          </View>
        )}

        <View style={[styles.formCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Text style={[styles.label, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}>
            {KEY_LABELS.preferredCity[langKey]}
          </Text>
          <TextInput
            value={cityInput}
            onChangeText={setCityInput}
            placeholder="Sfax, Tunis, Sousse..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { color: theme.textMain, borderColor: theme.cardBorder, textAlign: isRTL ? 'right' : 'left' },
            ]}
          />

          <Text style={[styles.label, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left', marginTop: 8 }]}>
            {KEY_LABELS.preferredMaxBudget[langKey]}
          </Text>
          <TextInput
            value={budgetInput}
            onChangeText={setBudgetInput}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { color: theme.textMain, borderColor: theme.cardBorder, textAlign: isRTL ? 'right' : 'left' },
            ]}
          />

          <Text style={[styles.label, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left', marginTop: 8 }]}>
            {KEY_LABELS.preferredBudgetLevel[langKey]}
          </Text>
          <View style={[styles.chipsRow, isRTL && styles.rowReverse]}>
            {BUDGET_LEVEL_OPTIONS.map((opt) => {
              const selected = budgetLevel === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? theme.primary : theme.cardBorder,
                      backgroundColor: selected ? theme.primary : 'transparent',
                    },
                  ]}
                  onPress={() => setBudgetLevel(selected ? '' : opt.value)}
                >
                  <Text style={[styles.chipText, { color: selected ? '#FFFFFF' : theme.textMain }]}>
                    {opt[langKey]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left', marginTop: 8 }]}>
            {KEY_LABELS.preferredCategory[langKey]}
          </Text>
          <View style={[styles.chipsRow, isRTL && styles.rowReverse]}>
            {CATEGORY_OPTIONS.map((opt) => {
              const selected = category === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  style={[
                    styles.chip,
                    {
                      borderColor: selected ? theme.primary : theme.cardBorder,
                      backgroundColor: selected ? theme.primary : 'transparent',
                    },
                  ]}
                  onPress={() => setCategory(selected ? '' : opt.value)}
                >
                  <Text style={[styles.chipText, { color: selected ? '#FFFFFF' : theme.textMain }]}>
                    {opt[langKey]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            onPress={handleSaveDefaults}
            disabled={loading}
          >
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              {langKey === 'ar' ? 'حفظ' : langKey === 'en' ? 'Save' : 'Enregistrer'}
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={theme.primary} style={{ marginVertical: 12 }} />
        ) : memories.length === 0 && !errorMsg ? (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            {langKey === 'ar'
              ? 'لا توجد تفضيلات محفوظة حالياً.'
              : langKey === 'en'
              ? 'No saved preferences yet.'
              : 'Aucune préférence mémorisée pour le moment.'}
          </Text>
        ) : (
          <View style={styles.list}>
            {memories.map((item) => {
              const labelObj = KEY_LABELS[item.key];
              const label = labelObj ? labelObj[langKey] : item.key;
              const valText = Array.isArray(item.value) ? item.value.join(', ') : String(item.value);
              return (
                <View
                  key={item.key}
                  style={[
                    styles.row,
                    { backgroundColor: theme.cardBg, borderColor: theme.cardBorder },
                    isRTL && styles.rowReverse,
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowKey, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
                      {label}
                    </Text>
                    <Text style={[styles.rowVal, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}>
                      {valText}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDelete(item.key)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={WIN_COLORS.danger} />
                  </TouchableOpacity>
                </View>
              );
            })}

            {memories.length > 0 && (
              <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
                <Ionicons name="trash-bin-outline" size={16} color={WIN_COLORS.danger} />
                <Text style={styles.clearBtnText}>
                  {langKey === 'ar' ? 'مسح الكل' : langKey === 'en' ? 'Clear all' : 'Tout effacer'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 16 },
  desc: { fontSize: 13, lineHeight: 19 },
  banner: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerText: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  formCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  label: { fontSize: 12.5, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 12.5, fontWeight: '700' },
  saveBtn: {
    marginTop: 10,
    borderRadius: 999,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  emptyText: { fontSize: 13, textAlign: 'center', paddingVertical: 12 },
  list: { gap: 8 },
  row: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowReverse: { flexDirection: 'row-reverse' },
  rowKey: { fontSize: 11.5, fontWeight: '600' },
  rowVal: { fontSize: 14, fontWeight: '700' },
  clearBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  clearBtnText: { color: WIN_COLORS.danger, fontSize: 13, fontWeight: '700' },
});
