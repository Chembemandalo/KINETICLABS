export const MALE_AVATAR_STYLES = ['avataaars', 'adventurer', 'micah'] as const;
export const FEMALE_AVATAR_STYLES = ['adventurer', 'lorelei', 'open-peeps'] as const;

export type AvatarStyle = typeof MALE_AVATAR_STYLES[number] | typeof FEMALE_AVATAR_STYLES[number];

export function getAvatarStylesForGender(gender?: string | null): readonly string[] {
  return gender === 'female' ? FEMALE_AVATAR_STYLES : MALE_AVATAR_STYLES;
}

export function getAvatarUrl(name: string, person?: { gender?: string | null; avatar_style?: string | null }): string {
  let style = person?.avatar_style;
  if (!style) {
    style = person?.gender === 'female' ? 'adventurer' : 'avataaars';
  }
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${name}`;
}
