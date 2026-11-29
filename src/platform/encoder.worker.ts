import { createEncoder } from './encoder.ts';

declare const self: DedicatedWorkerGlobalScope;

const handle = createEncoder((message) => self.postMessage(message));
self.addEventListener('message', (event) => void handle(event.data));
