import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata: Metadata = {
  title: "SmartStore Analyzer - 스마트스토어 상세페이지 분석기",
  description: "네이버 스마트스토어 상세페이지를 전문가 시점에서 자동 분석하고, 개선 보고서를 생성합니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <script src="https://js.tosspayments.com/v1/payment" defer />
      </head>
      <body className="antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
