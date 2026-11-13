import './station-icons.css';

// Original decorative SVGs. No IDs, embedded text or focusable descendants, so
// the same artwork can safely appear in several panels at once.
const frame = '<g class="si-register"><path d="M24 49V31h18M318 31h18v18M24 167v18h18M318 185h18v-18"/><path d="M167 195h26M180 189v12"/></g>';
const artwork = {
  workshop: `
    <g class="si-grid"><path d="M61 43v132M120 43v132M180 43v132M240 43v132M299 43v132M42 65h276M42 110h276M42 155h276"/></g>
    <g class="si-routes"><path d="M93 110h49M218 110h15q12 0 12-12V77q0-12 12-12h10M218 110h15q12 0 12 12v21q0 12 12 12h10"/></g>
    <g class="si-route-signals"><path class="si-signal" pathLength="100" d="M93 110h49"/><path class="si-signal si-delay-one" pathLength="100" d="M218 110h15q12 0 12-12V77q0-12 12-12h10"/><path class="si-signal si-delay-two" pathLength="100" d="M218 110h15q12 0 12 12v21q0 12 12 12h10"/></g>
    <rect class="si-node" x="47" y="88" width="48" height="44" rx="12"/>
    <path class="si-detail" d="M59 102h17M59 110h24M59 118h11"/>
    <rect class="si-module-shadow" x="142" y="79" width="78" height="72" rx="16"/>
    <rect class="si-main-module" x="142" y="73" width="78" height="72" rx="16"/>
    <rect class="si-module-inset" x="152" y="83" width="58" height="52" rx="10"/>
    <g class="si-accent-stroke"><path d="M166 104h12v-9h17v13h-17v14h17"/><circle class="si-accent-fill" cx="166" cy="104" r="3"/><circle class="si-accent-fill" cx="195" cy="122" r="3"/></g>
    <rect class="si-node" x="265" y="44" width="48" height="44" rx="12"/>
    <path class="si-detail" d="m279 65 6 6 13-13"/>
    <rect class="si-node" x="265" y="133" width="48" height="44" rx="12"/>
    <path class="si-detail" d="M279 147h20M279 155h20M279 163h11"/>
    <g class="si-ports"><circle cx="95" cy="110" r="3"/><circle cx="142" cy="110" r="3"/><circle cx="220" cy="110" r="3"/><circle cx="265" cy="65" r="3"/><circle cx="265" cy="155" r="3"/></g>`,
  products: `
    <ellipse class="si-ground" cx="183" cy="180" rx="87" ry="12"/>
    <path class="si-orbit" d="M63 154h29M268 62h29M78 145v18M282 53v18"/>
    <g class="si-product-back"><rect class="si-back-module" x="102" y="68" width="148" height="99" rx="13"/><path class="si-detail si-faint" d="M116 151h119"/></g>
    <g class="si-product-mid"><rect class="si-middle-module" x="110" y="59" width="148" height="99" rx="13"/><path class="si-detail si-faint" d="M124 143h119"/></g>
    <g class="si-product-front">
      <rect class="si-module-shadow" x="119" y="58" width="148" height="99" rx="13"/>
      <rect class="si-main-module" x="118" y="48" width="148" height="99" rx="13"/>
      <path class="si-window-divider" d="M119 74h146"/>
      <rect class="si-steel-fill" x="131" y="60" width="28" height="3" rx="1.5"/>
      <circle class="si-accent-fill" cx="251" cy="61" r="3"/>
      <rect class="si-module-inset" x="131" y="86" width="46" height="46" rx="8"/>
      <path class="si-accent-stroke" d="m142 103 12-7 12 7v14l-12 7-12-7zM142 103l12 7 12-7M154 110v14"/>
      <path class="si-detail" d="M190 93h43M190 102h58M190 111h34"/>
      <rect class="si-accent-fill si-soft-fill" x="190" y="121" width="31" height="10" rx="4"/>
      <rect class="si-steel-fill si-soft-fill" x="227" y="121" width="20" height="10" rx="4"/>
    </g>`,
  studio: `
    <g class="si-routes"><path d="M180 72v17M110 129l42-19M250 129l-42-19M180 131v29"/></g>
    <g class="si-collaboration-signals"><path d="M180 72v17M110 129l42-19M250 129l-42-19M180 131v29"/></g>
    <g class="si-chip-pins"><path d="M164 81v9M180 81v9M196 81v9M164 130v9M180 130v9M196 130v9M151 96h-9M151 110h-9M151 124h-9M209 96h9M209 110h9M209 124h9"/></g>
    <rect class="si-main-module" x="151" y="89" width="58" height="42" rx="10"/>
    <path class="si-accent-stroke" d="m172 101-7 9 7 9M188 101l7 9-7 9M183 100l-6 20"/>
    <g class="si-person si-person-one"><circle class="si-node-halo" cx="180" cy="48" r="30"/><circle class="si-node" cx="180" cy="48" r="24"/><circle class="si-person-head" cx="180" cy="42" r="6"/><path class="si-person-shoulders" d="M168 59c0-11 24-11 24 0"/></g>
    <g class="si-person si-person-two"><circle class="si-node-halo" cx="87" cy="140" r="30"/><circle class="si-node" cx="87" cy="140" r="24"/><circle class="si-person-head" cx="87" cy="134" r="6"/><path class="si-person-shoulders" d="M75 151c0-11 24-11 24 0"/></g>
    <g class="si-person si-person-three"><circle class="si-node-halo" cx="273" cy="140" r="30"/><circle class="si-node" cx="273" cy="140" r="24"/><circle class="si-person-head" cx="273" cy="134" r="6"/><path class="si-person-shoulders" d="M261 151c0-11 24-11 24 0"/></g>
    <circle class="si-module-inset" cx="180" cy="169" r="10"/>
    <path class="si-accent-stroke" d="m176 169 3 3 5-6"/>`,
};

export function stationIcon(kind = 'workshop') {
  const selected = Object.hasOwn(artwork, kind) ? kind : 'workshop';
  return `<div class="station-icon-art station-icon-art--${selected}" aria-hidden="true"><svg viewBox="0 0 360 216" fill="none" focusable="false" aria-hidden="true">${frame}${artwork[selected]}</svg></div>`;
}
