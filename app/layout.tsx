import type { Metadata, Viewport } from "next";
import { Outfit, Manrope } from "next/font/google";
import "./globals.css";
import { GameProvider } from "@/components/game-provider";
import {ProgressionProvider} from '@/components/progression-provider';
import {ProgressionBridge} from '@/components/progression-bridge';

const outfit = Outfit({ subsets: ["latin"], variable: "--font-heading", weight: ["500", "600", "700", "800", "900"] });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-body", weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = { title:"DakarLife | Vis ta vie à Dakar", description:"Le jeu de simulation de vie inspiré de la vraie Dakar", manifest:"/manifest.webmanifest", other: { google: "notranslate" } };
export const viewport: Viewport = { themeColor:"#1a0f0a", width:"device-width", initialScale:1, viewportFit:"cover" };
// Browser translation replaces React-owned text nodes and can break hydration or updates.
// Keep the interactive game in its authored languages, including before hydration starts.
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr" translate="no" className={`notranslate ${outfit.variable} ${manrope.variable}`}><body className="grain"><GameProvider><ProgressionProvider><ProgressionBridge/>{children}</ProgressionProvider></GameProvider></body></html>}
