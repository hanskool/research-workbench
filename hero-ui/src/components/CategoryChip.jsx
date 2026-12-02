import React from 'react';
import {
  Activity, Boxes, Brain, CheckCheck, Fingerprint, FlaskConical,
  GitMerge, HeartHandshake, Layers, Lightbulb, MessageSquare,
  MessagesSquare, Mic, MousePointer2, MousePointerClick, PanelsTopLeft,
  Search, SlidersHorizontal, UserRound, Watch, Zap,
} from 'lucide-react';

export const categoryTones = [
  { tone: 'purple', label: 'Recherche', Icon: Search },
  { tone: 'orange', label: 'Studienplanung', Icon: FlaskConical },
  { tone: 'green', label: 'Profile', Icon: Fingerprint },
  { tone: 'blue', label: 'Systeme', Icon: Boxes },
  { tone: 'pink', label: 'Gespräche', Icon: Mic },
  { tone: 'red', label: 'Änderungen', Icon: MousePointerClick },
  { tone: 'amber', label: 'Erklärungen', Icon: Lightbulb },
  { tone: 'cyan', label: 'Verhalten', Icon: Activity },
];

// Stable semantic mappings, shared by navigation, publication tags and stories.
const topics = {
  1: ['purple', MessageSquare], 2: ['blue', Layers], 3: ['pink', UserRound],
  4: ['green', Fingerprint], 5: ['pink', Mic], 6: ['cyan', Activity],
  7: ['cyan', GitMerge], 8: ['purple', SlidersHorizontal], 9: ['blue', PanelsTopLeft],
  10: ['amber', Lightbulb], 11: ['orange', FlaskConical], 12: ['green', MousePointer2],
  13: ['red', MousePointerClick], 14: ['pink', MessagesSquare], 15: ['amber', Zap],
};
const products = {
  'Alltag & Wearables': ['cyan', Watch],
  'Companions & Reflexion': ['pink', HeartHandshake],
  'Digitale Repräsentationen': ['purple', UserRound],
  'Forschung & Prototypen': ['orange', FlaskConical],
  'Persönliche Assistenten': ['blue', Zap],
  'Persönlichkeitsprofile': ['green', Brain],
  'Portable Nutzermodelle': ['amber', Layers],
};

function appearance({ topicId, category, tone, ownResearch }) {
  if (ownResearch) return ['green', CheckCheck];
  if (topicId && topics[topicId]) return topics[topicId];
  if (category && products[category]) return products[category];
  const entry = categoryTones.find(entry => entry.tone === tone) ?? categoryTones[0];
  return [entry.tone, entry.Icon];
}

export function CategoryIcon(props) {
  const [tone, Icon] = appearance(props);
  return <span className="category-icon" data-category-tone={tone} aria-hidden="true"><Icon /></span>;
}

export default function CategoryChip({ topicId, category, tone, ownResearch, children, className = '' }) {
  const [resolvedTone, Icon] = appearance({ topicId, category, tone, ownResearch });
  return <span className={`category-chip ${className}`} data-category-tone={resolvedTone}>
    <Icon aria-hidden="true" /><span>{children ?? category}</span>
  </span>;
}
