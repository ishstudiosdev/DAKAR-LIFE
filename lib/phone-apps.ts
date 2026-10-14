export type PhoneAppId = "calendar" | "wallet" | "messages" | "contacts" | "video" | "food" | "market" | "maps" | "home";
export type PhoneApp = { id: PhoneAppId; label: string; color: string; sponsorReady?: boolean };
export const PHONE_APPS: PhoneApp[] = [
  { id: "messages", label: "Jokkoo", color: "#43876b" }, { id: "contacts", label: "Contacts", color: "#52768a" },
  { id: "calendar", label: "Agenda", color: "#b85e46" }, { id: "wallet", label: "Sama Wallet", color: "#c69335", sponsorReady: true },
  { id: "video", label: "DakarPlay", color: "#a64c42", sponsorReady: true }, { id: "food", label: "Teranga Food", color: "#d2763f", sponsorReady: true },
  { id: "market", label: "Dakar Market", color: "#76608a", sponsorReady: true }, { id: "maps", label: "Dakar Maps", color: "#3f7d75", sponsorReady: true },
  { id: "home", label: "Sama Kër", color: "#6f5a46" },
];
export const FOOD_ORDERS = [
  { id: "ceebu-jen", name: "Ceebu jën", restaurant: "Chez Awa", cost: 2500, hunger: 24 },
  { id: "yassa", name: "Yassa poulet", restaurant: "Teranga Express", cost: 2200, hunger: 20 },
  { id: "cafe-touba", name: "Café Touba", restaurant: "Café Teranga", cost: 650, hunger: 6 },
] as const;
export function invitationCode(username: string, seed: number) { const clean=username.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"joueur"; return `${clean}-${Math.abs(seed).toString(36).slice(-6)}`; }
export const sponsorSlots = () => PHONE_APPS.filter(app=>app.sponsorReady).map(app=>app.id);
