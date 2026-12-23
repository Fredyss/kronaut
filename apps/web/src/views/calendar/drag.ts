import type { Dispatch, DragEvent, RefObject, SetStateAction } from 'react';

export interface DropTarget {
  onDragEnter(event: DragEvent<HTMLElement>): void;
  onDragOver(event: DragEvent<HTMLElement>): void;
  onDragLeave(event: DragEvent<HTMLElement>): void;
  onDrop(event: DragEvent<HTMLElement>): void;
}

export interface DragSource {
  readonly effect: 'move' | 'copy';
  landing(key: string): string | null;
  drop(local: string): void;
}

interface DropDeps {
  readonly source: RefObject<DragSource | null>;
  readonly setOver: Dispatch<SetStateAction<string | null>>;
  readonly clear: () => void;
}

const DAY_KEY_LENGTH = 10;

export const isSlot = (key: string) => key.length > DAY_KEY_LENGTH;

export function dropTarget({ source, setOver, clear }: DropDeps, key: string): DropTarget {
  const accept = (event: DragEvent<HTMLElement>) => {
    const from = source.current;
    if (from === null || from.landing(key) === null) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = from.effect;
    setOver(key);
  };
  return {
    onDragEnter: accept,
    onDragOver: accept,
    onDragLeave(event) {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
      setOver((current) => (current === key ? null : current));
    },
    onDrop(event) {
      const from = source.current;
      if (from === null) return;
      event.preventDefault();
      const local = from.landing(key);
      if (local !== null) from.drop(local);
      clear();
    },
  };
}
