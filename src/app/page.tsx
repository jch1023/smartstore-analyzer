'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ProductData, AnalysisResult, AnalysisIssue, HistoryItem, ActionPlanItem } from '@/lib/types';
import RadarChart from '@/components/RadarChart';
import { downloadReport } from '@/components/ReportExport';
import { useAuth } from '@/components/AuthProvider';
import AuthModal from '@/components/AuthModal';
import PricingModal from '@/components/PricingModal';
import { signOut, isSupabaseConfigured } from '@/lib/supabase';

const SEVERITY_CONFIG = {
  critical: { icon: '🔴', label: '심각', color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)' },
  high: { icon: '🟠', label: '높음', color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.2)' },
  medium: { icon: '🟡', label: '보통', color: '#eab308', bg: 'rgba(234,179,8,0.08)', border: 'rgba(234,179,8,0.2)' },
  low: { icon: '🔵', label: '낮음', color: '#3b82f6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.2)' },
};

const GRADE_COLORS: Record<string, string> = {
  'A+': '#00e676', 'A': '#66bb6a', 'B+': '#ffee58', 'B': '#ffa726',
  'C': '#ef5350', 'D': '#d32f2f', 'F': '#b71c1c'
};

interface ScreenshotData { name: string; data: string; }

// ─── History helpers ───
function loadHistory(): HistoryItem[] {
  try { return JSON.parse(localStorage.getItem('ssa_history') || '[]'); }
  catch { return []; }
}
function saveToHistory(p: ProductData, r: AnalysisResult) {
  const items = loadHistory();
  items.unshift({
    id: Date.now().toString(),
    url: p.url,
    productName: p.productName || '알 수 없음',
    storeName: p.storeName || '-',
    score: r.totalScore,
    grade: r.summary.grade,
    issuesCount: r.issues.length,
    strengthsCount: r.strengths.length,
    analyzedAt: new Date().toISOString(),
  });
  localStorage.setItem('ssa_history', JSON.stringify(items.slice(0, 50)));
}

type TabType = 'result' | 'action' | 'history';

