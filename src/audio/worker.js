/* The workshop, in a thread of its own. */
import { PLACES } from './places.js';
import { createWorkshop } from './workshop.js';
/* A message to itself is the shortest pause there is: setTimeout would make it wait. */
const { port1, port2 } = new MessageChannel(), waiting = [];
port1.onmessage = () => waiting.shift()?.();
const shop = createWorkshop(item => postMessage(item, item[4] ? [item[4].buffer, ...(item[5]?.right ? [item[5].right.buffer] : [])] : []), () => new Promise(r => { waiting.push(r); port2.postMessage(0); }), PLACES);
onmessage = e => shop.ask(e.data);
