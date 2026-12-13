// jsdom has no ResizeObserver, and SKY UX components use it for responsive layout.
class ResizeObserverStub {
  public observe(): void {
    // Nothing to observe in jsdom.
  }
  public unobserve(): void {
    // Nothing to stop observing.
  }
  public disconnect(): void {
    // Nothing to disconnect.
  }
}

globalThis.ResizeObserver ??= ResizeObserverStub;
