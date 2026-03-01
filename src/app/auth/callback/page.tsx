'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseClient } from '@/lib/supabase';

export default function AuthCallback() {
    const router = useRouter();

    useEffect(() => {
        const client = getSupabaseClient();
        if (!client) { router.push('/'); return; }

        // Supabase handles the OAuth callback automatically via URL hash
        // Just redirect to home after session is established
        client.auth.getSession().then(() => {
            router.push('/');
        });
    }, [router]);

    return (
        <div style={{
            minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'var(--bg-primary)', color: 'var(--text-primary)',
        }}>
            <div style={{ textAlign: 'center' }}>
                <div style={{
                    width: 40, height: 40, borderRadius: '50%',
                    border: '3px solid rgba(129,140,248,0.3)', borderTopColor: '#818cf8',
                    animation: 'spin-slow 0.8s linear infinite',
                    margin: '0 auto 16px',
                }} />
                <p style={{ color: '#8b8b9e' }}>로그인 처리 중...</p>
            </div>
        </div>
    );
}
