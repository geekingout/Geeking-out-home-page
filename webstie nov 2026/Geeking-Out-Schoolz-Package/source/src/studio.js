import { stationIcon } from './station-icons.js';
const paths = [
  '<path d="M5 7h7v7H5zM26 7h7v7h-7zM16 26h7v7h-7zM12 10h14M9 14v6h10v6M29 14v6H19"/>',
  '<path d="M7 7h24v25H7zM12 13h14M12 19h9M12 25h5M23 23l3 3 7-8"/>',
  '<circle cx="17" cy="17" r="10"/><path d="m24 24 9 9M12 17h10M17 12v10"/>',
  '<path d="m14 10-9 10 9 10M26 10l9 10-9 10M23 6l-6 28"/>',
  '<rect x="5" y="8" width="30" height="24" rx="3"/><path d="m17 14 10 6-10 6zM5 12h30"/>',
  '<path d="m20 4 15 9v17l-15 8-15-8V13zM5 13l15 9 15-9M20 22v16M12 9l15 9"/>',
  '<path d="M12 12h16a7 7 0 0 1 7 7v6a5 5 0 0 1-9 3l-2-3h-8l-2 3a5 5 0 0 1-9-3v-6a7 7 0 0 1 7-7zM12 17v6M9 20h6"/><circle cx="27" cy="18.5" r="1"/><circle cx="30" cy="22" r="1"/>',
];
export const serviceGlyph = index => `<span class="service-glyph" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${paths[index % paths.length]}</svg></span>`;

export function studioArtwork(kind='workshop'){
  return stationIcon(kind);
}

export function studioDirectory(){
  const destinations=[['workshop','services','Services','Explore what we can build together.'],['products','products','Our products','See what has come out of the workshop.'],['studio','team','The team','Meet the people behind the work.']];
  return `<section class="site-section home-directory" id="directory"><div class="section-heading"><div><div class="site-eyebrow"><span class="site-dot" aria-hidden="true"></span>YOUR NEXT STOP</div><h2>Take a look <em>around.</em></h2></div><p>Explore the store above, or choose a station here.</p></div><div class="directory-grid">${destinations.map(([kind,path,title,desc])=>`<a class="directory-card" href="/${path}/" aria-label="Explore ${title.toLowerCase()}">${studioArtwork(kind)}<div class="directory-copy"><div><h3>${title}</h3><span aria-hidden="true">↗︎</span></div><p>${desc}</p></div></a>`).join('')}</div></section>`;
}

export function processArtwork(){
  const stages=[['DISCOVER','The right problem',paths[2]],['DESIGN','A shape worth testing',paths[1]],['BUILD','Ideas become software',paths[3]],['LAUNCH','Out into the world',paths[5]]];
  return `<figure class="process-visual chapter-visual"><div class="process-blueprint world-illustration" data-scene="process"><div class="blueprint-heading"><span><i class="scene-signal"></i>THE PROJECT WORKBENCH</span><span>FROM THE FIRST QUESTION TO LAUNCH</span></div><svg class="studio-scene process-connector" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true"><path class="scene-route" d="M50 30H950"/><path class="scene-flow" d="M50 30H950"/></svg><div class="process-stations">${stages.map(([name,desc,icon],i)=>`<div class="process-station"><div class="process-terminal"><span class="terminal-status scene-node"></span><svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg><span class="terminal-code">GO 0${i+1}</span></div><div class="terminal-stand" aria-hidden="true"></div><span class="process-station-number">0${i+1}</span><strong>${name}</strong><p>${desc}</p></div>`).join('')}</div></div><figcaption><span>SMALL STEPS. REAL PROGRESS.</span><span>03 / THE BUILD</span></figcaption></figure>`;
}
