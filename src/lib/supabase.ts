import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export function isSupabaseConfigured(): boolean {
    return !!(
        supabaseUrl &&
        supabaseUrl !== 'your_supabase_url_here' &&
        supabaseUrl.startsWith('http') &&
        supabaseAnonKey &&
        supabaseAnonKey !== 'your_supabase_anon_key_here'
    );
}

// Singleton browser client
let browserClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
    if (!isSupabaseConfigured()) return null;
    if (!browserClient) {
        browserClient = createClient(supabaseUrl, supabaseAnonKey);
    }
    return browserClient;
}

// Server-side client with service role key
export function createServerClient(): SupabaseClient | null {
    if (!isSupabaseConfigured()) return null;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey;
    return createClient(supabaseUrl, key);
}

// ─── Auth helpers ───
export async function signUpWithEmail(email: string, password: string) {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase가 설정되지 않았습니다.');
    return client.auth.signUp({ email, password });
}

export async function signInWithEmail(email: string, password: string) {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase가 설정되지 않았습니다.');
    return client.auth.signInWithPassword({ email, password });
}

export async function signInWithGoogle() {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase가 설정되지 않았습니다.');
    return client.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${window.location.origin}/auth/callback`,
        },
    });
}

export async function signOut() {
    const client = getSupabaseClient();
    if (!client) throw new Error('Supabase가 설정되지 않았습니다.');
    return client.auth.signOut();
}

export async function getCurrentUser() {
    const client = getSupabaseClient();
    if (!client) return null;
    const { data: { user } } = await client.auth.getUser();
    return user;
}

// ─── Profile helpers ───
export interface UserProfile {
    id: string;
    email: string;
    display_name: string;
    avatar_url: string | null;
    plan: 'free' | 'pro' | 'enterprise';
    credits: number;
    total_analyses: number;
    plan_expires_at: string | null;
    created_at: string;
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
    const client = getSupabaseClient();
    if (!client) return null;
    const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
    if (error) return null;
    return data;
}

export async function deductCredit(userId: string): Promise<boolean> {
    const client = createServerClient();
    if (!client) return false;

    const { data: profile } = await client
        .from('profiles')
        .select('credits, plan')
        .eq('id', userId)
        .single();

    if (!profile) return false;

    // Pro users have unlimited
    if (profile.plan === 'pro' || profile.plan === 'enterprise') return true;

    // Free users need credits
    if (profile.credits <= 0) return false;

    await client
        .from('profiles')
        .update({
            credits: profile.credits - 1,
            total_analyses: profile.credits + 1,
            updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

    return true;
}
