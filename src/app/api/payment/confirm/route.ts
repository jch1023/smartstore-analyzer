import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

const TOSS_SECRET = process.env.TOSS_SECRET_KEY || '';

export async function POST(request: NextRequest) {
    try {
        const { orderId, paymentKey, amount, userId, demo } = await request.json();

        if (!orderId || !amount || !userId) {
            return NextResponse.json({ error: '필수 정보가 누락되었습니다.' }, { status: 400 });
        }

        const supabase = createServerClient();

        // Real TossPayments confirmation
        if (!demo && TOSS_SECRET && TOSS_SECRET !== 'test_sk_your_secret_key_here') {
            const tossRes = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${Buffer.from(TOSS_SECRET + ':').toString('base64')}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ paymentKey, orderId, amount }),
            });

            if (!tossRes.ok) {
                const errData = await tossRes.json();
                return NextResponse.json(
                    { error: errData.message || '결제 확인에 실패했습니다.' },
                    { status: 400 }
                );
            }
        }

        if (supabase) {
            // Update payment status
            await supabase
                .from('payments')
                .update({ status: 'success', payment_key: paymentKey })
                .eq('order_id', orderId);

            // Get payment info to determine plan
            const { data: payment } = await supabase
                .from('payments')
                .select('plan, credits_added')
                .eq('order_id', orderId)
                .single();

            if (payment) {
                const planDays = payment.plan.includes('yearly') ? 365 : 30;
                const expiresAt = new Date();
                expiresAt.setDate(expiresAt.getDate() + planDays);

                // Update user profile
                await supabase
                    .from('profiles')
                    .update({
                        plan: 'pro',
                        credits: 9999,
                        plan_expires_at: expiresAt.toISOString(),
                        updated_at: new Date().toISOString(),
                    })
                    .eq('id', userId);
            }
        }

        return NextResponse.json({ success: true });
    } catch (error: unknown) {
        console.error('Payment confirm error:', error);
        return NextResponse.json(
            { error: '결제 확인 처리 중 오류가 발생했습니다.' },
            { status: 500 }
        );
    }
}
