import type { OutingPlanStep } from '../types/chatbot.types';

const CATEGORY_SHARE_LABELS: Record<string, { fr: string; en: string; ar: string }> = {
  cafe: { fr: 'Café', en: 'Coffee', ar: 'قهوة' },
  restaurant: { fr: 'Restaurant', en: 'Restaurant', ar: 'مطعم' },
  food: { fr: 'Restauration', en: 'Food & Dining', ar: 'مطاعم' },
  fun: { fr: 'Loisirs & Fun', en: 'Fun & Leisure', ar: 'ترفيه' },
  gaming: { fr: 'Jeux & Gaming', en: 'Gaming', ar: 'ألعاب' },
  outdoor: { fr: 'Plein air', en: 'Outdoors', ar: 'هواء طلق' },
  sport: { fr: 'Sport', en: 'Sport', ar: 'رياضة' },
  culture: { fr: 'Culture', en: 'Culture', ar: 'ثقافة' },
  'bien-etre': { fr: 'Bien-être', en: 'Wellness', ar: 'استجمام' },
};

export function formatOutingPlanShareText(steps: OutingPlanStep[], language = 'fr'): string {
  const langKey = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';
  const header =
    langKey === 'ar'
      ? 'برنامج خرجتي على Tfarhida :'
      : langKey === 'en'
      ? 'My Tfarhida Outing Plan:'
      : 'Mon programme de sortie sur Tfarhida :';

  let totalPrice = 0;
  const lines = steps.map((step, idx) => {
    const meta = CATEGORY_SHARE_LABELS[String(step.category || '').toLowerCase()];
    const catLabel = meta ? meta[langKey] : step.category;
    const actName = step.activity?.name || (langKey === 'ar' ? 'قيد الاختيار' : langKey === 'en' ? 'TBD' : 'À déterminer');
    const city = step.activity?.city ? ` (${step.activity.city})` : '';
    const raw = step.activity?.priceLevel;
    const num = typeof raw === 'number' ? raw : parseFloat(String(raw || '').replace(/[^0-9.]/g, ''));
    if (Number.isFinite(num)) totalPrice += num;
    return `${idx + 1}. ${catLabel} — ${actName}${city}`;
  });

  if (totalPrice > 0) {
    const budgetLine =
      langKey === 'ar'
        ? `الميزانية التقديرية : ~${totalPrice} دينار`
        : langKey === 'en'
        ? `Estimated budget: ~${totalPrice} DT`
        : `Budget estimé : ~${totalPrice} DT`;
    lines.push('', budgetLine);
  }

  return [header, ...lines].join('\n');
}
