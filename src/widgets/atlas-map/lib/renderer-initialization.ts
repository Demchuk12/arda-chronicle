/** Each WebGL lifetime owns one asynchronous initialization and its callbacks.
 * A context loss, restore, or route disposal makes older imports and failures stale. */
interface Disposable {
  dispose(): void;
}

interface Initialization<TModule, TAsset extends Disposable> {
  usable: () => boolean;
  load: () => Promise<TModule>;
  create: (module: TModule, current: () => boolean) => TAsset;
  publish: (asset: TAsset) => void;
  failed: (error?: unknown) => void;
}

export class RendererInitialization {
  private generation = 0;
  private closed = false;

  cancel(): void {
    this.generation++;
  }

  close(): void {
    this.closed = true;
    this.cancel();
  }

  async run<TModule, TAsset extends Disposable>(
    request: Initialization<TModule, TAsset>,
  ): Promise<void> {
    if (this.closed) return;
    const generation = ++this.generation;
    const current = () => !this.closed && generation === this.generation;
    let candidate: TAsset | undefined;
    const discard = () => {
      const obsolete = candidate;
      candidate = undefined;
      obsolete?.dispose();
    };
    try {
      const module = await request.load();
      if (!current()) return;
      // The loss event may not have been delivered yet.
      if (!request.usable()) {
        request.failed();
        return;
      }
      candidate = request.create(module, current);
      if (!current() || !request.usable()) {
        discard();
        if (current()) request.failed();
        return;
      }
      request.publish(candidate);
      candidate = undefined;
    } catch (error) {
      try {
        discard();
      } catch {
        /* An obsolete renderer cannot fail the replacement. */
      }
      if (current()) request.failed(error);
    }
  }
}
