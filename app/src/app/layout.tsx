import type { Metadata } from "next";
import { PorscheDesignSystemProvider } from "@porsche-design-system/components-react";
import "@porsche-design-system/components-react/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fiber Ticket Desk",
  description: "Fiber service ticket management",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="scheme-light-dark">
      <body>
        <PorscheDesignSystemProvider>{children}</PorscheDesignSystemProvider>
      </body>
    </html>
  );
}
