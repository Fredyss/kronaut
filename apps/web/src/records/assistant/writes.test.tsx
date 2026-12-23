// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useSwitchAssistant } from './writes.ts';

writeContract(() => useSwitchAssistant('ws_1').mutateAsync, { kind: 'replace', input: true });
