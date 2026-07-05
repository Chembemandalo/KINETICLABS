import { supabase } from './supabase';

export interface DriverWeeklyScore {
  profile_id: string;
  full_name: string;
  total_trips: number;
  loaded_trips: number;
  empty_trips: number;
  total_score: number;
  week_start: string;
  week_end: string;
}

/**
 * 1+1 scoring:
 * - Empty trip (base) = 1 point
 * - Loaded trip = 1 point
 * - A full loaded round trip (empty to site + loaded return) = 2 points
 */
export function calculateTripScore(isEmptyTrip: boolean, isLoadedTrip: boolean): number {
  return (isEmptyTrip ? 1 : 0) + (isLoadedTrip ? 1 : 0);
}

export async function getDriverWeeklyScore(
  profileId: string,
  weekStart: string,
  weekEnd: string
): Promise<DriverWeeklyScore | null> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('id', profileId)
    .single();

  if (profileError || !profile) return null;

  const { data: trips } = await supabase
    .from('trips')
    .select('is_empty_trip, is_loaded_trip')
    .eq('driver_id', profileId)
    .gte('start_time', weekStart)
    .lte('start_time', weekEnd);

  const totalTrips = trips?.length ?? 0;
  const loadedTrips = trips?.filter(t => t.is_loaded_trip).length ?? 0;
  const emptyTrips = trips?.filter(t => t.is_empty_trip).length ?? 0;
  const totalScore = trips?.reduce((sum, t) => sum + calculateTripScore(t.is_empty_trip, t.is_loaded_trip), 0) ?? 0;

  return {
    profile_id: profileId,
    full_name: profile.full_name,
    total_trips: totalTrips,
    loaded_trips: loadedTrips,
    empty_trips: emptyTrips,
    total_score: totalScore,
    week_start: weekStart,
    week_end: weekEnd,
  };
}

export async function getAllDriverWeeklyScores(
  weekStart: string,
  weekEnd: string
): Promise<DriverWeeklyScore[]> {
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('system_role', ['OFFICER', 'DRIVER']);

  if (!profiles) return [];

  const scores: DriverWeeklyScore[] = [];

  for (const profile of profiles) {
    const score = await getDriverWeeklyScore(profile.id, weekStart, weekEnd);
    if (score) scores.push(score);
  }

  return scores;
}

export async function getDriverTargets(profileId: string) {
  const { data, error } = await supabase
    .from('driver_targets')
    .select('*')
    .eq('profile_id', profileId)
    .order('effective_from', { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data || null;
}

export function evaluateScoreAgainstTarget(
  score: number,
  target: { min_score: number; recommended_score: number; excellent_score: number }
): 'below_min' | 'min' | 'recommended' | 'excellent' {
  if (score >= target.excellent_score) return 'excellent';
  if (score >= target.recommended_score) return 'recommended';
  if (score >= target.min_score) return 'min';
  return 'below_min';
}

export function getWeekRange(date: Date = new Date()): { weekStart: string; weekEnd: string } {
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return {
    weekStart: monday.toISOString(),
    weekEnd: sunday.toISOString(),
  };
}
