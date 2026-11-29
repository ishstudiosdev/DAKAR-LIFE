"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { EditorDocument, EditorObject } from "@/lib/dakar-editor-data";
import styles from "./dakar-editor-codex.module.css";

type Message = { role: "user" | "assistant"; content: string };
type Proposal = { summary: string; document: EditorDocument; changes: { id: string; label: string; kind: "added" | "updated" | "removed" }[]; warnings: string[] };
type Job = { id: string; state: "running" | "complete" | "error" | "cancelled"; message: string; proposal?: Proposal; error?: string };
function changeDetails(before: EditorObject | undefined, after: EditorObject | undefined): string[] {
  if (!after) return [];
  const result: string[] = [];
  for (const key of ["position", "rotation", "scale"] as const) {
    if (before && JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
    const format = (values: number[]) => values.map(value => Number((key === "rotation" ? value * 180 / Math.PI : value).toFixed(2))).join(", ") + (key === "rotation" ? "°" : "");
    result.push(`${key === "position" ? "Position" : key === "rotation" ? "Rotation" : "Scale"}: ${before ? format(before[key]) + " → " : ""}${format(after[key])}`);
  }
  for (const key of ["color", "sourceId", "assetUrl", "textureUrl", "hidden"] as const) {
    if (before?.[key] === after[key]) continue;
    const format = (value: unknown) => key === "hidden" ? (value ? "hidden" : "visible") : String(value || (key === "color" ? "original" : "none"));
    result.push(`${key === "sourceId" || key === "assetUrl" ? "Asset" : key === "textureUrl" ? "Texture" : key === "hidden" ? "Visibility" : "Color"}: ${before ? format(before[key]) + " → " : ""}${format(after[key])}`);
  }
  return result;
}
async function readResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || body?.message || `Request failed (${response.status}).`);
  if (!body) throw new Error("The editor received an empty response. Try again.");
  return body as T;
}

