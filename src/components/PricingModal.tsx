'use client';

import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';

interface PricingModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const PLANS = [
    {
        id: 'free',
        name: 'Free',
        price: '₩0',
        period: '',
        credits: '3회 / 월',
        features: ['기본 상세페이지 분석', '레이더 차트', '액션 플랜', 'HTML 보고서 다운로드'],
        cta: '현재 플랜',
        popular: false,
        color: '#8b8b9e',
    },
    {
        id: 'pro_monthly',
        name: 'Pro',
        price: '₩9,900',
        period: '/ 월',
        credits: '무제한',
        features: ['무제한 분석', '레이더 차트', '액션 플랜', 'HTML 보고서 다운로드', '분석 히스토리 저장', '우선순위 지원'],
        cta: '시작하기',
        popular: true,
        amount: 9900,
        color: '#818cf8',
    },
    {
        id: 'pro_yearly',
        name: 'Pro (연간)',
        price: '₩99,000',
        period: '/ 년',
        credits: '무제한',
        features: ['월간 Pro의 모든 기능', '2개월 무료 (17% 할인)', '연간 결제 할인'],
        cta: '연간 시작',
        popular: false,
        amount: 99000,
        color: '#a78bfa',
    },
];

export default function PricingModal({ isOpen, onClose }: PricingModalProps) {
    const { profile, user } = useAuth();
    const [loading, setLoading] = useState<string | null>(null);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handlePurchase = async (planId: string, amount: number) => {
        if (!user) return;
        setLoading(planId);
        setError('');

        try {
            const res = await fetch('/api/payment/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ planId, amount, userId: user.id }),
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.error || '결제 생성 실패');

            // Redirect to Toss payment page
            if (data.checkoutUrl) {
                window.location.href = data.checkoutUrl;
            } else if (data.orderId) {
                // Use TossPayments SDK if loaded
                const tossClientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY;
                if (tossClientKey && tossClientKey !== 'test_ck_your_client_key_here') {
                    // @ts-expect-error TossPayments SDK loaded via script
                    const tossPayments = window.TossPayments?.(tossClientKey);
                    if (tossPayments) {
                        await tossPayments.requestPayment('카드', {
                            amount: data.amount,
                            orderId: data.orderId,
                            orderName: data.orderName,
                            customerName: profile?.display_name || '고객',
                            successUrl: `${window.location.origin}/payment/success`,
                            failUrl: `${window.location.origin}/payment/fail`,
                        });
                    }
                } else {
                    // Demo mode: simulate payment
                    const confirm = window.confirm(
                        `[데모 모드] ${data.orderName}\n금액: ₩${data.amount.toLocaleString()}\n\n실제 결제는 토스페이먼츠 키 설정 후 가능합니다.\n\n데모 결제를 진행하시겠습니까?`
                    );
                    if (confirm) {
                        const confirmRes = await fetch('/api/payment/confirm', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                orderId: data.orderId,
                                paymentKey: `demo_${Date.now()}`,
                                amount: data.amount,
                                userId: user.id,
                                demo: true,
                            }),
                        });
                        const confirmData = await confirmRes.json();
                        if (confirmData.success) {
                            alert('✅ 결제가 완료되었습니다! Pro 플랜이 활성화됩니다.');
                            window.location.reload();
                        } else {
                            throw new Error(confirmData.error || '결제 확인 실패');
                        }
                    }
                }
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : '결제 처리 중 오류');
        } finally {
            setLoading(null);
        }
    };

    return (
        <div onClick={onClose} style={{
            position: 'fixed', inset: 0, zIndex: 1100,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'fadeIn 0.2s ease-out', padding: 20,
        }}>
            <div onClick={e => e.stopPropagation()} style={{
                width: '100%', maxWidth: 900, borderRadius: 24,
                background: 'linear-gradient(180deg, #111119 0%, #0d0d14 100%)',
                border: '1px solid rgba(255,255,255,0.06)',
                padding: '40px 36px', position: 'relative',
                boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
                maxHeight: '90vh', overflowY: 'auto',
            }}>
                <button onClick={onClose} style={{
                    position: 'absolute', top: 16, right: 16,
                    background: 'rgba(255,255,255,0.06)', border: 'none',
                    color: '#8b8b9e', width: 32, height: 32, borderRadius: '50%',
                    fontSize: '1rem', cursor: 'pointer', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                }}>✕</button>

                <div style={{ textAlign: 'center', marginBottom: 36 }}>
                    <h2 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 8 }}>💎 요금제 선택</h2>
                    <p style={{ color: '#8b8b9e', fontSize: '0.9rem' }}>
                        현재: <strong style={{ color: '#818cf8' }}>{profile?.plan === 'pro' ? 'Pro' : 'Free'}</strong> 플랜
                        {profile?.plan === 'free' && <> · 남은 크레딧: <strong style={{ color: '#f0f0f5' }}>{profile?.credits ?? 3}회</strong></>}
                    </p>
                </div>

                {error && (
                    <div style={{ padding: '12px 16px', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: '#fca5a5', fontSize: '0.85rem', marginBottom: 20, textAlign: 'center' }}>
                        ❌ {error}
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 16 }}>
                    {PLANS.map(plan => {
                        const isCurrent = profile?.plan === 'free' && plan.id === 'free' ||
                            profile?.plan === 'pro' && (plan.id === 'pro_monthly' || plan.id === 'pro_yearly');
                        return (
                            <div key={plan.id} style={{
                                borderRadius: 20, padding: '28px 24px',
                                border: `1px solid ${plan.popular ? 'rgba(129,140,248,0.3)' : 'rgba(255,255,255,0.06)'}`,
                                background: plan.popular ? 'rgba(129,140,248,0.05)' : 'var(--bg-card)',
                                position: 'relative', transition: 'all 0.3s',
                            }}>
                                {plan.popular && (
                                    <div style={{
                                        position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                                        background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                                        color: '#fff', fontSize: '0.7rem', fontWeight: 700,
                                        padding: '4px 16px', borderRadius: 20,
                                    }}>인기</div>
                                )}

                                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: plan.color, marginBottom: 4 }}>{plan.name}</h3>
                                <div style={{ marginBottom: 16 }}>
                                    <span style={{ fontSize: '2rem', fontWeight: 900 }}>{plan.price}</span>
                                    <span style={{ fontSize: '0.85rem', color: '#8b8b9e' }}>{plan.period}</span>
                                </div>
                                <div style={{
                                    fontSize: '0.82rem', fontWeight: 600,
                                    padding: '6px 12px', borderRadius: 8,
                                    background: 'rgba(129,140,248,0.08)',
                                    color: '#a5b4fc', display: 'inline-block', marginBottom: 18,
                                }}>분석 {plan.credits}</div>

                                <ul style={{ listStyle: 'none', padding: 0, marginBottom: 24 }}>
                                    {plan.features.map((f, i) => (
                                        <li key={i} style={{ fontSize: '0.83rem', color: '#8b8b9e', padding: '5px 0', display: 'flex', gap: 8 }}>
                                            <span style={{ color: '#22c55e' }}>✓</span> {f}
                                        </li>
                                    ))}
                                </ul>

                                {plan.id === 'free' ? (
                                    <button disabled style={{
                                        width: '100%', padding: '12px', borderRadius: 10,
                                        border: '1px solid rgba(255,255,255,0.08)',
                                        background: 'transparent', color: '#56566a',
                                        fontWeight: 600, fontSize: '0.88rem', cursor: 'default',
                                    }}>{isCurrent ? '현재 플랜' : plan.cta}</button>
                                ) : (
                                    <button
                                        onClick={() => handlePurchase(plan.id, plan.amount!)}
                                        disabled={!!loading || isCurrent}
                                        style={{
                                            width: '100%', padding: '12px', borderRadius: 10, border: 'none',
                                            background: isCurrent ? 'rgba(129,140,248,0.2)' :
                                                loading === plan.id ? 'rgba(129,140,248,0.3)' :
                                                    'linear-gradient(135deg, #6366f1, #818cf8)',
                                            color: '#fff', fontWeight: 700, fontSize: '0.88rem',
                                            cursor: isCurrent || loading ? 'default' : 'pointer',
                                            boxShadow: isCurrent || loading ? 'none' : '0 4px 16px rgba(99,102,241,0.3)',
                                            transition: 'all 0.2s',
                                        }}>
                                        {isCurrent ? '현재 플랜' : loading === plan.id ? '처리 중...' : plan.cta}
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>

                <p style={{ textAlign: 'center', marginTop: 24, fontSize: '0.75rem', color: '#56566a' }}>
                    🔒 토스페이먼츠로 안전하게 결제됩니다 · 언제든 해지 가능
                </p>
            </div>
        </div>
    );
}
