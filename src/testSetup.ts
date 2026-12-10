import { beforeEach } from 'vitest';

// Vitest runs a file's tests one after another without going back to the
// event loop when the tests are synchronous, so a file of long sync tests
// holds its worker for the whole file. The worker's messages to the main
// process wait unanswered meanwhile, and after 60 seconds the run fails with
// "Timeout calling onTaskUpdate" though every test passed. A turn of the loop
// before each test lets the answers in. setImmediate runs after the loop has
// read its messages; a setTimeout(0) would not.
const immediate = (globalThis as unknown as { setImmediate: (run: () => void) => void }).setImmediate;

beforeEach(() => new Promise<void>((resolve) => immediate(resolve)));
