import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';

const PLAN_CONFIG: Record<string, { name: string; credits: number; plan: string; days: number }> = {
    pro_monthly: { name: 'SmartStore Analyzer Pro (월간)', credits: 9999, plan: 'pro', days: 30 },
    pro_yearly: { name: 'SmartStore Analyzer Pro (연간)', credits: 9999, plan: 'pro', days: 365 },
};

export async function POST(request: NextRequest) {
    try {
        const { planId, amount, userId } = await request.json();

        if (!planId || !amount || !userId) {
            return NextResponse.json({ error: '필수 정보가 누락되었습니다.' }, { status: 400 });
        }

        const config = PLAN_CONFIG[planId];
        if (!config) {
            return NextResponse.json({ error: '유효하지 않은 플랜입니다.' }, { status: 400 });
        }

        const orderId = `ssa_${uuidv4().slice(0, 12)}_${Date.now()}`;

        // Save pending payment to DB
        const supabase = createServerClient();
        if (supabase) {
            await supabase.from('payments').insert({
                user_id: userId,
                order_id: orderId,
                amount,
                plan: planId,
                credits_added: config.credits,
                status: 'pending',
                provider: 'toss',
            });
        }

        return NextResponse.json({
            orderId,
            amount,
            orderName: config.name,
            plan: planId,
        });
    } catch (error: unknown) {
        console.error('Payment create error:', error);
        return NextResponse.json(
            { error: '결제 주문 생성에 실패했습니다.' },
            { status: 500 }
        );
    }
}
