import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

export async function GET() {
    try {
        const supabase = createServerClient();

        if (!supabase) {
            return NextResponse.json({ reports: [], message: 'Supabase가 설정되지 않았습니다. .env.local을 확인하세요.' });
        }

        const { data, error } = await supabase
            .from('reports')
            .select('id, analysis_id, url, product_name, store_name, score, grade, issues_count, strengths_count, created_at')
            .order('created_at', { ascending: false })
            .limit(20);

        if (error) throw error;

        return NextResponse.json({ reports: data || [] });
    } catch (error: unknown) {
        console.error('Reports API error:', error);
        return NextResponse.json({ reports: [], error: 'Failed to fetch reports' });
    }
}
