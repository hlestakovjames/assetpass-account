import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Account Center | AssetPass",
    template: "%s | Account Center | AssetPass",
  },
  description: "Manage your central AssetPass identity and account security.",
  applicationName: "AssetPass Account Center",
  icons: {
    icon: [{ url: "/brand/assetpass-emblem.png", type: "image/png" }],
    shortcut: ["/brand/assetpass-emblem.png"],
    apple: [{ url: "/brand/assetpass-emblem.png", type: "image/png" }],
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
