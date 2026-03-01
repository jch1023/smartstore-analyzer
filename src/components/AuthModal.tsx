'use client';

import { useState } from 'react';
import { signUpWithEmail, signInWithEmail, signInWithGoogle } from '@/lib/supabase';

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export default function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
    const [mode, setMode] = useState<'login' | 'signup'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        setLoading(true);

        try {
            if (mode === 'signup') {
                const { error: err } = await signUpWithEmail(email, password);
                if (err) throw err;
                setSuccessMsg('가입 완료! 이메일 확인 후 로그인해주세요.');
                setMode('login');
            } else {
                const { error: err } = await signInWithEmail(email, password);
                if (err) throw err;
                onSuccess();
                onClose();
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : '오류가 발생했습니다.';
            setError(
                msg.includes('Invalid login') ? '이메일 또는 비밀번호가 올바르지 않습니다.' :
                    msg.includes('already registered') ? '이미 가입된 이메일입니다.' :
                        msg.includes('Password should be') ? '비밀번호는 6자 이상이어야 합니다.' :
                            msg
            );
        } finally {
            setLoading(false);
        }
    };

    const handleGoogle = async () => {
        try {
            await signInWithGoogle();
        } catch {
            setError('Google 로그인에 실패했습니다.');
        }
    };

    return (
        <div onClick={onClose} style={{
            position: 'fixed', inset: 0, zIndex: 1100,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'fadeIn 0.2s ease-out',
        }}>
            <div onClick={e => e.stopPropagation()} style={{
                width: '100%', maxWidth: 420, borderRadius: 24,
                background: 'linear-gradient(180deg, #111119 0%, #0d0d14 100%)',
                border: '1px solid rgba(255,255,255,0.06)',
                padding: '40px 36px', position: 'relative',
                boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
            }}>
                {/* Close */}
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16,
                    background: 'rgba(255,255,255,0.06)', border: 'none',
                    color: '#8b8b9e', width: 32, height: 32, borderRadius: '50%',
                    fontSize: '1rem', cursor: 'pointer', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                }}>✕</button>

                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <div style={{ fontSize: '2rem', marginBottom: 8 }}>
                        {mode === 'login' ? '👋' : '🚀'}
                    </div>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 6 }}>
                        {mode === 'login' ? '로그인' : '회원가입'}
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: '#8b8b9e' }}>
                        {mode === 'login'
                            ? 'SmartStore Analyzer에 로그인하세요'
                            : '무료로 가입하고 3회 분석을 시작하세요'}
                    </p>
                </div>

                {/* Google Login */}
                <button onClick={handleGoogle} style={{
                    width: '100%', padding: '14px', borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.08)',
                    background: 'rgba(255,255,255,0.04)',
                    color: '#f0f0f5', fontSize: '0.9rem', fontWeight: 600,
                    cursor: 'pointer', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', gap: 10, marginBottom: 20,
                    transition: 'all 0.2s',
                }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}>
                    <svg width="18" height="18" viewBox="0 0 24 24">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    Google로 계속하기
                </button>

                {/* Divider */}
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    marginBottom: 20, color: '#56566a', fontSize: '0.75rem',
                }}>
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
                    또는
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: 14 }}>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#8b8b9e', marginBottom: 6 }}>이메일</label>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                            placeholder="you@example.com"
                            style={{
                                width: '100%', padding: '12px 16px', borderRadius: 10,
                                border: '1px solid rgba(255,255,255,0.08)',
                                background: 'rgba(255,255,255,0.04)', color: '#f0f0f5',
                                fontSize: '0.9rem', outline: 'none', transition: 'border-color 0.2s',
                            }}
                            onFocus={e => { e.target.style.borderColor = 'rgba(129,140,248,0.4)'; }}
                            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                        />
                    </div>
                    <div style={{ marginBottom: 20 }}>
                        <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#8b8b9e', marginBottom: 6 }}>비밀번호</label>
                        <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                            placeholder="6자 이상" minLength={6}
                            style={{
                                width: '100%', padding: '12px 16px', borderRadius: 10,
                                border: '1px solid rgba(255,255,255,0.08)',
                                background: 'rgba(255,255,255,0.04)', color: '#f0f0f5',
                                fontSize: '0.9rem', outline: 'none', transition: 'border-color 0.2s',
                            }}
                            onFocus={e => { e.target.style.borderColor = 'rgba(129,140,248,0.4)'; }}
                            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                        />
                    </div>

                    {error && (
                        <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: '#fca5a5', fontSize: '0.82rem', marginBottom: 14 }}>
                            ❌ {error}
                        </div>
                    )}
                    {successMsg && (
                        <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.15)', color: '#86efac', fontSize: '0.82rem', marginBottom: 14 }}>
                            ✅ {successMsg}
                        </div>
                    )}

                    <button type="submit" disabled={loading} style={{
                        width: '100%', padding: '14px', borderRadius: 12, border: 'none',
                        background: loading ? 'rgba(129,140,248,0.3)' : 'linear-gradient(135deg, #6366f1, #818cf8)',
                        color: '#fff', fontWeight: 700, fontSize: '0.95rem',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.3)',
                        transition: 'all 0.2s',
                    }}>
                        {loading ? '처리 중...' : mode === 'login' ? '로그인' : '회원가입'}
                    </button>
                </form>

                {/* Toggle mode */}
                <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.82rem', color: '#8b8b9e' }}>
                    {mode === 'login' ? (
                        <>계정이 없으신가요? <button onClick={() => { setMode('signup'); setError(''); setSuccessMsg(''); }} style={{ background: 'none', border: 'none', color: '#818cf8', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}>회원가입</button></>
                    ) : (
                        <>이미 계정이 있으신가요? <button onClick={() => { setMode('login'); setError(''); setSuccessMsg(''); }} style={{ background: 'none', border: 'none', color: '#818cf8', fontWeight: 700, cursor: 'pointer', fontSize: '0.82rem' }}>로그인</button></>
                    )}
                </p>
            </div>
        </div>
    );
}
