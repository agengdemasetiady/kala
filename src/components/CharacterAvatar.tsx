import { useMemo } from 'react';
import { DiceBearAvatar } from './UserProfileCard';
import { buildSeededClassmateConfig, DEFAULT_DICEBEAR_CONFIG } from '../lib/dicebear';
import type { AvatarConfig, DiceBearAvatarConfig } from '../types';

interface CharacterAvatarProps {
  dicebear?: DiceBearAvatarConfig;
  avatar?: AvatarConfig;
  name?: string;
  size?: number;
  className?: string;
}

/**
 * Unified Avatar Renderer powered by client-side DiceBear (`@dicebear/core` + `@dicebear/collection`).
 * Uses `DiceBearAvatar` (memoized `createAvatar(...).toDataUri()`) for both the main user profile
 * and seeded classmate avatars.
 */
export function CharacterAvatar({
  dicebear,
  name = 'Ravi Chen',
  size = 40,
  className = ''
}: CharacterAvatarProps) {
  const seededConfig = useMemo(() => buildSeededClassmateConfig(name), [name]);
  const activeConfig = dicebear || seededConfig || DEFAULT_DICEBEAR_CONFIG;

  return (
    <DiceBearAvatar
      config={activeConfig}
      size={size}
      alt={name}
      className={className}
    />
  );
}
