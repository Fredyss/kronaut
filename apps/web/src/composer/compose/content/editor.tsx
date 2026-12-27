import { Document } from '@tiptap/extension-document';
import { HardBreak } from '@tiptap/extension-hard-break';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';
import { UndoRedo } from '@tiptap/extensions/undo-redo';
import { closeHistory } from '@tiptap/pm/history';
import { Fragment, Slice } from '@tiptap/pm/model';
import { Selection } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';
import { EditorContent, type JSONContent, useEditor } from '@tiptap/react';
import { type Ref, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { type Doc, EMPTY_DOC, textToParagraphs, toDoc } from '../../../records/posts/doc.ts';

export interface PostEditorHandle {
  readonly insertText: (text: string) => void;
}

export interface PostEditorProps {
  readonly ref?: Ref<PostEditorHandle>;
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
  readonly initial?: Doc;
  readonly revision?: number;
  readonly onChange: (doc: Doc) => void;
  readonly onFocus?: () => void;
}

function insertPlainText(view: EditorView, text: string, at?: number): void {
  const nodes = textToParagraphs(text).map((p) => view.state.schema.nodeFromJSON(p));
  const slice = new Slice(Fragment.fromArray(nodes), 1, 1);
  const tr =
    at === undefined
      ? view.state.tr.replaceSelection(slice)
      : view.state.tr.replaceRange(at, at, slice);
  // Without this, an insert right after typing joins the typing's undo step and takes it along.
  view.dispatch(
    closeHistory(tr.scrollIntoView().setMeta('paste', true).setMeta('uiEvent', 'paste')),
  );
}

function replaceDoc({ state, dispatch }: EditorView, doc: Doc): void {
  const { content } = state.schema.nodeFromJSON(doc);
  const tr = state.tr.replaceWith(0, state.doc.content.size, content);
  dispatch(closeHistory(tr.setSelection(Selection.atEnd(tr.doc))));
}

// ProseMirror parses pasted or dropped HTML through innerHTML, which Trusted Types blocks; only plain text is read.
const plainTextOnly = {
  paste(view: EditorView, event: ClipboardEvent): boolean {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (text !== '') insertPlainText(view, text);
    return true;
  },
  drop(view: EditorView, event: DragEvent): boolean {
    if (view.dragging !== null) return false;
    event.preventDefault();
    const text = event.dataTransfer?.getData('text/plain') ?? '';
    const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (text !== '' && pos !== null) insertPlainText(view, text, pos.pos);
    return true;
  },
};

export default function PostEditor({
  ref,
  id,
  label,
  disabled = false,
  initial = EMPTY_DOC,
  revision = 0,
  onChange,
  onFocus,
}: PostEditorProps) {
  const changed = useRef(onChange);
  useLayoutEffect(() => {
    changed.current = onChange;
  }, [onChange]);
  const cursorPlaced = useRef(false);
  const editor = useEditor({
    extensions: [Document, Paragraph, Text, HardBreak, UndoRedo],
    content: structuredClone(initial) as JSONContent,
    injectCSS: false,
    immediatelyRender: true,
    editable: !disabled,
    editorProps: {
      attributes: {
        id,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        class: 'min-h-(--editor-height) outline-none',
      },
      handleDOMEvents: plainTextOnly,
      handleClick: () => {
        cursorPlaced.current = true;
        return false;
      },
    },
    onFocus: () => onFocus?.(),
    onSelectionUpdate: () => {
      cursorPlaced.current = true;
    },
    onUpdate: ({ editor: current }) => changed.current(toDoc(current.getJSON())),
  });
  useImperativeHandle(
    ref,
    () => ({
      insertText(text) {
        const { view } = editor;
        if (!cursorPlaced.current) {
          view.dispatch(view.state.tr.setSelection(Selection.atEnd(view.state.doc)));
        }
        insertPlainText(view, text);
        view.focus();
      },
    }),
    [editor],
  );
  useLayoutEffect(() => {
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);
  const shown = useRef(revision);
  useLayoutEffect(() => {
    if (shown.current === revision) return;
    shown.current = revision;
    replaceDoc(editor.view, initial);
  }, [editor, revision, initial]);
  return <EditorContent editor={editor} />;
}
