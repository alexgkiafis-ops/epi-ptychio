import { workshop } from './workshop.js';
for (const item of workshop()) postMessage(item, [item[4].buffer]);
postMessage(null);
close();
