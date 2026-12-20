'use client';

import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useRef, useState } from 'react';
import { uploadImage } from '@/lib/upload-image';

function toolbarButtonClassName(active = false) {
  return `rounded px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50 ${active ? 'bg-muted' : ''}`;
}

function normalizeLinkHref(rawHref: string) {
  const href = rawHref.trim();

  if (!href) {
    return '';
  }

  if (
    /^(mailto:|tel:|#|\/|\.\/|https?:\/\/|ftp:\/\/)/i.test(href) ||
    /^\w+:\/\//i.test(href)
  ) {
    return href;
  }

  if (/^([a-z0-9-]+\.)+[a-z]{2,}(\/.*)?$/i.test(href)) {
    return `https://${href}`;
  }

  return href;
}

type ArticleEditorProps = {
  name: string;
  defaultValue?: string;
};

export function ArticleEditor({ name, defaultValue = '' }: ArticleEditorProps) {
  const [html, setHtml] = useState(defaultValue || '<p></p>');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');
  const [, forceToolbarUpdate] = useState(0);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: false }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      }),
      Image.configure({ allowBase64: false }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TableKit.configure({
        table: { resizable: true },
      }),
      Placeholder.configure({ placeholder: 'Write the article...' }),
    ],
    content: defaultValue || '<p></p>',
    onUpdate: ({ editor: currentEditor }) => {
      setHtml(currentEditor.getHTML());
    },
    onCreate: ({ editor: currentEditor }) => {
      setCanUndo(currentEditor.can().undo());
      setCanRedo(currentEditor.can().redo());
    },
    onTransaction: ({ editor: currentEditor }) => {
      setCanUndo(currentEditor.can().undo());
      setCanRedo(currentEditor.can().redo());
      forceToolbarUpdate((revision) => revision + 1);
    },
    onSelectionUpdate: () => {
      forceToolbarUpdate((revision) => revision + 1);
    },
    editorProps: {
      attributes: {
        class:
          'tiptap min-h-80 bg-card px-4 py-3 text-sm text-card-foreground outline-none [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:italic [&_h1]:mb-3 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_img]:my-4 [&_img]:max-w-full [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5',
      },
    },
  });

  async function handleImageUpload(file?: File) {
    if (!file || !editor) {
      return;
    }

    const alt = window.prompt(
      'Image description for screen readers (optional)',
      '',
    );
    if (alt === null) {
      return;
    }

    setImageUploadError('');
    setIsUploadingImage(true);

    try {
      const src = await uploadImage(file);
      editor.chain().focus().setImage({ src, alt: alt.trim() }).run();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'The image could not be uploaded.';
      setImageUploadError(message);
    } finally {
      setIsUploadingImage(false);
    }
  }

  return (
    <div className='overflow-hidden rounded-md border border-border bg-card'>
      <div className='flex flex-wrap gap-1 border-b border-border p-2'>
        <button
          aria-label='Undo'
          className={toolbarButtonClassName()}
          disabled={!editor || !canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
          type='button'
        >
          Undo
        </button>
        <button
          aria-label='Redo'
          className={toolbarButtonClassName()}
          disabled={!editor || !canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
          type='button'
        >
          Redo
        </button>
        <span aria-hidden='true' className='mx-1 w-px bg-border' />
        <button
          aria-pressed={editor?.isActive('bold') ?? false}
          className={toolbarButtonClassName(editor?.isActive('bold'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          type='button'
        >
          Bold
        </button>
        <button
          aria-pressed={editor?.isActive('italic') ?? false}
          className={toolbarButtonClassName(editor?.isActive('italic'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          type='button'
        >
          Italic
        </button>
        <button
          aria-pressed={editor?.isActive('underline') ?? false}
          className={toolbarButtonClassName(editor?.isActive('underline'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          type='button'
        >
          Underline
        </button>
        <button
          aria-pressed={editor?.isActive('strike') ?? false}
          className={toolbarButtonClassName(editor?.isActive('strike'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
          type='button'
        >
          Strike
        </button>
        <button
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().unsetAllMarks().clearNodes().run()
          }
          type='button'
        >
          Clear formatting
        </button>
        <span aria-hidden='true' className='mx-1 w-px bg-border' />
        <button
          aria-pressed={editor?.isActive('heading', { level: 1 }) ?? false}
          className={toolbarButtonClassName(
            editor?.isActive('heading', { level: 1 }),
          )}
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 1 }).run()
          }
          type='button'
        >
          H1
        </button>
        <button
          aria-pressed={editor?.isActive('heading', { level: 2 }) ?? false}
          className={toolbarButtonClassName(
            editor?.isActive('heading', { level: 2 }),
          )}
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
          type='button'
        >
          H2
        </button>
        <button
          aria-pressed={editor?.isActive('heading', { level: 3 }) ?? false}
          className={toolbarButtonClassName(
            editor?.isActive('heading', { level: 3 }),
          )}
          disabled={!editor}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }
          type='button'
        >
          H3
        </button>
        <button
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          type='button'
        >
          Divider
        </button>
        <span aria-hidden='true' className='mx-1 w-px bg-border' />
        <button
          aria-pressed={editor?.isActive('bulletList') ?? false}
          className={toolbarButtonClassName(editor?.isActive('bulletList'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          type='button'
        >
          List
        </button>
        <button
          aria-pressed={editor?.isActive('orderedList') ?? false}
          className={toolbarButtonClassName(editor?.isActive('orderedList'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          type='button'
        >
          Numbered
        </button>
        <button
          aria-pressed={editor?.isActive('blockquote') ?? false}
          className={toolbarButtonClassName(editor?.isActive('blockquote'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          type='button'
        >
          Quote
        </button>
        <button
          aria-pressed={editor?.isActive({ textAlign: 'left' }) ?? false}
          className={toolbarButtonClassName(
            editor?.isActive({ textAlign: 'left' }),
          )}
          disabled={!editor}
          onClick={() => editor?.chain().focus().setTextAlign('left').run()}
          type='button'
        >
          Left
        </button>
        <button
          aria-pressed={editor?.isActive({ textAlign: 'center' }) ?? false}
          className={toolbarButtonClassName(
            editor?.isActive({ textAlign: 'center' }),
          )}
          disabled={!editor}
          onClick={() => editor?.chain().focus().setTextAlign('center').run()}
          type='button'
        >
          Center
        </button>
        <button
          aria-pressed={editor?.isActive('link') ?? false}
          className={toolbarButtonClassName(editor?.isActive('link'))}
          disabled={!editor}
          onClick={() => {
            const currentHref = editor?.getAttributes('link').href;
            const href = window.prompt(
              'Link URL',
              typeof currentHref === 'string' ? currentHref : '',
            );

            if (!href) {
              return;
            }

            const normalizedHref = normalizeLinkHref(href);

            if (!normalizedHref) {
              return;
            }

            editor?.chain().focus().setLink({ href: normalizedHref }).run();
          }}
          type='button'
        >
          Link
        </button>
        <button
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().unsetLink().run()}
          type='button'
        >
          Remove link
        </button>
        <button
          className={toolbarButtonClassName()}
          disabled={!editor || isUploadingImage}
          onClick={() => imageInputRef.current?.click()}
          type='button'
        >
          {isUploadingImage ? 'Uploading image…' : 'Upload image'}
        </button>
        <input
          accept='image/png,image/jpeg,image/webp'
          className='sr-only'
          onChange={(event) => {
            void handleImageUpload(event.target.files?.[0]);
            event.target.value = '';
          }}
          ref={imageInputRef}
          type='file'
        />
        <span aria-hidden='true' className='mx-1 w-px bg-border' />
        <button
          aria-label='Insert a 3 by 3 table with a header row'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() =>
            editor
              ?.chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
          type='button'
        >
          Insert table
        </button>
        <button
          aria-label='Toggle table header row'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleHeaderRow().run()}
          type='button'
        >
          Header row
        </button>
        <button
          aria-label='Add a row below the current row'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().addRowAfter().run()}
          type='button'
        >
          + Row
        </button>
        <button
          aria-label='Delete the current row'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().deleteRow().run()}
          type='button'
        >
          − Row
        </button>
        <button
          aria-label='Add a column after the current column'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().addColumnAfter().run()}
          type='button'
        >
          + Column
        </button>
        <button
          aria-label='Delete the current column'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().deleteColumn().run()}
          type='button'
        >
          − Column
        </button>
        <button
          aria-label='Delete the current table'
          className={toolbarButtonClassName()}
          disabled={!editor}
          onClick={() => editor?.chain().focus().deleteTable().run()}
          type='button'
        >
          Delete table
        </button>
      </div>
      {imageUploadError ? (
        <p className='px-3 py-2 text-sm text-destructive' role='alert'>
          {imageUploadError}
        </p>
      ) : null}
      <EditorContent editor={editor} />
      <input name={name} type='hidden' value={html} />
    </div>
  );
}
