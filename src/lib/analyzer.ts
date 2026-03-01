import { ProductData, AnalysisResult, AnalysisIssue, AnalysisStrength, CategoryScore, ActionPlanItem } from './types';

interface CategoryScoreTracker {
    [key: string]: { score: number; maxScore: number; icon: string };
}

export function performExpertAnalysis(data: ProductData): AnalysisResult {
    const issues: AnalysisIssue[] = [];
    const strengths: AnalysisStrength[] = [];
    let totalScore = 100;

    // Category scoring system
    const categories: CategoryScoreTracker = {
        'SEO': { score: 25, maxScore: 25, icon: '🔍' },
        '비주얼': { score: 20, maxScore: 20, icon: '🎨' },
        '신뢰도': { score: 20, maxScore: 20, icon: '⭐' },
        '정보': { score: 15, maxScore: 15, icon: '📋' },
        'UX': { score: 10, maxScore: 10, icon: '📱' },
        '마케팅': { score: 10, maxScore: 10, icon: '📢' },
    };

    function deductCategory(cat: string, points: number) {
        if (categories[cat]) {
            categories[cat].score = Math.max(0, categories[cat].score - points);
        }
    }

    // ─── 1. Product Title / SEO ───
    const titleLength = (data.productName || '').length;
    if (titleLength === 0) {
        issues.push({
            category: 'SEO',
            severity: 'critical',
            title: '상품명을 추출할 수 없습니다',
            description: '페이지 접근 또는 크롤링 이슈로 상품명을 확인할 수 없습니다. 보안 캡차가 작동했을 수 있습니다.',
            recommendation: '페이지가 정상적으로 로드되었는지 확인하세요. 다시 분석을 시도해주세요.',
            impact: '검색 노출 및 클릭률에 직접적 영향',
        });
        totalScore -= 15;
        deductCategory('SEO', 15);
    } else if (titleLength > 50) {
        issues.push({
            category: 'SEO',
            severity: 'high',
            title: '상품명이 키워드 나열식입니다',
            description: `현재 상품명(${titleLength}자)이 과도하게 길어 키워드 나열식으로 보입니다. 네이버 검색에서 상위 노출되려면 브랜드명 + 핵심 키워드 조합이 더 효과적입니다.`,
            currentValue: data.productName,
            recommendation: '브랜드명을 앞에 배치하고, 핵심 검색 키워드 3~4개로 30~40자 이내로 최적화하세요. 예: [브랜드명] 주요상품명 | 핵심키워드1 핵심키워드2',
            impact: '검색 노출 순위 최대 30% 하락 가능',
        });
        totalScore -= 8;
        deductCategory('SEO', 8);
    } else {
        strengths.push({ category: 'SEO', title: '상품명 길이가 적절합니다', description: `${titleLength}자로 적절한 길이입니다.` });
    }

    // OG tags check
    if (!data.ogDesc || data.ogDesc.length < 10) {
        issues.push({
            category: 'SEO',
            severity: 'medium',
            title: 'OG 메타 설명이 부족합니다',
            description: 'Open Graph 메타 설명이 없거나 너무 짧습니다. SNS 공유 시 매력적인 미리보기를 보여주지 못합니다.',
            recommendation: '50~150자의 매력적인 OG 설명을 설정하세요. 핵심 키워드와 가치 제안을 포함하세요.',
            impact: 'SNS 공유 클릭률 50% 이상 차이',
        });
        totalScore -= 3;
        deductCategory('SEO', 3);
    }

    // ─── 2. Price ───
    if (data.discountRate && data.discountRate.trim() !== '') {
        strengths.push({
            category: '마케팅',
            title: '할인 가격 표시가 있습니다',
            description: `${data.discountRate} 할인이 적용되어 가격 경쟁력을 어필하고 있습니다.`
        });
    }
    if (!data.price || data.price.trim() === '') {
        issues.push({
            category: '정보',
            severity: 'medium',
            title: '가격 정보를 추출할 수 없습니다',
            description: '가격 정보가 추출되지 않았습니다. 페이지 접근 이슈일 수 있습니다.',
            recommendation: '가격이 눈에 잘 보이는 위치에 표시되어 있는지 확인하세요.',
            impact: '구매 전환율에 직접적 영향',
        });
        totalScore -= 5;
        deductCategory('정보', 5);
    }

    // ─── 3. Reviews ───
    if (data.reviewCount === 0) {
        issues.push({
            category: '신뢰도',
            severity: 'critical',
            title: '⚡ 리뷰가 0건입니다 — 가장 시급한 문제',
            description: '리뷰가 없으면 초기 고객의 구매 전환율이 급격히 떨어집니다. 네이버 스마트스토어에서 리뷰는 검색 랭킹과 구매 결정의 가장 중요한 요소입니다. 리뷰 0건 상품은 100건 상품 대비 전환율이 최대 70% 낮습니다.',
            currentValue: '리뷰 0건',
            recommendation: '① 체험단 모집 (네이버 체험단, 리뷰노트 등) ② 첫 구매 리뷰 이벤트 (포토리뷰 시 적립금 지급) ③ SNS 리뷰 캠페인을 즉시 실행하세요.',
            impact: '전환율 최대 70% 차이',
        });
        totalScore -= 20;
        deductCategory('신뢰도', 20);
    } else if (data.reviewCount < 10) {
        issues.push({
            category: '신뢰도',
            severity: 'high',
            title: `리뷰가 ${data.reviewCount}건으로 부족합니다`,
            description: '최소 30건 이상의 리뷰가 있어야 고객 신뢰도를 확보할 수 있습니다.',
            currentValue: `리뷰 ${data.reviewCount}건`,
            recommendation: '포토리뷰 이벤트와 텍스트리뷰 이벤트를 병행하여 리뷰를 빠르게 확보하세요.',
            impact: '구매 결정률 40~60% 영향',
        });
        totalScore -= 12;
        deductCategory('신뢰도', 12);
    } else if (data.reviewCount < 30) {
        issues.push({
            category: '신뢰도',
            severity: 'medium',
            title: `리뷰 ${data.reviewCount}건 — 더 확보하면 좋습니다`,
            description: '리뷰가 30건 이상이면 신뢰도가 크게 향상됩니다.',
            currentValue: `리뷰 ${data.reviewCount}건`,
            recommendation: '포토리뷰 비율을 높이고, 리뷰 이벤트를 지속적으로 운영하세요.',
            impact: '신뢰도 체감 20~30% 차이',
        });
        totalScore -= 5;
        deductCategory('신뢰도', 5);
    } else {
        strengths.push({ category: '신뢰도', title: `리뷰 ${data.reviewCount}건 확보`, description: '충분한 리뷰가 확보되어 있어 신뢰도가 높습니다.' });
    }

    // ─── 4. Images ───
    const imgCount = data.detailImages.length;
    if (imgCount < 3) {
        issues.push({
            category: '비주얼',
            severity: 'high',
            title: `상세 이미지가 ${imgCount}장으로 너무 적습니다`,
            description: '상세 이미지가 최소 8~15장은 있어야 합니다. 제품 실사, 실사용 사진, 소재 설명, 옵션 안내 등 다양한 이미지가 필요합니다.',
            recommendation: '제품 실사 사진 3~5장, 실사용 사진 2~3장, 옵션/소재 설명 이미지 3~5장을 추가하세요.',
            impact: '상세페이지 체류시간 최대 3배 차이',
        });
        totalScore -= 15;
        deductCategory('비주얼', 15);
    } else if (imgCount > 25) {
        issues.push({
            category: 'UX',
            severity: 'medium',
            title: `이미지가 ${imgCount}장으로 과도합니다`,
            description: '이미지가 너무 많으면 스크롤 피로도가 높아지고 모바일에서 로딩 속도가 느려집니다. 핵심 정보만 남기세요.',
            recommendation: '핵심 이미지 15~20장으로 압축하고, 옵션 카탈로그는 1~2장으로 요약하세요.',
            impact: '이탈률 증가 가능',
        });
        totalScore -= 5;
        deductCategory('UX', 5);
    } else {
        strengths.push({ category: '비주얼', title: `상세 이미지 ${imgCount}장`, description: '적절한 수의 이미지가 포함되어 있습니다.' });
    }

    // Check alt text on images
    const imagesWithoutAlt = data.detailImages.filter(img => !img.alt || img.alt.trim() === '');
    if (imagesWithoutAlt.length > data.detailImages.length * 0.5 && data.detailImages.length > 0) {
        issues.push({
            category: 'SEO',
            severity: 'medium',
            title: `이미지 ${imagesWithoutAlt.length}개에 alt 텍스트가 없습니다`,
            description: 'alt 텍스트는 이미지 SEO와 접근성에 중요합니다. 네이버 검색에서도 이미지 검색 노출에 영향을 줍니다.',
            recommendation: '모든 이미지에 제품 관련 alt 텍스트를 추가하세요.',
            impact: '이미지 검색 노출 기회 상실',
        });
        totalScore -= 4;
        deductCategory('SEO', 4);
    }

    // ─── 5. Page Height ───
    if (data.detailPageHeight > 30000) {
        issues.push({
            category: 'UX',
            severity: 'high',
            title: '상세페이지가 너무 깁니다',
            description: `페이지 높이가 약 ${Math.round(data.detailPageHeight / 1000)}K 픽셀로, 모바일에서 50회 이상 스크롤이 필요합니다. 이탈률이 높아질 수 있습니다.`,
            currentValue: `약 ${Math.round(data.detailPageHeight / 1000)}K px`,
            recommendation: '옵션 카탈로그와 반복 콘텐츠를 압축하고, 핵심 정보를 상단에 배치하세요.',
            impact: '이탈률 30~50% 증가 위험',
        });
        totalScore -= 8;
        deductCategory('UX', 8);
    } else if (data.detailPageHeight > 15000 && data.detailPageHeight <= 30000) {
        strengths.push({ category: 'UX', title: '페이지 길이가 적당합니다', description: `약 ${Math.round(data.detailPageHeight / 1000)}K 픽셀로 적절한 정보량입니다.` });
    } else if (data.detailPageHeight < 3000 && data.detailPageHeight > 0) {
        issues.push({
            category: 'UX',
            severity: 'medium',
            title: '상세페이지 내용이 너무 짧습니다',
            description: '상세 설명이 부족하면 고객이 충분한 정보를 얻지 못해 이탈할 수 있습니다.',
            recommendation: '제품 특징, 사용 방법, 소재 정보, 사이즈 정보 등을 추가하세요.',
            impact: '정보 부족 이탈률 증가',
        });
        totalScore -= 8;
        deductCategory('UX', 8);
    }

    // ─── 6. Content Analysis ───
    const ca = data.contentAnalysis;
    if (ca) {
        if (!ca.hasKC) {
            issues.push({
                category: '신뢰도',
                severity: 'high',
                title: 'KC인증 정보가 확인되지 않습니다',
                description: '어린이용/식품/화장품 등의 제품은 KC인증이 필수입니다. 상세페이지에 인증 정보를 명시해야 합니다.',
                recommendation: 'KC인증 번호와 배지를 상세페이지 상단 1/3 지점에 크게 배치하세요.',
                impact: '법적 필수 / 소비자 안전 신뢰 ↑',
            });
            totalScore -= 10;
            deductCategory('신뢰도', 10);
        } else {
            strengths.push({ category: '신뢰도', title: '인증/안전 관련 정보 확인', description: 'KC인증 또는 안전 관련 정보가 페이지에 포함되어 있습니다.' });
        }

        if (!ca.hasSizeInfo) {
            issues.push({
                category: '정보',
                severity: 'medium',
                title: '사이즈/크기 정보가 부족합니다',
                description: '제품의 정확한 크기/치수 정보가 없으면 고객이 구매를 주저합니다.',
                recommendation: '제품의 가로×세로×높이를 cm/mm 단위로 상세히 안내하세요. 비교 사진도 효과적입니다.',
                impact: '반품률 감소 / 구매 확신 ↑',
            });
            totalScore -= 5;
            deductCategory('정보', 5);
        }

        if (!ca.hasMaterialInfo) {
            issues.push({
                category: '정보',
                severity: 'medium',
                title: '소재/재질 정보가 부족합니다',
                description: '제품이 어떤 소재로 만들어졌는지 고객이 파악하기 어렵습니다.',
                recommendation: '사용된 재질, 두께, 내구성 등의 정보를 상세히 안내하세요.',
                impact: '고객 문의 감소 / 구매 결정 ↑',
            });
            totalScore -= 5;
            deductCategory('정보', 5);
        } else {
            strengths.push({ category: '정보', title: '소재/재질 정보 포함', description: '제품의 재질 정보가 안내되어 있어 구매 결정에 도움이 됩니다.' });
        }

        if (ca.videoCount === 0) {
            issues.push({
                category: '비주얼',
                severity: 'low',
                title: '동영상 콘텐츠가 없습니다',
                description: '동영상은 제품의 실물 느낌을 생생하게 전달하여 전환율을 15~30% 향상시킵니다.',
                recommendation: '15~30초 제품 소개 영상 또는 GIF를 추가해보세요.',
                impact: '전환율 15~30% 향상 가능',
            });
            totalScore -= 3;
            deductCategory('비주얼', 3);
        } else {
            strengths.push({ category: '비주얼', title: '동영상 콘텐츠 포함', description: '동영상이 포함되어 있어 제품을 생동감 있게 보여줍니다.' });
        }

        if (!ca.hasGiftInfo) {
            issues.push({
                category: '마케팅',
                severity: 'low',
                title: '선물/단체주문 안내가 없습니다',
                description: '선물 또는 단체 주문 수요를 놓치고 있을 수 있습니다.',
                recommendation: '단체 주문 할인, 선물 포장 옵션 등을 안내하여 객단가를 높이세요.',
                impact: '객단가 UP 기회 상실',
            });
            totalScore -= 3;
            deductCategory('마케팅', 3);
        }

        if (!ca.hasReturnPolicy) {
            issues.push({
                category: '정보',
                severity: 'medium',
                title: '교환/반품 정책 안내가 부족합니다',
                description: '교환/반품이 용이하다는 신뢰를 줘야 구매 전환율이 높아집니다.',
                recommendation: '교환/반품 정책을 상세히 안내하고, 특히 주문제작 상품이면 제한 사항을 명확히 기재하세요.',
                impact: '구매 안심 효과 ↑',
            });
            totalScore -= 4;
            deductCategory('정보', 4);
        }

        if (!ca.hasShippingInfo) {
            issues.push({
                category: '정보',
                severity: 'medium',
                title: '배송 정보가 부족합니다',
                description: '배송 기간과 배송비 정보는 구매 결정에 큰 영향을 줍니다.',
                recommendation: '예상 배송 기간, 배송비, 무료배송 조건 등을 명시하세요.',
                impact: '배송비 확인 위한 이탈 방지',
            });
            totalScore -= 4;
            deductCategory('정보', 4);
        } else {
            strengths.push({ category: '정보', title: '배송 정보 포함', description: '배송 관련 정보가 안내되어 있습니다.' });
        }

        // Text content depth check
        if (ca.textLength < 500 && ca.textLength > 0) {
            issues.push({
                category: 'SEO',
                severity: 'low',
                title: '텍스트 콘텐츠가 부족합니다',
                description: '검색 엔진 최적화를 위해 최소 1,000자 이상의 상세 텍스트가 권장됩니다.',
                recommendation: '제품 스토리, 사용 후기, 활용 팁 등 텍스트를 보강하세요.',
                impact: '검색 노출 품질 점수 ↓',
            });
            totalScore -= 2;
            deductCategory('SEO', 2);
        }
    }

    // ─── 7. Q&A ───
    if (data.qnaCount === 0) {
        issues.push({
            category: '마케팅',
            severity: 'low',
            title: 'Q&A가 0건입니다',
            description: 'FAQ를 선제적으로 등록하면 고객 문의를 줄이고 신뢰도를 높일 수 있습니다.',
            recommendation: '자주 묻는 질문 5~10개를 미리 등록하세요. 배송, 옵션, 주문방법 등을 포함하세요.',
            impact: 'CS 비용 절감 / 신뢰도 ↑',
        });
        totalScore -= 2;
        deductCategory('마케팅', 2);
    }

    // ─── Score clamping ───
    totalScore = Math.max(0, Math.min(100, totalScore));

    // ─── Category Scores ───
    const categoryScores: CategoryScore[] = Object.entries(categories).map(([cat, data]) => ({
        category: cat,
        score: Math.round((data.score / data.maxScore) * 100),
        maxScore: data.maxScore,
        icon: data.icon,
    }));

    // ─── Action Plan (Priority-based) ───
    const actionPlan: ActionPlanItem[] = generateActionPlan(issues);

    // ─── Summary ───
    const criticalCount = issues.filter(i => i.severity === 'critical').length;
    const highCount = issues.filter(i => i.severity === 'high').length;
    const mediumCount = issues.filter(i => i.severity === 'medium').length;
    const lowCount = issues.filter(i => i.severity === 'low').length;

    let grade: string;
    if (totalScore >= 90) grade = 'A+';
    else if (totalScore >= 80) grade = 'A';
    else if (totalScore >= 70) grade = 'B+';
    else if (totalScore >= 60) grade = 'B';
    else if (totalScore >= 50) grade = 'C';
    else if (totalScore >= 40) grade = 'D';
    else grade = 'F';

    return {
        issues: issues.sort((a, b) => {
            const order = { critical: 0, high: 1, medium: 2, low: 3 };
            return order[a.severity] - order[b.severity];
        }),
        strengths,
        summary: { grade, totalScore, criticalCount, highCount, mediumCount, lowCount, totalIssues: issues.length, totalStrengths: strengths.length },
        totalScore,
        categoryScores,
        actionPlan,
    };
}

