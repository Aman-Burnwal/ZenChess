import React from 'react';
import { AvatarBlunderer } from '../components/avatars/AvatarBlunderer';
import { AvatarAggressiveTeen } from '../components/avatars/AvatarAggressiveTeen';
import { AvatarDefensiveGrandmaster } from '../components/avatars/AvatarDefensiveGrandmaster';
import { AIPersonality } from '../stores/aiPersonalityStore';

export interface PersonalityDefinition {
  id: AIPersonality;
  title: string;
  tagline: string;
  description: string;
  accentColor: string;
  avatarComponent: React.FC<{ size: number }>;
}

export const PERSONALITIES: PersonalityDefinition[] = [
  {
    id: 'The Blunderer',
    title: 'The Blunderer',
    tagline: '🤔 Chaos is a strategy, right?',
    description:
      "Forgets pieces exist, hangs queens for fun, and occasionally stumbles into a brilliant move by pure accident. Perfect for a confidence boost — or a reality check when you still lose.",
    accentColor: '#A8C66C', // muted olive green
    avatarComponent: AvatarBlunderer,
  },
  {
    id: 'The Aggressive Teen',
    title: 'The Aggressive Teen',
    tagline: '⚡ Attack. Attack. Never retreat.',
    description:
      "Sacrifices every pawn in sight, plays every gambit ever invented, and refuses to castle on principle. May demolish you in 15 moves or collapse completely — there is no middle ground.",
    accentColor: '#FF6B6B', // hot coral
    avatarComponent: AvatarAggressiveTeen,
  },
  {
    id: 'The Defensive Grandmaster',
    title: 'The Defensive Grandmaster',
    tagline: '🧠 Patience is the sharpest weapon.',
    description:
      "Builds an impenetrable fortress, improves pieces for 40 moves, and only strikes when your position crumbles under its own weight. You will not win by force — only by outwaiting eternity.",
    accentColor: '#4ECDC4', // teal
    avatarComponent: AvatarDefensiveGrandmaster,
  },
];

export const getPersonality = (id: AIPersonality): PersonalityDefinition =>
  PERSONALITIES.find(p => p.id === id) ?? PERSONALITIES[0];
