/** Coalesce scene changes into one frame and sleep when the editor is idle. */
export function createEditorRenderScheduler(draw: () => void, request: (callback: FrameRequestCallback) => number, cancel: (id: number) => void) {
  let frame: number | undefined;
  let paused = false;
  let disposed = false;
  const invalidate = () => {
    if (paused || disposed || frame !== undefined) return;
    frame = request(() => { frame = undefined; draw(); });
  };
  return {
    invalidate,
    pause(value: boolean) {
      paused = value;
      if (value && frame !== undefined) { cancel(frame); frame = undefined; }
      if (!value) invalidate();
    },
    dispose() { disposed = true; if (frame !== undefined) cancel(frame); frame = undefined; },
  };
}
