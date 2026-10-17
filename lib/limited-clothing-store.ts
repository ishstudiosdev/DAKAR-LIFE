// Node-only demo stock store. One durable ledger shared by every browser on
// this server; never use ephemeral files as a production/global inventory.
import { mkdir, readFile, rename, rmdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { BOUBOUS } from "./boubou-catalog";

type Receipt = { owner: string; itemId: string; serial: number };
type Ledger = { version: 1; receipts: Receipt[] };
export function limitedClothingStore(directory: string, items: readonly {id:string; price:number; editionSize?:number; model?:string}[] = BOUBOUS, namespace: "clothing" | "vehicles" = "clothing", normalizeId = (id:string)=>id) {
  const catalog = new Map(items.map(item => [item.id, item]));
  const file = join(directory, `${namespace}-editions-v1.json`);
  const lock = join(directory, `${namespace}-editions.lock`);
  async function read(): Promise<Ledger> {
    try {
      const ledger = JSON.parse(await readFile(file, "utf8"));
      if(Array.isArray(ledger.receipts)) ledger.receipts = ledger.receipts.map((r:Receipt)=>({...r,itemId:typeof r.itemId==='string'?normalizeId(r.itemId):r.itemId}));
      if (ledger.version !== 1 || !Array.isArray(ledger.receipts) || ledger.receipts.some((r: Receipt) =>
        typeof r.owner !== "string" || !catalog.has(r.itemId) || !Number.isInteger(r.serial) || r.serial < 1))
        throw new Error("Invalid clothing stock ledger");
      return ledger;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {version: 1, receipts: []};
      throw error; // Fail closed: corrupt data must never silently reset stock.
    }
  }
  function counts(ledger: Ledger) {
    return Object.fromEntries(items.map(item => [item.id, {
      editionSize: item.editionSize ?? null,
      remaining: item.editionSize === undefined ? null : Math.max(0, item.editionSize - ledger.receipts.filter(r => r.itemId === item.id).length),
    }]));
  }
  return {
    async stock() { return counts(await read()); },
    async buy(owner: string, itemId: string, balance: number) {
      const item = catalog.get(itemId);
      if (!item) return {ok: false as const, reason: "Article inconnu."};
      await mkdir(directory, {recursive: true});
      let locked = false;
      for (let attempt = 0; attempt < 100; attempt++) {
        try { await mkdir(lock); locked = true; break; }
        catch (error) {
          const code=(error as NodeJS.ErrnoException).code;
          // Windows can briefly report EPERM while another holder removes the
          // lock directory. Retry within the same bounded lock window, never bypass it.
          if (code !== "EEXIST" && !(process.platform==='win32'&&code==='EPERM')) throw error;
          await new Promise(resolve => setTimeout(resolve, 20));
        }
      }
      if (!locked) throw new Error("Clothing stock is busy; retry shortly");
      try {
        const ledger = await read();
        const prior = ledger.receipts.find(r => r.owner === owner && r.itemId === itemId);
        if (prior) return {ok: true as const, receipt: prior, stock: counts(ledger)};
        if(namespace==='vehicles' && item.model && ledger.receipts.some(r=>r.owner===owner && catalog.get(r.itemId)?.model===item.model))
          return {ok:false as const,reason:"Un seul véhicule par modèle, toutes couleurs confondues."};
        if (!Number.isFinite(balance) || balance < item.price)
          return {ok: false as const, reason: "Solde insuffisant."};
        const sold = ledger.receipts.filter(r => r.itemId === itemId).length;
        if (item.editionSize !== undefined && sold >= item.editionSize) return {ok: false as const, reason: "Cette édition est épuisée."};
        const receipt = {owner, itemId, serial: sold + 1};
        ledger.receipts.push(receipt);
        const temporary = join(directory, `${namespace}-${randomUUID()}.tmp`);
        await writeFile(temporary, JSON.stringify(ledger), {encoding: "utf8", flag: "wx"});
        await rename(temporary, file);
        return {ok: true as const, receipt, stock: counts(ledger)};
      } finally { await rmdir(lock); }
    },
  };
}