function generateActionPlan(issues: AnalysisIssue[]): ActionPlanItem[] {
    const plan: ActionPlanItem[] = [];
    let priority = 1;

    // Critical issues → immediate action
    const criticals = issues.filter(i => i.severity === 'critical');
    for (const issue of criticals) {
        plan.push({
            priority: priority++,
            title: issue.title.replace('⚡ ', ''),
            description: issue.recommendation,
            effort: issue.category === '신뢰도' ? 'medium' : 'low',
            impact: 'high',
            timeline: '즉시 (1~3일)',
            category: issue.category,
        });
    }

    // High issues → short-term
    const highs = issues.filter(i => i.severity === 'high');
    for (const issue of highs) {
        plan.push({
            priority: priority++,
            title: issue.title,
            description: issue.recommendation,
            effort: 'medium',
            impact: 'high',
            timeline: '단기 (1~2주)',
            category: issue.category,
        });
    }

    // Medium issues → mid-term
    const mediums = issues.filter(i => i.severity === 'medium');
    for (const issue of mediums) {
        plan.push({
            priority: priority++,
            title: issue.title,
            description: issue.recommendation,
            effort: 'medium',
            impact: 'medium',
            timeline: '중기 (2~4주)',
            category: issue.category,
        });
    }

    // Low issues → optional
    const lows = issues.filter(i => i.severity === 'low');
    for (const issue of lows) {
        plan.push({
            priority: priority++,
            title: issue.title,
            description: issue.recommendation,
            effort: 'low',
            impact: 'low',
            timeline: '선택 (1~2개월)',
            category: issue.category,
        });
    }

    return plan;
}
