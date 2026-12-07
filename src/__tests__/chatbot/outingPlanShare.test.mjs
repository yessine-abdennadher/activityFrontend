import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOutingPlanShareText } from '../../components/chatbot/cards/ChatbotOutingPlanCard.tsx';

test('G4 - formatOutingPlanShareText formate les etapes et calcule le budget total', () => {
  const steps = [
    { category: 'cafe', activity: { name: 'Café Sidi Bou', city: 'Tunis', priceLevel: '15 DT' } },
    { category: 'restaurant', activity: { name: 'Le Pirate', city: 'Sfax', priceLevel: '45 DT' } },
  ];

  const fr = formatOutingPlanShareText(steps, 'fr');
  assert.ok(fr.includes('1. Café — Café Sidi Bou (Tunis)'));
  assert.ok(fr.includes('2. Restaurant — Le Pirate (Sfax)'));
  assert.ok(fr.includes('~60 DT'));

  const ar = formatOutingPlanShareText(steps, 'ar');
  assert.ok(ar.includes('برنامج خرجتي'));
  assert.ok(ar.includes('~60 دينار'));
});
