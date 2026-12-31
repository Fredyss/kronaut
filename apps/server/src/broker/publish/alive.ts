export interface Alive {
  // Null while another run for this destination is alive.
  enter(destinationId: string): (() => void) | null;
  has(destinationId: string): boolean;
}

export function createAlive(): Alive {
  const running = new Set<string>();
  return {
    enter(destinationId) {
      const id = destinationId.toLowerCase();
      if (running.has(id)) return null;
      running.add(id);
      return () => running.delete(id);
    },
    has: (destinationId) => running.has(destinationId.toLowerCase()),
  };
}
