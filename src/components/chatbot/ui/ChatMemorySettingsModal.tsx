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
  preferredMaxBudget: { fr: 'Budget max (DT)', en: 'Max budget (DT)', ar: 'أقصى ميزانية (دينار)' },
  preferredCategory: { fr: 'Catégorie favorite', en: 'Favorite category', ar: 'التصنيف المفضل' },
  preferredAmenities: { fr: 'Ambiances / équipements', en: 'Vibes / amenities', ar: 'الأجواء والمرافق' },
};

export const ChatMemorySettingsModal: React.FC<ChatMemorySettingsModalProps> = ({
  visible,
  onClose,
}) => {
  const { theme, language } = usePreferences();
  const isRTL = language === 'ar';

  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cityInput, setCityInput] = useState('');
  const [budgetInput, setBudgetInput] = useState('');

  const loadMemories = useCallback(async () => {
    setLoading(true);
    try {
      const items = await chatbotService.getMemories();
      setMemories(items);
      const city = items.find((m) => m.key === 'preferredCity')?.value;
      const budget = items.find((m) => m.key === 'preferredMaxBudget')?.value;
      setCityInput(typeof city === 'string' ? city : '');
      setBudgetInput(budget != null ? String(budget) : '');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) void loadMemories();
  }, [visible, loadMemories]);

  const handleSaveDefaults = async () => {
    setLoading(true);
    try {
      if (cityInput.trim()) {
        await chatbotService.saveMemory('preferredCity', cityInput.trim(), 'preference');
      }
      const num = Number(budgetInput);
      if (budgetInput.trim() && Number.isFinite(num) && num > 0) {
        await chatbotService.saveMemory('preferredMaxBudget', num, 'constraint');
      }
      await loadMemories();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (key: string) => {
    setLoading(true);
    try {
      await chatbotService.deleteMemory(key);
      await loadMemories();
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = async () => {
    setLoading(true);
    try {
      await chatbotService.clearMemories();
      setMemories([]);
      setCityInput('');
      setBudgetInput('');
    } finally {
      setLoading(false);
    }
  };

  const title =
    language === 'ar'
      ? 'ذاكرة المساعد الذكي'
      : language === 'en'
      ? 'Assistant memory'
      : 'Mémoire de KharjaBot';

  return (
    <ScrollableModal visible={visible} onClose={onClose} title={title}>
      <View style={styles.container}>
        <Text style={[styles.desc, { color: theme.textMuted, textAlign: isRTL ? 'right' : 'left' }]}>
          {language === 'ar'
            ? 'يستخدم المساعد هذه التفضيلات كقيم افتراضية فقط. يمكنك تعديلها أو حذفها في أي وقت.'
            : language === 'en'
            ? 'KharjaBot uses these preferences as defaults only. Edit or clear them anytime.'
            : 'KharjaBot utilise ces préférences uniquement par défaut. Modifiez-les ou effacez-les à tout moment.'}
        </Text>

        <View style={[styles.formCard, { backgroundColor: theme.cardBg, borderColor: theme.cardBorder }]}>
          <Text style={[styles.label, { color: theme.textMain, textAlign: isRTL ? 'right' : 'left' }]}>
            {KEY_LABELS.preferredCity[language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr']}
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
            {KEY_LABELS.preferredMaxBudget[language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr']}
          </Text>
          <TextInput
            value={budgetInput}
            onChangeText={setBudgetInput}
            keyboardType="numeric"
            placeholder="25"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { color: theme.textMain, borderColor: theme.cardBorder, textAlign: isRTL ? 'right' : 'left' },
            ]}
          />

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            onPress={handleSaveDefaults}
            disabled={loading}
          >
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>
              {language === 'ar' ? 'حفظ' : language === 'en' ? 'Save' : 'Enregistrer'}
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="small" color={theme.primary} style={{ marginVertical: 12 }} />
        ) : memories.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            {language === 'ar'
              ? 'لا توجد تفضيلات محفوظة حالياً.'
              : language === 'en'
              ? 'No saved preferences yet.'
              : 'Aucune préférence mémorisée pour le moment.'}
          </Text>
        ) : (
          <View style={styles.list}>
            {memories.map((item) => {
              const labelObj = KEY_LABELS[item.key];
              const label = labelObj
                ? labelObj[language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr']
                : item.key;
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

            <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
              <Ionicons name="trash-bin-outline" size={16} color={WIN_COLORS.danger} />
              <Text style={styles.clearBtnText}>
                {language === 'ar' ? 'مسح الكل' : language === 'en' ? 'Clear all' : 'Tout effacer'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12, paddingBottom: 16 },
  desc: { fontSize: 13, lineHeight: 19 },
  formCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  label: { fontSize: 12.5, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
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
