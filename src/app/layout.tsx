import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AxiomWeave v4000 Compendium — Life Excellence, Top 100 Economics & 5-School Schedules",
  description:
    "v4000 Omega-Zenith RunPod GPU-optimized archive: prior v*00 connoisseur domains, 20 gap-fill pillars (Jumbo Jets, Michelin Dining, Spas, Museums), Top 100 Frontier Economics & Shortest 5-School SIEPR/BioE schedules.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
