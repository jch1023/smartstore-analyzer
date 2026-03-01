import type { ProductData, ImageInfo, ContentAnalysis } from './types';

// Dynamic import to support both local and Vercel environments
async function getBrowser() {
    if (process.env.IS_VERCEL === 'true') {
        const chromium = await import('@sparticuz/chromium');
        const puppeteer = await import('puppeteer-core');
        return puppeteer.default.launch({
            args: chromium.default.args,
            defaultViewport: { width: 1400, height: 900 },
            executablePath: await chromium.default.executablePath(),
            headless: true,
        });
    } else {
        const puppeteer = await import('puppeteer');
        return puppeteer.default.launch({
            headless: true,
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-blink-features=AutomationControlled',
                '--window-size=1400,900',
            ],
        });
    }
}

function delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

export async function scrapeSmartStore(
    url: string,
    onProgress?: (step: number, total: number, message: string) => void
): Promise<{ productData: ProductData; screenshotBuffers: { name: string; buffer: Buffer }[] }> {
    const totalSteps = 7;
    let currentStep = 0;
    const progressFn = onProgress || (() => { });

    progressFn(++currentStep, totalSteps, '🚀 브라우저를 시작하고 있습니다...');

    const browser = await getBrowser();
    const page = await browser.newPage();
    await page.setViewport({ width: 1400, height: 900 });
    await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );

    // Bot evasion
    await page.evaluateOnNewDocument(() => {
        Object.defineProperty(navigator, 'webdriver', { get: () => false });
        // @ts-ignore
        window.chrome = { runtime: {} };
    });

    const screenshotBuffers: { name: string; buffer: Buffer }[] = [];

    const productData: ProductData = {
        url,
        storeName: '',
        productName: '',
        price: '',
        originalPrice: '',
        discountRate: '',
        reviewCount: 0,
        qnaCount: 0,
        followers: '',
        detailImages: [],
        screenshots: [],
        detailPageHeight: 0,
        contentAnalysis: null,
        ogImage: '',
        ogDesc: '',
    };

    try {
        // Step 2: Navigate
        progressFn(++currentStep, totalSteps, '📡 상품 페이지에 접속 중...');
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        await delay(3000);

        // Check CAPTCHA
        const pageContent = await page.content();
        const isCaptcha = pageContent.includes('보안문자') || pageContent.includes('CAPTCHA') || pageContent.includes('자동등록방지');

        if (isCaptcha) {
            progressFn(currentStep, totalSteps, '🔄 보안 검증 감지, 우회 접근 시도 중...');
            const storeMatch = url.match(/smartstore\.naver\.com\/([^/]+)/);
            if (storeMatch) {
                const storeHome = `https://smartstore.naver.com/${storeMatch[1]}`;
                await page.goto(storeHome, { waitUntil: 'networkidle2', timeout: 30000 });
                await delay(3000);

                // Try clicking product
                const clicked = await page.evaluate((targetUrl: string) => {
                    const links = Array.from(document.querySelectorAll('a'));
                    const productLink = links.find(a => a.href.includes('products'));
                    if (productLink) { productLink.click(); return true; }
                    return false;
                }, url);

                if (clicked) {
                    await delay(3000);
                } else {
                    // Retry direct URL
                    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
                    await delay(5000);
                }
            }
        }

        // Step 3: Extract basic info
        progressFn(++currentStep, totalSteps, '📋 상품 기본 정보 추출 중...');

        const basicInfo = await page.evaluate(() => {
            const getText = (sel: string) => {
                const el = document.querySelector(sel);
                return el ? el.textContent?.trim() || '' : '';
            };

            const productName = getText('h3._22kNQuEXmb') ||
                getText('[class*="product_title"]') ||
                getText('h2') ||
                document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';

            const price = getText('[class*="price_num"]') ||
                getText('[class*="totalPrice"]') ||
                getText('._1LY7DqCnwR') || '';

            const originalPrice = getText('[class*="price_original"]') ||
                getText('del') || '';

            const discountRate = getText('[class*="price_discount"]') ||
                getText('[class*="discountRate"]') || '';

            let reviewCount = 0;
            const allTabs = Array.from(document.querySelectorAll('a, button, [role="tab"]'));
            const reviewTab = allTabs.find(el => (el.textContent || '').includes('리뷰'));
            if (reviewTab) {
                const m = (reviewTab.textContent || '').match(/(\d+)/);
                if (m) reviewCount = parseInt(m[1]);
            }

            let qnaCount = 0;
            const qnaTab = allTabs.find(el => (el.textContent || '').includes('Q&A') || (el.textContent || '').includes('문의'));
            if (qnaTab) {
                const m = (qnaTab.textContent || '').match(/(\d+)/);
                if (m) qnaCount = parseInt(m[1]);
            }

            const storeName = getText('h1') ||
                getText('[class*="store_name"]') || '';

            const followers = getText('[class*="관심"]') || '';

            const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
            const ogDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';

            return { productName, price, originalPrice, discountRate, reviewCount, qnaCount, storeName, followers, ogImage, ogDesc };
        });

        Object.assign(productData, basicInfo);

        // Main screenshot
        const mainBuf = await page.screenshot({ fullPage: false }) as Buffer;
        screenshotBuffers.push({ name: 'main.png', buffer: mainBuf });

        // Step 4: Scroll & capture
        progressFn(++currentStep, totalSteps, '📸 상세페이지 스크롤 및 캡처 중...');

        // Try expanding detail section
        await page.evaluate(() => {
            const buttons = Array.from(document.querySelectorAll('button, a'));
            const expBtn = buttons.find(b => (b.textContent || '').includes('펼쳐보기') || (b.textContent || '').includes('더보기'));
            if (expBtn) (expBtn as HTMLElement).click();
        });
        await delay(2000);

        const pageHeight = await page.evaluate(() => document.body.scrollHeight);
        productData.detailPageHeight = pageHeight;

        const scrollStep = 800;
        let scrollPos = 0;
        let ssIdx = 0;
        while (scrollPos < pageHeight) {
            await page.evaluate((y: number) => window.scrollTo(0, y), scrollPos);
            await delay(400);

            if (scrollPos % 2400 < scrollStep) {
                ssIdx++;
                const buf = await page.screenshot({ fullPage: false }) as Buffer;
                screenshotBuffers.push({ name: `scroll_${ssIdx}.png`, buffer: buf });
            }
            scrollPos += scrollStep;
        }

        // Step 5: Extract images
        progressFn(++currentStep, totalSteps, '🖼️ 이미지 분석 중...');

        const imageData = await page.evaluate(() => {
            const images: Array<{
                index: number; src: string; alt: string;
                width: number; height: number; isLazy: boolean;
            }> = [];

            document.querySelectorAll('img').forEach((img, idx) => {
                const src = img.src || img.dataset.src || img.dataset.lazySrc || '';
                if (src && !src.includes('icon') && !src.includes('logo') && !src.includes('favicon') && img.width > 80) {
                    images.push({
                        index: idx,
                        src,
                        alt: img.alt || '',
                        width: img.naturalWidth || img.width,
                        height: img.naturalHeight || img.height,
                        isLazy: !!(img.dataset.src || img.dataset.lazySrc),
                    });
                }
            });
            return images;
        });

        productData.detailImages = imageData;

        // Step 6: Content analysis
        progressFn(++currentStep, totalSteps, '🔍 콘텐츠 분석 중...');

        const contentAnalysis = await page.evaluate(() => {
            const body = document.body.innerText || '';
            return {
                hasKC: body.includes('KC') || body.includes('안전확인') || body.includes('인증'),
                hasSizeInfo: body.includes('사이즈') || body.includes('크기') || body.includes('cm') || body.includes('mm'),
                hasMaterialInfo: body.includes('소재') || body.includes('재질') || body.includes('아크릴') || body.includes('material') || body.includes('원단'),
                hasOrderGuide: body.includes('주문') || body.includes('방법') || body.includes('가이드'),
                hasReturnPolicy: body.includes('교환') || body.includes('반품') || body.includes('환불'),
                hasShippingInfo: body.includes('배송') || body.includes('택배'),
                hasFontInfo: body.includes('폰트') || body.includes('서체') || body.includes('글씨'),
                hasGiftInfo: body.includes('선물') || body.includes('답례') || body.includes('단체'),
                textLength: body.length,
                videoCount: document.querySelectorAll('video, iframe[src*="youtube"], iframe[src*="naver"]').length,
                fullText: body.substring(0, 3000),
            } as ContentAnalysis;
        });

        productData.contentAnalysis = contentAnalysis;

        // Step 7: Finalizing
        progressFn(++currentStep, totalSteps, '✅ 데이터 수집 완료!');

        await browser.close();
        return { productData, screenshotBuffers };
    } catch (err) {
        await browser.close();
        throw err;
    }
}
