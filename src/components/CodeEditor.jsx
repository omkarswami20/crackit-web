import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { keymap } from '@codemirror/view';
import { Prec } from '@codemirror/state';
import { useMemo } from 'react';
import { useTheme } from '../context/ThemeContext.jsx';

// Code editor with syntax highlighting. Ctrl/Cmd + Enter runs the tests.
export default function CodeEditor({ value, onChange, onRun }) {
  const { theme } = useTheme();

  const extensions = useMemo(
    () => [
      javascript(),
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              onRun?.();
              return true;
            },
          },
        ])
      ),
    ],
    [onRun]
  );

  return (
    <div className="editor" aria-label="Code editor">
      <CodeMirror
        value={value}
        onChange={onChange}
        extensions={extensions}
        theme={theme === 'dark' ? 'dark' : 'light'}
        height="340px"
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true, autocompletion: false }}
      />
    </div>
  );
}