export default function Home() {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [productData, setProductData] = useState<ProductData | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [screenshots, setScreenshots] = useState<ScreenshotData[]>([]);
  const [error, setError] = useState('');
  const [modalImage, setModalImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('result');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const supabaseReady = isSupabaseConfigured();

  useEffect(() => { setHistory(loadHistory()); }, []);

  const handleAnalyze = useCallback(async () => {
    if (!url.includes('smartstore.naver.com')) {
      setError('유효한 네이버 스마트스토어 URL을 입력해주세요.');
      return;
    }

    // Auth check (only if Supabase is configured)
    if (supabaseReady && !user) {
      setShowAuthModal(true);
      return;
    }

    // Credit check for free users
    if (supabaseReady && profile && profile.plan === 'free' && profile.credits <= 0) {
      setShowPricingModal(true);
      setError('무료 분석 크레딧을 모두 사용했습니다. Pro 플랜으로 업그레이드하세요.');
      return;
    }

    setLoading(true);
    setError('');
    setProgress('🚀 분석을 시작합니다...');
    setProgressPct(5);
    setProductData(null);
    setAnalysisResult(null);
    setScreenshots([]);
    setActiveTab('result');

    try {
      const steps = [
        { msg: '🚀 브라우저 시작 중...', pct: 10 },
        { msg: '📡 상품 페이지 접속 중...', pct: 25 },
        { msg: '📋 상품 정보 추출 중...', pct: 40 },
        { msg: '📸 스크린샷 캡처 중...', pct: 55 },
        { msg: '🖼️ 이미지 분석 중...', pct: 70 },
        { msg: '🔍 콘텐츠 분석 중...', pct: 80 },
        { msg: '📊 전문가 분석 수행 중...', pct: 90 },
        { msg: '📝 보고서 생성 중...', pct: 95 },
      ];
      let idx = 0;
      const iv = setInterval(() => {
        if (idx < steps.length) { setProgress(steps[idx].msg); setProgressPct(steps[idx].pct); idx++; }
      }, 3500);

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      clearInterval(iv);

      if (!res.ok) { const e = await res.json(); throw new Error(e.error || '분석 실패'); }

      const data = await res.json();
      setProductData(data.productData);
      setAnalysisResult(data.analysisResult);
      setScreenshots(data.screenshotBase64 || []);
      setProgress('');
      setProgressPct(100);
      saveToHistory(data.productData, data.analysisResult);
      setHistory(loadHistory());
      if (supabaseReady) refreshProfile(); // refresh credits
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류');
      setProgress('');
    } finally {
      setLoading(false);
    }
  }, [url, user, profile, supabaseReady, refreshProfile]);

  const filteredIssues = analysisResult?.issues.filter(
    i => filterSeverity === 'all' || i.severity === filterSeverity
  ) || [];

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* ═══ Navbar ═══ */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 900,
        background: 'rgba(6,6,10,0.8)', backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}>
        <div className="max-w-5xl mx-auto px-6" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 56 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 800, background: 'linear-gradient(135deg, #a5b4fc, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>SSA</span>
            <span style={{ fontSize: '0.75rem', color: '#56566a', fontWeight: 600 }}>v2.0</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {!authLoading && supabaseReady && (
              user ? (
                <>
                  {/* Credits badge */}
                  {profile?.plan === 'free' && (
                    <button onClick={() => setShowPricingModal(true)} style={{
                      padding: '5px 12px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 600,
                      background: 'rgba(129,140,248,0.1)', color: '#a5b4fc',
                      border: '1px solid rgba(129,140,248,0.2)', cursor: 'pointer', transition: 'all 0.2s',
                    }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(129,140,248,0.15)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(129,140,248,0.1)'; }}
                    >
                      🎟️ {profile?.credits ?? 0}회 남음
                    </button>
                  )}
                  {profile?.plan === 'pro' && (
                    <span style={{ padding: '5px 12px', borderRadius: 8, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(129,140,248,0.15)', color: '#818cf8', border: '1px solid rgba(129,140,248,0.2)' }}>💎 Pro</span>
                  )}
                  {/* User menu */}
                  <div style={{ position: 'relative' }}>
                    <button onClick={() => setShowUserMenu(!showUserMenu)} style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '5px 12px 5px 6px', borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.06)',
                      background: 'rgba(255,255,255,0.04)', cursor: 'pointer',
                      color: '#f0f0f5', fontSize: '0.82rem', transition: 'all 0.2s',
                    }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                    >
                      <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #818cf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700 }}>
                        {(profile?.display_name || user.email || '?')[0].toUpperCase()}
                      </div>
                      <span style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile?.display_name || user.email?.split('@')[0]}</span>
                      <span style={{ fontSize: '0.6rem', opacity: 0.5 }}>▼</span>
                    </button>
                    {showUserMenu && (
                      <div style={{
                        position: 'absolute', top: 'calc(100% + 8px)', right: 0,
                        background: '#16161f', border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: 12, padding: 6, minWidth: 180,
                        boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                        animation: 'fadeIn 0.15s ease-out',
                      }}>
                        <div style={{ padding: '8px 12px', fontSize: '0.75rem', color: '#56566a', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 4 }}>
                          {user.email}
                        </div>
                        <button onClick={() => { setShowPricingModal(true); setShowUserMenu(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', border: 'none', background: 'transparent', color: '#f0f0f5', fontSize: '0.82rem', cursor: 'pointer', borderRadius: 6, transition: 'background 0.15s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                        >💎 요금제</button>
                        <button onClick={async () => { await signOut(); setShowUserMenu(false); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '8px 12px', border: 'none', background: 'transparent', color: '#fca5a5', fontSize: '0.82rem', cursor: 'pointer', borderRadius: 6, transition: 'background 0.15s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                        >🚪 로그아웃</button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <button onClick={() => setShowAuthModal(true)} style={{
                  padding: '7px 18px', borderRadius: 10, border: 'none',
                  background: 'linear-gradient(135deg, #6366f1, #818cf8)',
                  color: '#fff', fontWeight: 700, fontSize: '0.82rem',
                  cursor: 'pointer', boxShadow: '0 2px 12px rgba(99,102,241,0.3)',
                  transition: 'all 0.2s',
                }}>로그인</button>
              )
            )}
          </div>
        </div>
      </nav>

      {/* ═══ Hero ═══ */}
      <header className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f0a2e 0%, #1a1145 40%, #1e1b4b 100%)', paddingTop: 56 }}>
        <div style={{ position: 'absolute', top: -120, right: -80, width: 400, height: 400, background: 'radial-gradient(circle, rgba(129,140,248,0.15), transparent 70%)', borderRadius: '50%', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', bottom: -80, left: '10%', width: 300, height: 300, background: 'radial-gradient(circle, rgba(167,139,250,0.1), transparent 70%)', borderRadius: '50%', filter: 'blur(40px)' }} />

        <div className="relative max-w-5xl mx-auto px-6 py-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium mb-6"
            style={{ background: 'rgba(129,140,248,0.12)', color: '#a5b4fc', border: '1px solid rgba(129,140,248,0.2)' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#818cf8', display: 'inline-block' }} />
            AI 기반 상세페이지 분석 v2.0
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-4 leading-tight tracking-tight">
            <span style={{ background: 'linear-gradient(135deg, #e0e7ff 0%, #a5b4fc 50%, #818cf8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>SmartStore</span>
            <br />
            <span style={{ color: '#f0f0f5' }}>Analyzer</span>
          </h1>
          <p style={{ color: '#8b8b9e', maxWidth: 520, margin: '0 auto 40px', fontSize: '1.05rem', lineHeight: 1.8 }}>
            네이버 스마트스토어 상세페이지를 전문가 시점에서<br />자동 분석하고 개선 보고서를 생성합니다.
          </p>

          <div className="max-w-2xl mx-auto">
            <div className="flex gap-3 hero-input-group" style={{ position: 'relative' }}>
              <div className="flex-1 relative">
                <input type="url" value={url} onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !loading && handleAnalyze()}
                  placeholder="https://smartstore.naver.com/..." disabled={loading}
                  style={{
                    width: '100%', padding: '16px 20px 16px 48px', borderRadius: 14,
                    border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)',
                    color: '#f0f0f5', fontSize: '0.95rem', outline: 'none',
                    backdropFilter: 'blur(10px)', transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                  onFocus={e => { e.target.style.borderColor = 'rgba(129,140,248,0.4)'; e.target.style.boxShadow = '0 0 0 3px rgba(129,140,248,0.1)'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = 'none'; }}
                />
                <span style={{ position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)', fontSize: '1.2rem', opacity: 0.4 }}>🔗</span>
              </div>
              <button onClick={handleAnalyze} disabled={loading || !url}
                style={{
                  padding: '16px 32px', borderRadius: 14, border: 'none',
                  background: loading ? 'rgba(129,140,248,0.3)' : 'linear-gradient(135deg, #6366f1, #818cf8)',
                  color: '#fff', fontWeight: 700, fontSize: '0.95rem',
                  cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
                  whiteSpace: 'nowrap', boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.3)',
                }}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin-slow 1s linear infinite' }}>
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="32" strokeDashoffset="10" />
                    </svg>분석 중...
                  </span>
                ) : '분석 시작'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ═══ Progress ═══ */}
      {loading && progress && (
        <div className="max-w-5xl mx-auto px-6 mt-8 animate-fade-in">
          <div className="glass-card" style={{ padding: '24px 28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
              <div style={{ width: 24, height: 24, borderRadius: '50%', border: '3px solid rgba(129,140,248,0.3)', borderTopColor: '#818cf8', animation: 'spin-slow 0.8s linear infinite' }} />
              <span style={{ color: '#a5b4fc', fontWeight: 600 }}>{progress}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>{progressPct}%</div>
          </div>
        </div>
      )}

      {error && (
        <div className="max-w-5xl mx-auto px-6 mt-8 animate-fade-in">
          <div style={{ padding: '20px 28px', borderRadius: 14, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', color: '#fca5a5' }}>
            ❌ {error}
          </div>
        </div>
      )}

      {/* ═══ Results ═══ */}
      {analysisResult && productData && (
        <main className="max-w-5xl mx-auto px-6 py-10">
          {/* Tabs + Download */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 4, background: 'var(--bg-secondary)', borderRadius: 12, padding: 4 }}>
              {([['result', '📊 분석 결과'], ['action', '🎯 액션 플랜'], ['history', '📜 히스토리']] as [TabType, string][]).map(([key, label]) => (
                <button key={key} className={`tab-button ${activeTab === key ? 'active' : ''}`} onClick={() => setActiveTab(key)}>{label}</button>
              ))}
            </div>
            <button className="btn-download" onClick={() => downloadReport(productData, analysisResult)}>
              📥 보고서 다운로드
            </button>
          </div>

          {/* ══ TAB: Result ══ */}
          {activeTab === 'result' && (
            <div className="animate-fade-in">
              {/* Score + Radar */}
              <div className="grid-score-summary animate-slide-up" style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, marginBottom: 32 }}>
                <div className="glass-card" style={{ padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: 140, height: 140, borderRadius: '50%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `conic-gradient(${GRADE_COLORS[analysisResult.summary.grade] || '#818cf8'} ${analysisResult.totalScore * 3.6}deg, var(--bg-secondary) 0deg)` }}>
                    <div style={{ width: 110, height: 110, borderRadius: '50%', background: 'var(--bg-card)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <span className="animate-count" style={{ fontSize: '2.2rem', fontWeight: 900, color: GRADE_COLORS[analysisResult.summary.grade] }}>{analysisResult.totalScore}</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{analysisResult.summary.grade}</span>
                    </div>
                  </div>
                  <p style={{ marginTop: 14, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>종합 점수</p>
                  {analysisResult.categoryScores && <div style={{ marginTop: 20, width: '100%' }}><RadarChart scores={analysisResult.categoryScores} /></div>}
                </div>

                <div className="glass-card" style={{ padding: 28 }}>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 6 }}>📊 분석 요약</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 20 }}>
                    총 <strong style={{ color: 'var(--text-primary)' }}>{analysisResult.summary.totalIssues}개</strong>의 개선 사항과{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>{analysisResult.summary.totalStrengths}개</strong>의 강점이 발견되었습니다.
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                    {[
                      { n: analysisResult.summary.criticalCount, l: '심각', c: '#ef4444', e: '🔴' },
                      { n: analysisResult.summary.highCount, l: '높음', c: '#f97316', e: '🟠' },
                      { n: analysisResult.summary.mediumCount, l: '보통', c: '#eab308', e: '🟡' },
                      { n: analysisResult.summary.totalStrengths, l: '강점', c: '#22c55e', e: '✅' },
                    ].map((s, i) => (
                      <div key={i} style={{ background: 'var(--bg-secondary)', borderRadius: 12, padding: '18px 14px', textAlign: 'center' }}>
                        <div className="animate-count" style={{ fontSize: '1.8rem', fontWeight: 800, color: s.c }}>{s.n}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>{s.e} {s.l}</div>
                      </div>
                    ))}
                  </div>

                  {/* Product info */}
                  <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                    {[
                      { label: '상품명', value: productData.productName || '추출 불가' },
                      { label: '판매가', value: productData.price || '추출 불가', accent: true },
                      { label: '리뷰 / Q&A', value: `${productData.reviewCount}건 / ${productData.qnaCount}건` },
                    ].map((info, i) => (
                      <div key={i} style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '12px 14px' }}>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{info.label}</div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: info.accent ? '#ef4444' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{info.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Issue Filter */}
              <div className="no-print" style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
                {['all', 'critical', 'high', 'medium', 'low'].map(sev => (
                  <button key={sev} onClick={() => setFilterSeverity(sev)}
                    style={{
                      padding: '6px 14px', borderRadius: 8, border: '1px solid',
                      borderColor: filterSeverity === sev ? 'rgba(129,140,248,0.3)' : 'var(--border-subtle)',
                      background: filterSeverity === sev ? 'rgba(129,140,248,0.1)' : 'transparent',
                      color: filterSeverity === sev ? '#a5b4fc' : 'var(--text-muted)',
                      fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                    }}>
                    {sev === 'all' ? '전체' : SEVERITY_CONFIG[sev as keyof typeof SEVERITY_CONFIG].icon + ' ' + SEVERITY_CONFIG[sev as keyof typeof SEVERITY_CONFIG].label}
                  </button>
                ))}
              </div>

              {/* Issues */}
              <section className="animate-slide-up" style={{ marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>⚠️ 수정이 필요한 부분</h2>
                  <span style={{ background: '#818cf8', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '3px 12px', borderRadius: 20 }}>{filteredIssues.length}건</span>
                </div>
                <div className="stagger-children">
                  {filteredIssues.map((issue: AnalysisIssue, i: number) => {
                    const cfg = SEVERITY_CONFIG[issue.severity];
                    return (
                      <div key={i} style={{ background: 'var(--bg-card)', border: `1px solid ${cfg.border}`, borderLeft: `4px solid ${cfg.color}`, borderRadius: 14, padding: '22px 24px', marginBottom: 14, transition: 'transform 0.2s', cursor: 'default' }}
                        onMouseEnter={e => (e.currentTarget.style.transform = 'translateX(4px)')}
                        onMouseLeave={e => (e.currentTarget.style.transform = 'translateX(0)')}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '3px 10px', borderRadius: 6, background: cfg.bg, color: cfg.color }}>{cfg.icon} {cfg.label}</span>
                          <span style={{ fontSize: '0.7rem', color: '#818cf8', fontWeight: 600 }}>{issue.category}</span>
                          {issue.impact && <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>📈 {issue.impact}</span>}
                        </div>
                        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 8 }}>{issue.title}</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 12, lineHeight: 1.7 }}>{issue.description}</p>
                        {issue.currentValue && (
                          <div style={{ background: 'var(--bg-secondary)', padding: '10px 14px', borderRadius: 8, fontSize: '0.82rem', marginBottom: 12, wordBreak: 'break-all' }}>
                            현재: <code style={{ color: cfg.color }}>{issue.currentValue}</code>
                          </div>
                        )}
                        <div style={{ background: 'rgba(129,140,248,0.06)', border: '1px solid rgba(129,140,248,0.12)', padding: '12px 16px', borderRadius: 10, fontSize: '0.85rem', lineHeight: 1.7 }}>
                          <strong>💡 개선안:</strong> {issue.recommendation}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Strengths */}
              <section className="animate-slide-up" style={{ marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>✅ 잘 된 부분</h2>
                  <span style={{ background: '#22c55e', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '3px 12px', borderRadius: 20 }}>{analysisResult.strengths.length}건</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
                  {analysisResult.strengths.map((s, i) => (
                    <div key={i} className="glass-card" style={{ padding: '18px 20px' }}>
                      <span style={{ fontSize: '0.65rem', color: '#22c55e', fontWeight: 700, textTransform: 'uppercase' }}>{s.category}</span>
                      <h4 style={{ fontSize: '0.92rem', fontWeight: 700, margin: '6px 0 4px' }}>✅ {s.title}</h4>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{s.description}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Screenshots */}
              {screenshots.length > 0 && (
                <section className="animate-slide-up" style={{ marginBottom: 32 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>📸 캡처 스크린샷</h2>
                    <span style={{ background: '#818cf8', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '3px 12px', borderRadius: 20 }}>{screenshots.length}장</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                    {screenshots.map((ss, i) => (
                      <div key={i} onClick={() => setModalImage(ss.data)} className="glass-card" style={{ overflow: 'hidden', cursor: 'pointer', transition: 'transform 0.2s' }}
                        onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.02)')}
                        onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}>
                        <img src={ss.data} alt={ss.name} style={{ width: '100%', height: 160, objectFit: 'cover', objectPosition: 'top' }} />
                        <div style={{ padding: '10px 14px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {ss.name === 'main.png' ? '🏠 메인 화면' : `📜 ${ss.name}`}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ══ TAB: Action Plan ══ */}
          {activeTab === 'action' && analysisResult.actionPlan && (
            <div className="animate-fade-in">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 24 }}>🎯 우선순위 액션 플랜</h2>
              <div className="stagger-children">
                {analysisResult.actionPlan.map((a: ActionPlanItem, i: number) => (
                  <div key={i} className="glass-card" style={{ padding: '20px 24px', marginBottom: 14, display: 'grid', gridTemplateColumns: '48px 1fr auto', gap: 16, alignItems: 'center' }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.1rem', background: i < 3 ? 'rgba(239,68,68,0.1)' : i < 6 ? 'rgba(249,115,22,0.1)' : 'rgba(59,130,246,0.1)', color: i < 3 ? '#f87171' : i < 6 ? '#fb923c' : '#60a5fa' }}>
                      {a.priority}
                    </div>
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.65rem', fontWeight: 600, color: '#818cf8' }}>{a.category}</span>
                        <span style={{ fontSize: '0.65rem', padding: '2px 8px', borderRadius: 4 }} className={`badge-effort-${a.effort}`}>{a.effort === 'low' ? '쉬움' : a.effort === 'medium' ? '보통' : '어려움'}</span>
                      </div>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 4 }}>{a.title}</h4>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{a.description}</p>
                    </div>
                    <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 2 }}>⏰ {a.timeline}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══ TAB: History ══ */}
          {activeTab === 'history' && (
            <div className="animate-fade-in">
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 24 }}>📜 분석 히스토리</h2>
              {history.length === 0 ? (
                <div className="glass-card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                  <p style={{ fontSize: '2rem', marginBottom: 12 }}>📭</p>
                  <p>아직 분석 기록이 없습니다.</p>
                </div>
              ) : (
                <div className="stagger-children">
                  {history.map(h => (
                    <div key={h.id} className="glass-card" style={{ padding: '18px 24px', marginBottom: 12, display: 'grid', gridTemplateColumns: '60px 1fr auto', gap: 16, alignItems: 'center', cursor: 'pointer' }}
                      onClick={() => { setUrl(h.url); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                      <div style={{ width: 52, height: 52, borderRadius: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: `conic-gradient(${GRADE_COLORS[h.grade] || '#818cf8'} ${h.score * 3.6}deg, var(--bg-secondary) 0deg)`, position: 'relative' }}>
                        <div style={{ width: 42, height: 42, borderRadius: 10, background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'absolute' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: GRADE_COLORS[h.grade] }}>{h.score}</span>
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.productName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{h.storeName} · ⚠️ {h.issuesCount} · ✅ {h.strengthsCount}</div>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                        {new Date(h.analyzedAt).toLocaleDateString('ko-KR')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <footer style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.78rem', borderTop: '1px solid var(--border-subtle)', marginTop: 20 }}>
            <p>이 보고서는 <strong style={{ color: 'var(--text-secondary)' }}>SmartStore Analyzer v2.0</strong>에 의해 자동 생성되었습니다.</p>
          </footer>
        </main>
      )}

      {/* Features (no result) */}
      {!analysisResult && !loading && (
        <section className="max-w-5xl mx-auto px-6 py-16">
          <div className="grid-features" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {[
              { icon: '🔍', title: '자동 크롤링', desc: 'Puppeteer를 활용해 상세페이지를 자동으로 크롤링하고 모든 이미지와 콘텐츠를 분석합니다.' },
              { icon: '📊', title: '카테고리별 분석', desc: 'SEO, 비주얼, 신뢰도, UX, 정보, 마케팅 6개 카테고리를 레이더 차트로 시각화합니다.' },
              { icon: '🎯', title: '액션 플랜', desc: '우선순위와 난이도 기반의 실행 로드맵을 자동 생성하여 체계적인 개선을 지원합니다.' },
              { icon: '📥', title: 'HTML 보고서', desc: '분석 결과를 HTML 파일로 다운로드하여 팀에게 공유하거나 인쇄할 수 있습니다.' },
              { icon: '📜', title: '분석 히스토리', desc: '이전 분석 기록을 로컬에 저장하여 개선 추이를 추적할 수 있습니다.' },
              { icon: '🚀', title: 'Vercel 배포', desc: 'Vercel에 원클릭 배포하여 어디서든 분석 도구를 사용할 수 있습니다.' },
            ].map((f, i) => (
              <div key={i} className="glass-card animate-float" style={{ padding: 28, animationDelay: `${i * 0.3}s`, cursor: 'default' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(129,140,248,0.2)'; e.currentTarget.style.transform = 'translateY(-4px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; e.currentTarget.style.transform = 'translateY(0)'; }}>
                <div style={{ fontSize: '2rem', marginBottom: 14 }}>{f.icon}</div>
                <h3 style={{ fontWeight: 700, marginBottom: 8, fontSize: '1rem' }}>{f.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.7 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Image Modal */}
      {modalImage && (
        <div onClick={() => setModalImage(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', animation: 'fadeIn 0.2s ease-out' }}>
          <img src={modalImage} alt="확대" style={{ maxWidth: '90vw', maxHeight: '90vh', borderRadius: 8 }} />
          <button style={{ position: 'absolute', top: 20, right: 20, background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', width: 40, height: 40, borderRadius: '50%', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => { setShowAuthModal(false); }}
      />

      {/* Pricing Modal */}
      <PricingModal
        isOpen={showPricingModal}
        onClose={() => setShowPricingModal(false)}
      />

      {/* Click outside to close user menu */}
      {showUserMenu && (
        <div onClick={() => setShowUserMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 800 }} />
      )}
    </div>
  );
}
