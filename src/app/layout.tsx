import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { LanguageProvider } from "@/components/providers/language-provider";
import { TutorChatProvider } from "@/components/chat/tutor-chat";
import { effectiveStreak } from "@/lib/user";
import { getSessionUser } from "@/lib/auth/session";
import { getAiConfig } from "@/lib/ai/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "IELTS Pathway — Luyện thi IELTS toàn diện", template: "%s · IELTS Pathway" },
  description:
    "All-in-one IELTS preparation for Vietnamese students: Reading, Listening, AI Writing & Speaking feedback and spaced-repetition vocabulary.",
};

export const viewport: Viewport = {
  themeColor: "#F8FAFC",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  const ai = getAiConfig();

  if (!user) {
    // Login / register / forgot-password: no app chrome.
    return (
      <html lang="vi">
        <body>
          <LanguageProvider>{children}</LanguageProvider>
        </body>
      </html>
    );
  }

  return (
    <html lang="vi">
      <body>
        <LanguageProvider>
          <TutorChatProvider aiEnabled={ai.enabled}>
            <AppShell
              user={{
                name: user.name,
                email: user.email,
                streak: effectiveStreak(user),
                currentBand: user.currentBand,
                targetBand: user.targetBand,
              }}
              aiEnabled={ai.enabled}
            >
              {children}
            </AppShell>
          </TutorChatProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
