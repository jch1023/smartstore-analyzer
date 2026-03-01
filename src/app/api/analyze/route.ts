import { NextRequest, NextResponse } from 'next/server';
import { scrapeSmartStore } from '@/lib/scraper';
import { performExpertAnalysis } from '@/lib/analyzer';
import { createServerClient } from '@/lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import type { Report } from '@/lib/types';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { url } = body;

        if (!url || !url.includes('smartstore.naver.com')) {
            return NextResponse.json(
                { error: '유효한 네이버 스마트스토어 URL을 입력해주세요.' },
                { status: 400 }
            );
        }

        const analysisId = uuidv4().slice(0, 8);

        // Scrape the page
        const { productData, screenshotBuffers } = await scrapeSmartStore(url);

        // Perform analysis
        const analysisResult = performExpertAnalysis(productData);

        // Try Supabase upload (optional)
        const supabase = createServerClient();
        const screenshotUrls: string[] = [];

        if (supabase) {
            try {
                for (const ss of screenshotBuffers) {
                    const filePath = `reports/${analysisId}/${ss.name}`;
                    const { data: uploadData, error: uploadError } = await supabase.storage
                        .from('screenshots')
                        .upload(filePath, ss.buffer, {
                            contentType: 'image/png',
                            upsert: true,
                        });

                    if (!uploadError && uploadData) {
                        const { data: publicUrl } = supabase.storage
                            .from('screenshots')
                            .getPublicUrl(filePath);
                        screenshotUrls.push(publicUrl.publicUrl);
                    }
                }

                // Save report to DB
                const report: Omit<Report, 'id' | 'created_at'> = {
                    analysis_id: analysisId,
                    url,
                    product_name: productData.productName || '알 수 없음',
                    store_name: productData.storeName || '알 수 없음',
                    score: analysisResult.totalScore,
                    grade: analysisResult.summary.grade,
                    issues_count: analysisResult.issues.length,
                    strengths_count: analysisResult.strengths.length,
                    product_data: productData,
                    analysis_result: analysisResult,
                    screenshots: screenshotUrls,
                };

                await supabase.from('reports').insert(report);
            } catch (dbErr) {
                console.warn('Supabase save skipped:', dbErr);
            }
        }

        // Convert screenshots to base64 for response
        const screenshotBase64 = screenshotBuffers.map(ss => ({
            name: ss.name,
            data: `data:image/png;base64,${ss.buffer.toString('base64')}`,
        }));

        return NextResponse.json({
            analysisId,
            productData: {
                ...productData,
                screenshots: screenshotUrls.length > 0 ? screenshotUrls : screenshotBase64.map(s => s.data),
            },
            analysisResult,
            screenshotBase64,
            screenshotUrls: screenshotUrls.length > 0 ? screenshotUrls : undefined,
        });
    } catch (error: unknown) {
        console.error('Analysis API error:', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: `분석 중 오류가 발생했습니다: ${message}` },
            { status: 500 }
        );
    }
}
