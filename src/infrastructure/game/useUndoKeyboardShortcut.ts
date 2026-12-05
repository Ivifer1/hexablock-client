import { useEffect, useRef } from 'react';

export interface UndoKeyboardEventLike {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly repeat?: boolean;
  readonly target?: {
    readonly tagName?: string;
    readonly isContentEditable?: boolean;
  } | null;
  preventDefault(): void;
}

export interface UseUndoKeyboardShortcutOptions {
  readonly enabled: boolean;
  readonly onUndo: () => void;
}

interface KeyDownEventTarget {
  addEventListener(type: 'keydown', listener: (event: UndoKeyboardEventLike) => void): void;
  removeEventListener(type: 'keydown', listener: (event: UndoKeyboardEventLike) => void): void;
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function resolveKeyDownTarget(): KeyDownEventTarget | undefined {
  if (typeof globalThis === 'undefined' || !('window' in globalThis)) {
    return undefined;
  }
  const candidate = (globalThis as { readonly window?: unknown }).window;
  if (typeof candidate !== 'object' || candidate === null) {
    return undefined;
  }
  const target = candidate as Partial<KeyDownEventTarget>;
  if (
    typeof target.addEventListener !== 'function' ||
    typeof target.removeEventListener !== 'function'
  ) {
    return undefined;
  }
  return target as KeyDownEventTarget;
}

/**
 * Pure predicate checking whether a keyboard event is a plain Undo shortcut
 * (Cmd+Z on macOS or Ctrl+Z on Windows/Linux), ignoring Shift+Z (Redo),
 * Alt+Z, key repeats, and editable form fields.
 */
export function isUndoKeyboardShortcut(event: UndoKeyboardEventLike): boolean {
  const hasPrimaryModifier = event.metaKey || event.ctrlKey;
  if (!hasPrimaryModifier || event.shiftKey || event.altKey || event.repeat) {
    return false;
  }

  if (event.key.toLowerCase() !== 'z') {
    return false;
  }

  const target = event.target;
  if (target?.isContentEditable) {
    return false;
  }
  const tagName = target?.tagName?.toUpperCase();
  if (tagName && EDITABLE_TAGS.has(tagName)) {
    return false;
  }

  return true;
}

/**
 * Shared infrastructure hook that binds Cmd+Z / Ctrl+Z to an undo action on
 * environments exposing a DOM window (Expo Web / desktop browsers) for any
 * game variant that supports Undo (Hexa Merge, and future Hexa Fit).
 */
export function useUndoKeyboardShortcut({
  enabled,
  onUndo,
}: UseUndoKeyboardShortcutOptions): void {
  const onUndoRef = useRef(onUndo);

  useEffect(() => {
    onUndoRef.current = onUndo;
  }, [onUndo]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const eventTarget = resolveKeyDownTarget();
    if (!eventTarget) {
      return undefined;
    }

    const handleKeyDown = (event: UndoKeyboardEventLike) => {
      if (!isUndoKeyboardShortcut(event)) {
        return;
      }
      event.preventDefault();
      onUndoRef.current();
    };

    eventTarget.addEventListener('keydown', handleKeyDown);
    return () => {
      eventTarget.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}
