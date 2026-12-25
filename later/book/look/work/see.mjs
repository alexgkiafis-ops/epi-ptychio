export default async p => {
  await p.begin();
  await p.shot('yard');
  await p.travel('k25/coast');
  await p.wait(1);
  await p.shot('coast');
  await p.run(`import('/src/ui/books.js').then(m => { m.read('pumping'); })`);
  await p.wait(1.2);
  await p.shot('reader-1');
  await p.key('KeyE'); await p.wait(.6);
  await p.shot('reader-2');
  await p.key('KeyE'); await p.wait(.6);
  await p.shot('reader-3');
};
