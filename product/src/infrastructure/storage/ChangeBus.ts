import type { ChangeFeed, Topic } from "@/application/ports";

/** In-memory publish/subscribe for data changes. */
export class ChangeBus implements ChangeFeed {
  private readonly listeners = new Map<Topic, Set<() => void>>();

  publish(topic: Topic): void {
    this.listeners.get(topic)?.forEach((listener) => listener());
  }

  subscribe(topics: readonly Topic[], listener: () => void): () => void {
    topics.forEach((topic) => {
      if (!this.listeners.has(topic)) this.listeners.set(topic, new Set());
      this.listeners.get(topic)!.add(listener);
    });
    return () => topics.forEach((topic) => this.listeners.get(topic)?.delete(listener));
  }
}
