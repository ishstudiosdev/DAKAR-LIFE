# Local map editor context and draft sharing

The editor and project Codex conversation remain separate chats. They share context through a local bridge; messages are not injected into the Codex app's live transcript.

- `.local-data/editor-sync/link.json` explicitly links one project conversation. Its rollout path is obtained from Codex `thread/read`; the reader only extracts user and final assistant text from that conversation. This file stays local and is ignored by Git.
- Each editor request reads the latest available linked conversation text and supplies it with the current browser map and selection. The panel shows recent linked context and restores its own persisted messages when reopened.
- `.local-data/editor-sync/dakar.json` holds the live draft, selection, revision and recent editor messages. Project Codex reads it before map work as directed by `AGENTS.md`.
- `GET /api/dev/map/sync?city=dakar` returns the shared state. `PUT` accepts a `baseRevision`, optional complete `document`, and optional `selectedId`. It rejects stale writes with 409 and rejects documents from another map. Only local development requests are allowed.
- The visible editor checks every three seconds. Competing drafts require **Load shared draft** or **Share this draft**; loading a shared draft supports Undo. Sharing a draft does not save the project map or publish anything.

Verification: TypeScript, Codex proposal checks, shared-store concurrency/city isolation/selection/conversation tests, linked context endpoint and browser connection indicators. No model generation or map geometry changes are required to test this bridge.
