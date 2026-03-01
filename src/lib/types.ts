export interface AnalysisIssue {
    category: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    title: string;
    description: string;
    currentValue?: string;
    recommendation: string;
    impact?: string;
}

export interface AnalysisStrength {
    category: string;
    title: string;
    description: string;
}

export interface ImageInfo {
    index: number;
    src: string;
    alt: string;
    width: number;
    height: number;
    isLazy: boolean;
}

export interface ContentAnalysis {
    hasKC: boolean;
    hasSizeInfo: boolean;
    hasMaterialInfo: boolean;
    hasOrderGuide: boolean;
    hasReturnPolicy: boolean;
    hasShippingInfo: boolean;
    hasFontInfo: boolean;
    hasGiftInfo: boolean;
    textLength: number;
    videoCount: number;
    fullText: string;
}

export interface CategoryScore {
    category: string;
    score: number;
    maxScore: number;
    icon: string;
}

export interface ActionPlanItem {
    priority: number;
    title: string;
    description: string;
    effort: 'low' | 'medium' | 'high';
    impact: 'low' | 'medium' | 'high';
    timeline: string;
    category: string;
}

export interface ProductData {
    url: string;
    storeName: string;
    productName: string;
    price: string;
    originalPrice: string;
    discountRate: string;
    reviewCount: number;
    qnaCount: number;
    followers: string;
    detailImages: ImageInfo[];
    screenshots: string[];
    detailPageHeight: number;
    contentAnalysis: ContentAnalysis | null;
    ogImage: string;
    ogDesc: string;
}

export interface AnalysisResult {
    issues: AnalysisIssue[];
    strengths: AnalysisStrength[];
    summary: AnalysisSummary;
    totalScore: number;
    categoryScores: CategoryScore[];
    actionPlan: ActionPlanItem[];
}

export interface AnalysisSummary {
    grade: string;
    totalScore: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    totalIssues: number;
    totalStrengths: number;
}

export interface Report {
    id?: string;
    analysis_id: string;
    url: string;
    product_name: string;
    store_name: string;
    score: number;
    grade: string;
    issues_count: number;
    strengths_count: number;
    product_data: ProductData;
    analysis_result: AnalysisResult;
    screenshots: string[];
    created_at?: string;
}

export interface HistoryItem {
    id: string;
    url: string;
    productName: string;
    storeName: string;
    score: number;
    grade: string;
    issuesCount: number;
    strengthsCount: number;
    analyzedAt: string;
}