export default function DakarEditorCodex({ document, selectedId, onApply, onClose, mode = "map", inspectedSourceId = null }: {
  document: EditorDocument; selectedId: string | null; onApply: (document: EditorDocument) => void; onClose: () => void; mode?: "map" | "furniture"; inspectedSourceId?: string | null;
}) {
  const endpoint = mode === "furniture" ? "/api/dev/furniture/codex" : "/api/dev/map/codex";
  const subject = mode === "furniture" ? "room" : "map";
  const [connection, setConnection] = useState<{ available: boolean; authenticated: boolean; message: string } | null>(null);
  const [connectionError, setConnectionError] = useState("");
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState<Message[]>([]);
  const [linkedContext,setLinkedContext]=useState<{threadId:string;summary:string;messages:Message[]}|null>(null);
  const [contextStatus,setContextStatus]=useState('Loading shared context…');
  const [jobId, setJobId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [proposalSnapshot, setProposalSnapshot] = useState("");
  const beforeObjects = useMemo(() => proposalSnapshot ? (JSON.parse(proposalSnapshot) as EditorDocument).objects : [], [proposalSnapshot]);
  const requestSnapshot = useRef("");
  const currentDocument = useRef(document);
  currentDocument.current = document;
  const activeJob = useRef<string | null>(null);
  const generation = useRef(0);
  const submitting = useRef(false);
  const mounted = useRef(true);
  const transcript = useRef<HTMLDivElement>(null);
  const stale = !!proposal && JSON.stringify(document) !== proposalSnapshot;
  const available = !!connection?.available && !!connection.authenticated;

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let pending = false;
    async function reconnect() {
      clearTimeout(timer);
      if (controller.signal.aborted || pending || window.document.hidden) return;
      pending = true;
      let authenticated = false;
      try {
        const result = await readResponse<{available:boolean;authenticated:boolean;message:string}>(await fetch(endpoint, {signal:AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]), cache:'no-store'}));
        if (controller.signal.aborted) return;
        authenticated = result.authenticated;
        setConnection(result); setConnectionError('');
      } catch (error) {
        if (!controller.signal.aborted) {
          setConnection(null);
          setConnectionError(error instanceof Error ? error.message : 'Could not connect to Codex.');
        }
      } finally {
        pending = false;
        if (!controller.signal.aborted && !authenticated) timer = setTimeout(reconnect, 15000);
      }
    }
    void reconnect();
    window.document.addEventListener('visibilitychange', reconnect);
    return () => {
      mounted.current = false; generation.current++;
      controller.abort(); clearTimeout(timer);
      window.document.removeEventListener('visibilitychange', reconnect);
      if (activeJob.current) void fetch(`${endpoint}?id=${encodeURIComponent(activeJob.current)}`, { method: "DELETE", keepalive: true }).catch(() => {});
    };
  }, [endpoint]);

  useEffect(()=>{
    if(mode!=='map')return;
    const controller=new AbortController();
    fetch('/api/dev/map/sync?city='+encodeURIComponent(document.cityId??'dakar'),{cache:'no-store',signal:controller.signal})
      .then(readResponse<{shared:{history:Message[]}|null}>).then(result=>{if(result.shared)setHistory(result.shared.history);}).catch(()=>{});
    return()=>controller.abort();
  },[mode,document.cityId]);

  useEffect(() => {
    if (mode !== 'map') return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let pending = false;
    async function refresh() {
      clearTimeout(timer);
      if (controller.signal.aborted || pending || window.document.hidden) return;
      pending = true;
      try {
        const result = await readResponse<{threadId:string;summary:string;messages:Message[]}>(await fetch('/api/dev/map/codex/context', {cache:'no-store', signal:AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])}));
        if (controller.signal.aborted) return;
        setLinkedContext(previous => JSON.stringify(previous) === JSON.stringify(result) ? previous : result);
        setContextStatus('Project conversation linked. Latest context is read before each request.');
      } catch (error) {
        if (!controller.signal.aborted) {
          setLinkedContext(null);
          setContextStatus('Shared conversation unavailable: ' + (error instanceof Error ? error.message : 'Reconnecting…'));
        }
      } finally {
        pending = false;
        if (!controller.signal.aborted) timer = setTimeout(refresh, 10000);
      }
    }
    void refresh();
    window.document.addEventListener('visibilitychange', refresh);
    return () => { controller.abort(); clearTimeout(timer); window.document.removeEventListener('visibilitychange', refresh); };
  }, [mode]);

  useEffect(() => {
    if (!jobId) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const version = generation.current;
    async function poll() {
      try {
        const job = await readResponse<Job>(await fetch(`${endpoint}?id=${encodeURIComponent(jobId!)}`, { signal: controller.signal, cache: "no-store" }));
        if (controller.signal.aborted || generation.current !== version) return;
        setStatus(job.message); setError("");
        if (job.state === "running") { timer = setTimeout(poll, 1000); return; }
        activeJob.current = null; setJobId(null); setBusy(false);
        if (job.state === "complete" && job.proposal) {
          setProposal(job.proposal); setProposalSnapshot(requestSnapshot.current);
          setHistory(previous => [...previous, { role: "assistant", content: job.proposal!.summary }].slice(-6) as Message[]);
        } else if (job.state === "error") setError(job.error || job.message || "Codex could not complete this change.");
        else if (job.state === "complete") setError("Codex finished without an editable proposal. Try describing a smaller change.");
      } catch (e) {
        if (controller.signal.aborted || generation.current !== version) return;
        setError(e instanceof Error ? e.message : "Connection lost. Cancel this request and try again.");
        setStatus("Could not check progress. Retrying…");
        timer = setTimeout(poll, 3000);
      }
    }
    timer = setTimeout(poll, 1000);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [jobId, endpoint]);

  useEffect(() => { transcript.current?.scrollTo({ top: transcript.current.scrollHeight, behavior: "smooth" }); }, [history, proposal]);

  async function submit() {
    const text = prompt.trim();
    if (!text || busy || submitting.current || !available) return;
    submitting.current = true;
    const version = ++generation.current;
    const snapshot = JSON.stringify(currentDocument.current);
    requestSnapshot.current = snapshot;
    setBusy(true); setProposal(null); setError(""); setStatus("Starting Codex…");
    const controller = new AbortController();
    try {
      const job = await readResponse<Job>(await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, body: JSON.stringify({ prompt: text, document: JSON.parse(snapshot), selectedId, inspectedSourceId, history: history.slice(-6) }) }));
      if (!mounted.current || generation.current !== version) {
        void fetch(`${endpoint}?id=${encodeURIComponent(job.id)}`, { method: "DELETE", keepalive: true }).catch(() => {});
        return;
      }
      activeJob.current = job.id; setJobId(job.id); setStatus(job.message || "Codex is planning your changes…");
      setHistory(previous => [...previous, { role: "user", content: text }].slice(-6) as Message[]); setPrompt("");
    } catch (e) {
      if (mounted.current && generation.current === version && !controller.signal.aborted) {
        setError(e instanceof Error ? e.message : "Could not start Codex."); setBusy(false); setStatus("");
      }
    } finally { submitting.current = false; }
  }

  async function cancel() {
    const id = activeJob.current;
    // Let a pending POST return its job ID so it can be cancelled below.
    generation.current++;
    activeJob.current = null; setJobId(null); setBusy(false); setError(""); setStatus("Request cancelled.");
    if (id) {
      try { await readResponse(await fetch(`${endpoint}?id=${encodeURIComponent(id)}`, { method: "DELETE" })); }
      catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : "Could not stop the request on the server."); }
    }
  }

  function applyProposal() {
    if (!proposal) return;
    if (JSON.stringify(currentDocument.current) !== proposalSnapshot) { setError(`The ${subject} changed since this request. Describe the change again to generate a fresh proposal.`); return; }
    onApply(proposal.document);
    if(mode==='map')void fetch('/api/dev/map/sync?city='+encodeURIComponent(document.cityId??'dakar'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'assistant',content:'Applied to the browser draft: '+proposal.summary+' Project save is separate.'})}).then(response=>{if(!response.ok)throw Error('The map changed, but its shared conversation receipt could not be saved.');}).catch(error=>{if(mounted.current)setError(error.message);});
    setProposal(null); setStatus(mode === "furniture" ? "Room changes saved. Undo in the furniture studio to restore the previous layout." : "Changes applied. You can undo them in the editor. Save to project when ready.");
  }

  return <aside className={styles.panel} data-testid="codex-panel" aria-label={`Codex ${mode === "furniture" ? "furniture" : "map"} assistant`}>
    <header className={styles.header}><div><strong>Codex</strong><span>Describe it. Review it. Apply it.</span></div><button type="button" onClick={onClose} aria-label="Close Codex" data-testid="codex-close">×</button></header>
    <div className={styles.body} ref={transcript}>
      <p className={styles.connection} data-testid="codex-connection">{connectionError || connection?.message || "Checking local Codex…"}</p>
      {mode==='map'&&<details data-testid="codex-shared-context"><summary>{contextStatus}</summary><p>These chats share context and the local draft. They remain separate conversations.</p>{linkedContext?.summary&&<p>{linkedContext.summary}</p>}{linkedContext?.messages.slice(-8).map((message,index)=><p key={index}><strong>{message.role==='user'?'You':'Codex'}: </strong>{message.content}</p>)}</details>}
      {connection && !available && <p className={styles.notice}>{!connection.available ? "Install the Codex CLI, then run " : "In a terminal, run "}<code>codex login</code>{" and reopen this panel. Uses your local Codex sign-in."}</p>}
      {!history.length && <div className={styles.intro}><h3>What would you like to change?</h3><p>{mode === "furniture" ? "Arrange a room, add pieces, or change their size and finish. Review each proposal before your room changes." : "Ask for placements, sizes, colors, or different assets. You review every proposal before the map changes."}</p><div className={styles.examples}>
        {(selectedId ? ["Turn the selected object 90 degrees.", "Make the selected object a muted terracotta color."] : mode === "furniture" ? ["Add a reading chair and a floor lamp near the window.", "Give the upholstered pieces a muted sage finish."] : ["Add three benches around the central plaza.", "Give the shops a warmer, muted Dakar color palette."]).map(example => <button type="button" key={example} onClick={() => setPrompt(example)} disabled={busy}>{example}</button>)}
      </div></div>}
      {history.map((message, index) => <div key={index} className={message.role === "user" ? styles.userMessage : styles.assistantMessage}><span>{message.role === "user" ? "You" : "Codex"}</span><p>{message.content}</p></div>)}
      {busy && <div className={styles.progress} role="status" data-testid="codex-progress"><span className={styles.dot} />{status || `Working on your ${subject}…`}</div>}
      {!busy && status && !proposal && <p className={styles.notice} role="status">{status}</p>}
      {error && <p className={styles.error} role="alert" data-testid="codex-error">{error}</p>}
      {proposal && <section className={styles.proposal} data-testid="codex-proposal" aria-label="Proposed changes"><h3>Review changes</h3><p>{proposal.summary}</p><ul>{proposal.changes.map((change, index) => <li key={`${change.id}-${index}`}><span className={styles.kind}>{change.kind}</span>{change.label}{changeDetails(beforeObjects.find(object => object.id === change.id), proposal.document.objects.find(object => object.id === change.id)).map(detail => <small className={styles.detail} key={detail}>{detail}</small>)}</li>)}</ul>
        {!!proposal.warnings.length && <div className={styles.warnings}><strong>Before applying</strong><ul>{proposal.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></div>}
        {stale && <p className={styles.error} data-testid="codex-stale">The {subject} changed since this request. Send your request again to generate a fresh proposal.</p>}
        <div className={styles.actions}><button type="button" className={styles.primary} disabled={stale || !proposal.changes.length} onClick={applyProposal} data-testid="codex-apply">Apply changes</button><button type="button" onClick={() => { setProposal(null); setStatus(`Proposal discarded. Your ${subject} is unchanged.`); }} data-testid="codex-discard">Discard</button></div>
      </section>}
    </div>
    <form className={styles.composer} onSubmit={event => { event.preventDefault(); void submit(); }}>
      <label htmlFor="codex-map-prompt">{selectedId ? "Selected object included in your request" : `Describe a ${subject} change`}</label>
      <textarea id="codex-map-prompt" data-testid="codex-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} placeholder={mode === "furniture" ? "Add a reading corner beside the window…" : "Move the café closer to the plaza…"} maxLength={4000} rows={3} disabled={busy} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); void submit(); } }} />
      <div className={styles.composerBottom}><span>Ctrl / ⌘ + Enter to send</span>{busy ? <button type="button" onClick={() => void cancel()} data-testid="codex-cancel">Cancel</button> : <button type="submit" className={styles.primary} disabled={!available || !prompt.trim()} data-testid="codex-send">Ask Codex</button>}</div>
    </form>
  </aside>;
}
