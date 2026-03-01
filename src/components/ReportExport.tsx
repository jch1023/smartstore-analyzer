'use client';
import type { ProductData, AnalysisResult } from '@/lib/types';

export function generateReportHTML(product: ProductData, result: AnalysisResult): string {
    const sevColor: Record<string, string> = { critical: '#ef4444', high: '#f97316', medium: '#eab308', low: '#3b82f6' };
    const sevLabel: Record<string, string> = { critical: '심각', high: '높음', medium: '보통', low: '낮음' };
    const gradeColor: Record<string, string> = {
        'A+': '#00e676', 'A': '#66bb6a', 'B+': '#ffee58', 'B': '#ffa726', 'C': '#ef5350', 'D': '#d32f2f', 'F': '#b71c1c'
    };

    const issuesHTML = result.issues.map(issue => `
    <div style="border-left:4px solid ${sevColor[issue.severity]};padding:16px 20px;margin-bottom:12px;background:#f9f9f9;border-radius:8px;">
      <span style="font-size:11px;font-weight:700;color:${sevColor[issue.severity]};text-transform:uppercase;">${sevLabel[issue.severity]} · ${issue.category}</span>
      <h4 style="margin:6px 0 4px;font-size:15px;">${issue.title}</h4>
      <p style="color:#555;font-size:13px;margin-bottom:8px;">${issue.description}</p>
      ${issue.currentValue ? `<div style="background:#eee;padding:6px 10px;border-radius:4px;font-size:12px;margin-bottom:8px;">현재: <code>${issue.currentValue}</code></div>` : ''}
      <div style="background:#e8f5e9;padding:8px 12px;border-radius:6px;font-size:13px;">💡 <strong>개선안:</strong> ${issue.recommendation}</div>
    </div>`).join('');

    const strengthsHTML = result.strengths.map(s => `
    <div style="padding:14px 18px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;">
      <span style="font-size:11px;color:#16a34a;font-weight:700;">${s.category}</span>
      <h4 style="margin:4px 0 2px;font-size:14px;">✅ ${s.title}</h4>
      <p style="color:#555;font-size:13px;">${s.description}</p>
    </div>`).join('');

    const actionHTML = result.actionPlan.slice(0, 10).map(a => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:center;font-weight:700;">${a.priority}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;">${a.title}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;font-size:12px;color:#666;">${a.timeline}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #eee;font-size:12px;">${a.description}</td>
    </tr>`).join('');

    return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${product.productName || 'SmartStore'} - 분석 보고서</title>
<style>body{font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;max-width:900px;margin:0 auto;padding:40px 20px;color:#333;line-height:1.6;}
h1{font-size:24px;margin-bottom:8px;}h2{font-size:18px;border-bottom:2px solid #eee;padding-bottom:8px;margin:32px 0 16px;}
table{width:100%;border-collapse:collapse;}th{background:#f5f5f5;padding:10px 12px;text-align:left;font-size:12px;}</style>
</head><body>
<div style="text-align:center;margin-bottom:40px;">
  <h1>📊 SmartStore 상세페이지 분석 보고서</h1>
  <p style="color:#888;font-size:14px;">${product.url}</p>
  <p style="color:#aaa;font-size:12px;">생성일: ${new Date().toLocaleString('ko-KR')}</p>
</div>
<div style="text-align:center;margin-bottom:32px;">
  <div style="display:inline-block;width:120px;height:120px;border-radius:50%;background:conic-gradient(${gradeColor[result.summary.grade] || '#818cf8'} ${result.totalScore * 3.6}deg,#eee 0deg);position:relative;">
    <div style="position:absolute;inset:12px;border-radius:50%;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;">
      <span style="font-size:32px;font-weight:900;color:${gradeColor[result.summary.grade]}">${result.totalScore}</span>
      <span style="font-size:14px;font-weight:600;color:#888;">${result.summary.grade}</span>
    </div>
  </div>
</div>
<h2>🛍️ 상품 정보</h2>
<table><tbody>
<tr><td style="width:120px;color:#888;padding:6px 0;">상품명</td><td style="padding:6px 0;font-weight:600;">${product.productName || '-'}</td></tr>
<tr><td style="color:#888;padding:6px 0;">판매가</td><td style="padding:6px 0;color:#ef4444;font-weight:600;">${product.price || '-'}</td></tr>
<tr><td style="color:#888;padding:6px 0;">리뷰/Q&A</td><td style="padding:6px 0;">${product.reviewCount}건 / ${product.qnaCount}건</td></tr>
<tr><td style="color:#888;padding:6px 0;">상세이미지</td><td style="padding:6px 0;">${product.detailImages.length}장</td></tr>
</tbody></table>
<h2>⚠️ 개선 사항 (${result.issues.length}건)</h2>${issuesHTML}
<h2>✅ 강점 (${result.strengths.length}건)</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px;">${strengthsHTML}</div>
<h2>🎯 액션 플랜</h2>
<table><thead><tr><th>#</th><th>항목</th><th>일정</th><th>실행 방법</th></tr></thead><tbody>${actionHTML}</tbody></table>
<div style="text-align:center;margin-top:48px;padding-top:24px;border-top:1px solid #eee;color:#aaa;font-size:12px;">
  <p>SmartStore Analyzer에 의해 자동 생성된 보고서입니다.</p>
</div></body></html>`;
}

export function downloadReport(product: ProductData, result: AnalysisResult) {
    const html = generateReportHTML(product, result);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartstore-report-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
}
