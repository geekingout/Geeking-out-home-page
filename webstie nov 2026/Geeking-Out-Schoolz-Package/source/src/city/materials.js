import * as THREE from 'three';

/**
 * City surfaces. Every scanned surface is mapped in meters (the batcher writes world-space
 * UVs from `tile`), so brick is brick-sized on every wall. Building color comes from vertex
 * color, which lets one material — one draw call — cover many buildings.
 *
 * A small shader addition breaks up what gives tiled textures away: slow noise in the color
 * and roughness, street grime rising from the pavement, and, after dark, a rain-wet road.
 */
export const shared = { night: { value: 0 }, wet: { value: 0 }, mirror: { value: null }, mirrorOn: { value: 0 }, screen: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, camera: { value: new THREE.Vector3() } };

const NOISE = /* glsl */`
  float cityHash( vec2 p ){ p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
  float cityNoise( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
    return mix( mix( cityHash( i ), cityHash( i + vec2( 1., 0. ) ), f.x ), mix( cityHash( i + vec2( 0., 1. ) ), cityHash( i + vec2( 1., 1. ) ), f.x ), f.y ); }
  float cityFbm( vec2 p ){ return cityNoise( p ) * .55 + cityNoise( p * 2.13 + 7. ) * .3 + cityNoise( p * 4.7 + 3. ) * .15; }`;

export function weather(material, { macro = .22, grime = 0, ground = false, road = false } = {}) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { cityWet: shared.wet, cityMirror: shared.mirror, cityMirrorOn: shared.mirrorOn, cityScreen: shared.screen, cityMacroBy: { value: macro * 2 }, cityGrimeBy: { value: grime }, cityRoad: { value: road ? 1 : 0 } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCityPosition; varying vec3 vCityNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 cityPosition = vec4( transformed, 1. ); vec3 cityNormal = objectNormal;
        #ifdef USE_INSTANCING
          cityPosition = instanceMatrix * cityPosition; cityNormal = mat3( instanceMatrix ) * cityNormal;
        #endif
        vCityPosition = ( modelMatrix * cityPosition ).xyz; vCityNormal = mat3( modelMatrix ) * cityNormal; }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCityPosition; varying vec3 vCityNormal; uniform float cityWet, cityMirrorOn; uniform sampler2D cityMirror; uniform vec2 cityScreen; uniform float cityMacroBy, cityGrimeBy, cityRoad; float cityPuddle = 0.;${NOISE}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 cityN = abs( normalize( vCityNormal ) );
        vec2 cityUv = cityN.y > .6 ? vCityPosition.xz : cityN.x > .6 ? vCityPosition.zy : vCityPosition.xy;
        float cityMacro = cityFbm( cityUv * .21 );
        diffuseColor.rgb *= 1. + ( cityMacro - .5 ) * cityMacroBy;
        ${ground ? '' : `if( cityGrimeBy > 0. ){ float cityGrime = ( 1. - smoothstep( 0., 1.5 + cityMacro * 1.6, vCityPosition.y ) ) * cityGrimeBy;
        float cityStreak = smoothstep( .55, .95, cityNoise( vec2( cityUv.x * 3.1, cityUv.y * .16 ) ) ) * .16;
        diffuseColor.rgb *= 1. - cityGrime * .55 - cityStreak; }`}
        ${ground ? `if( cityRoad < .5 ){ // Five-foot flags, each cast a slightly different gray, with tooled joints.
        vec2 flag = vCityPosition.xz / 1.52; vec2 flagId = floor( flag ); vec2 flagEdge = abs( fract( flag ) - .5 );
        float joint = 1. - smoothstep( .0, .008, .5 - max( flagEdge.x, flagEdge.y ) );
        diffuseColor.rgb *= ( .9 + cityHash( flagId ) * .2 ) * ( 1. - joint * .55 );
        float gum = smoothstep( .975, .985, cityNoise( vCityPosition.xz * 5.3 ) ); diffuseColor.rgb *= 1. - gum * .4; } else { // Tire-polished lanes, tar patches and oil down the middle of each lane.
        float patchwork = smoothstep( .60, .63, cityNoise( floor( vCityPosition.xz * vec2( .19, .43 ) ) * 1.7 ) );
        diffuseColor.rgb *= 1. - patchwork * .20; diffuseColor.rgb *= 1. + ( cityNoise( vCityPosition.xz * vec2( .05, 1.3 ) ) - .5 ) * .22; }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor * ( 1. + ( cityMacro - .5 ) * .35 ), .04, 1. );
        ${ground ? `cityPuddle = smoothstep( mix( .60, .50, cityRoad ), mix( .72, .66, cityRoad ), cityFbm( vCityPosition.xz * .33 + 11. ) ) * cityWet * step( .6, cityN.y );
        float cityDamp = cityWet * mix( .42, .62, cityRoad ) * step( .6, cityN.y );
        diffuseColor.rgb *= 1. - max( cityDamp * .55, cityPuddle * .6 );
        roughnessFactor = mix( mix( roughnessFactor, mix( .46, .34, cityRoad ), cityDamp ), .11, cityPuddle );` : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${ground ? 'normal = normalize( mix( normal, nonPerturbedNormal, cityPuddle * .94 ) );' : ''}`)
      .replace('#include <opaque_fragment>', `${ground ? /* glsl */`
        if( cityMirrorOn > .5 && cityWet > .01 && cityN.y > .6 ){
          vec3 cityView = normalize( vViewPosition ); float cityFresnel = .035 + .965 * pow( 1. - clamp( dot( normalize( normal ), cityView ), 0., 1. ), 4.2 );
          vec2 citySpot = gl_FragCoord.xy / cityScreen; vec3 cityTilt = normalize( normal ) - normalize( nonPerturbedNormal );
          citySpot += vec2( cityTilt.x * .10, cityTilt.y * .22 );
          vec3 cityGleam = textureLod( cityMirror, vec2( 1. - citySpot.x, citySpot.y ), mix( 4.4, .3, cityPuddle ) ).rgb;
          float cityHold = mix( mix( .34, .62, cityRoad ), 1., cityPuddle ) * cityWet;
          outgoingLight = mix( outgoingLight, outgoingLight * ( 1. - cityFresnel ) + cityGleam * cityFresnel, cityHold );
        }` : ''}
        #include <opaque_fragment>`);
    if (ground) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nvec3 nonPerturbedNormalCity = normal;').replaceAll(/nonPerturbedNormal(?!City)/g, 'nonPerturbedNormalCity');
  };
  material.customProgramCacheKey = () => `city-${ground}`;
  return material;
}

const SURFACES = {
  asphalt: { scan: 'asphalt_02', tile: 3.4, color: '#a9a8a6', fallback: '#4b4b4c', normal: 1.1, weather: { ground: true, road: true, macro: .2 } },
  sidewalk: { scan: 'asphalt_04', tile: 2.6, color: '#c9c4ba', fallback: '#9c988f', normal: .7, weather: { ground: true, macro: .16 } },
  curb: { scan: 'asphalt_04', tile: 1.7, color: '#a9a7a2', fallback: '#8b8984', normal: .8, weather: { macro: .3 } },
  brickRed: { scan: 'red_brick', tile: 1.75, fallback: '#8d4a35', normal: 1, weather: { grime: .8, macro: .24 } },
  brickDark: { scan: 'red_brick_03', tile: 1.5, fallback: '#5f3c35', normal: 1, weather: { grime: .8, macro: .24 } },
  brickTan: { scan: 'brick_wall_003', tile: 2.5, fallback: '#a08871', normal: .9, weather: { grime: .9, macro: .2 } },
  brickBrown: { scan: 'factory_brick', tile: 2.1, fallback: '#77553f', normal: .95, weather: { grime: .8, macro: .24 } },
  brickPale: { scan: 'white_sandstone_blocks_02', tile: 2.3, fallback: '#b3a798', normal: .75, weather: { grime: 1, macro: .2 } },
  stone: { scan: 'painted_plaster_wall', tile: 2.2, fallback: '#b9afa0', normal: .8, weather: { grime: 1, macro: .26 } },
  granite: { scan: 'granite_tile', tile: 1.6, fallback: '#55565a', normal: .6, weather: { macro: .14 } },
};
export const WALLS = { limestone: 'stone', brownstone: 'stone' };

/** A one-pixel texture: keeps a material's slot filled until its real picture arrives. */
export function standIn(r, g, b, a = 255) { const t = new THREE.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; }

export function createMaterials({ low = false } = {}) {
  const list = {};
  for (const [name, spec] of Object.entries(SURFACES)) {
    const material = new THREE.MeshStandardMaterial({ color: spec.fallback, roughness: .9, vertexColors: true });
    material.name = `City_${name}`; material.userData.tile = spec.tile; material.userData.scan = spec;
    list[name] = weather(material, spec.weather);
  }
  const plain = (name, color, roughness, metalness = 0, extra = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, ...extra }); m.name = `City_${name}`; list[name] = m; return m; };
  weather(plain('paint', '#ffffff', .42, .05), { macro: .12, grime: .25 }); // painted wood and metal, colored per piece
  weather(plain('iron', '#2b2c2f', .5, .65), { macro: .2 });
  weather(plain('steel', '#a3a5a8', .34, .85), { macro: .12 });
  weather(plain('cloth', '#ffffff', .92), { macro: .12 });
  plain('gloss', '#ffffff', .22, .1);
  plain('rubber', '#1b1b1d', .82);
  weather(plain('tar', '#5a5751', .95), { macro: .35 });
  list.subwayGlobe = new THREE.MeshStandardMaterial({ color: '#2f8f5b', emissive: '#4be08b', emissiveIntensity: .2, roughness: .25 }); list.subwayGlobe.name = 'City_subwayGlobe';
  list.lampGlow = new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffd79a', emissiveIntensity: .7, roughness: .5 });
  list.shopGlass = new THREE.MeshPhysicalMaterial({ color: '#dfe6e8', transparent: true, opacity: .12, roughness: .03, metalness: 0, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide });
  list.lampGlow.name = 'City_lampGlow'; list.shopGlass.name = 'City_shopGlass';

  const loader = new THREE.TextureLoader(), size = low ? '-512' : '';
  // Scans arrive after the first picture; until then each surface shows its average color. One-pixel
  // stand-ins hold every texture slot from the start, so the scans swap in without a new shader.
  for (const [name, spec] of Object.entries(SURFACES)) { const material = list[name]; if (!material || !spec) continue; material.map = standIn(255, 255, 255); material.normalMap = standIn(128, 128, 255); material.roughnessMap = material.aoMap = standIn(255, 230, 0); material.roughness = 1; material.aoMapIntensity = .8; }
  const ready = Promise.all(Object.keys(SURFACES).map(async name => {
    const material = list[name], spec = SURFACES[name];
    const [map, normalMap, arm] = await Promise.all(['color', 'normal', 'arm'].map(channel => loader.loadAsync(`/city/surfaces/${spec.scan}-${channel}${size}.webp`)));
    map.colorSpace = THREE.SRGBColorSpace;
    for (const texture of [map, normalMap, arm]) { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = low ? 4 : 12; }
    material.color.set(spec.color || '#ffffff'); material.map = map; material.normalMap = normalMap; material.normalScale.setScalar(spec.normal);
    material.roughnessMap = arm; material.roughness = 1; material.aoMap = arm;
  }));
  return { M: list, ready };
}

// ── Windows with rooms behind them ──────────────────────────────────────────
/**
 * One pane of glass with a room traced behind it: the shader follows the view ray into a
 * box (walls, floor, ceiling, a picture, a lamp, curtains or blinds at the glass) and picks
 * the room from the window's own position. No geometry, no textures — a street of lived-in
 * windows for the price of flat ones. `shop` swaps the room for lit shelves.
 */
export function roomGlass({ shop = false, muntins = false } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ color: '#0b0d10', roughness: .045, metalness: 0, ior: 1.52, envMapIntensity: 1.35, specularIntensity: 1 });
  material.name = shop ? 'City_shopRoom' : 'City_room';
  material.onBeforeCompile = shader => {
    shader.uniforms.cityNight = shared.night;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 roomSize; attribute vec4 roomSeed; varying vec3 vRoomAt; varying vec3 vRoomRay; varying vec3 vRoomSize; varying vec4 vRoomSeed; varying vec2 vPane;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { mat4 paneMatrix = modelMatrix * instanceMatrix; vec3 across = normalize( paneMatrix[ 0 ].xyz ), up = vec3( 0., 1., 0. ), out3 = normalize( paneMatrix[ 2 ].xyz );
        vec3 at = ( paneMatrix * vec4( transformed, 1. ) ).xyz; vec3 ray = at - cameraPosition;
        vPane = uv; vRoomSize = roomSize; vRoomSeed = roomSeed;
        vec2 paneSize = vec2( length( paneMatrix[ 0 ].xyz ), length( paneMatrix[ 1 ].xyz ) );
        vRoomAt = vec3( ( uv.x - .5 ) * paneSize.x, uv.y * paneSize.y, 0. );
        vRoomRay = vec3( dot( ray, across ), dot( ray, up ), - dot( ray, out3 ) ); }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        uniform float cityNight; varying vec3 vRoomAt; varying vec3 vRoomRay; varying vec3 vRoomSize; varying vec4 vRoomSeed; varying vec2 vPane;${NOISE}
        vec3 roomHue( float h ){ // book spines, jars and boxes: earthy, with the odd bright one
          h = fract( h ) * 7.; vec3 c = h < 1. ? vec3( .62, .18, .12 ) : h < 2. ? vec3( .78, .52, .18 ) : h < 3. ? vec3( .20, .33, .27 ) : h < 4. ? vec3( .84, .76, .60 ) : h < 5. ? vec3( .17, .26, .38 ) : h < 6. ? vec3( .45, .27, .17 ) : vec3( .72, .69, .62 ); return c; }
        vec3 traceRoom( out float curtain ){
          vec3 size = vRoomSize, ray = normalize( vRoomRay ); vec4 seed = vRoomSeed;
          vec3 p = vRoomAt; p.x += ( seed.y - .5 ) * ( size.x * .35 ); p.y += ${shop ? '.12' : '.85'};
          vec3 low3 = vec3( - size.x * .5, 0., 0. ), high = vec3( size.x * .5, size.y, size.z );
          vec3 t3 = max( ( low3 - p ) / ray, ( high - p ) / ray ); float t = min( t3.x, min( t3.y, t3.z ) ); vec3 hit = p + ray * t;
          vec3 wall = mix( vec3( .74, .68, .58 ), roomHue( seed.x ) * .5 + .32, .38 ); vec3 color = wall;
          float depth = hit.z / size.z;
          ${shop ? `
          vec3 hue = roomHue( seed.x );
          if( t == t3.y ){ color = ray.y < 0. ? mix( vec3( .32, .24, .17 ), vec3( .5 ), step( .5, fract( ( floor( hit.x * 1.6 ) + floor( hit.z * 1.6 ) ) * .5 ) ) * seed.w ) : vec3( .62 );
            if( ray.y > 0. ){ vec2 lampAt = abs( fract( vec2( hit.x * .55 + .5, hit.z * .4 ) ) - .5 ); color += vec3( 1., .9, .72 ) * 5. * ( 1. - smoothstep( .05, .12, max( lampAt.x * .35, lampAt.y * 1.4 ) ) ); } }
          else { // shelves of goods on the walls
            vec2 s = t == t3.z ? hit.xy : hit.zy; float kind = floor( fract( seed.x * 5.7 + .13 ) * 4. ), wide = kind < 1. ? .09 : kind < 2. ? .2 : kind < 3. ? .34 : .15; float row = floor( s.y / .42 ), item = floor( s.x / wide + cityHash( vec2( row, seed.z * 9. ) ) );
            float shelf = step( .06, fract( s.y / .42 ) ), tall = .45 + .5 * cityHash( vec2( item, row + seed.z * 31. ) );
            vec3 goods = mix( roomHue( cityHash( vec2( item * 1.7, row ) ) * .5 + seed.x ), vec3( .9, .85, .75 ), .32 ) * ( .45 + .5 * cityHash( vec2( item, row * 3. ) ) );
            color = mix( wall * .55, goods, shelf * step( fract( s.y / .42 ), tall ) * step( kind < 1. ? .08 : .22, fract( s.x / wide + cityHash( vec2( row, seed.z * 9. ) ) ) ) * step( s.y, 2.0 ) * step( .12, cityHash( vec2( item * 3.1, row + seed.z ) ) ) );
            // some shops have a lit menu board or pictures rather than stock to the ceiling
            if( kind > 1.5 && s.y > 1.25 ){ vec2 b = vec2( fract( s.x / 1.5 ), ( s.y - 1.25 ) / 1.15 ); float board = step( .06, b.x ) * step( b.x, .94 ) * step( .1, b.y ) * step( b.y, .9 ); vec3 ink = kind > 2.5 ? vec3( .07, .075, .08 ) : roomHue( floor( s.x / 1.5 ) * .31 + seed.x ) * .8; float writing = step( .5, fract( b.y * 7. ) ) * step( .14, b.x ) * step( b.x, .3 + .5 * cityHash( vec2( floor( b.y * 7. ), floor( s.x / 1.5 ) ) ) ) * step( 2.5, kind ); color = mix( wall * .5, mix( ink, vec3( .85, .8, .68 ), writing ), board ); }
            color = mix( vec3( .23, .16, .11 ), color, max( shelf, step( 1.5, kind ) * step( 1.25, s.y ) ) ); }
          // a counter and stools across the middle of the shop
          float plane = ( size.z * .45 - p.z ) / ray.z; vec3 mid = p + ray * plane;
          if( plane > 0. && plane < t && mid.y < 1.02 + .3 * step( .8, cityHash( vec2( floor( mid.x * 2.6 ), seed.z ) ) ) && abs( mid.x - seed.y ) < size.x * .33 ){ color = mix( vec3( .36, .24, .15 ), hue * .5 + .2, seed.w * .6 ) * ( mid.y > .97 ? 1.5 : 1. ); depth = .45; }
          color *= mix( 1.15, .62, depth ); curtain = 0.;
          return color;` : `
          if( t == t3.y ) color = ray.y < 0. ? vec3( .30, .20, .13 ) * ( .8 + .3 * step( .5, fract( hit.x * 3. ) ) ) : vec3( .8, .78, .74 );
          else if( t == t3.z ){
            vec2 q = hit.xy - vec2( ( seed.z - .5 ) * size.x * .5, 1.65 );
            float frame = step( max( abs( q.x ) / .55, abs( q.y ) / .4 ), 1. ); vec3 art = mix( roomHue( seed.w + floor( q.x * 5. ) * .13 ), vec3( .92, .88, .8 ), .35 );
            color = mix( color, art * .8, frame );
            color = mix( color, vec3( .16, .11, .08 ), step( hit.y, .95 + .5 * step( .5, seed.w ) ) * step( abs( hit.x + ( seed.w - .5 ) * size.x * .6 ), .7 ) ); }
          color *= mix( 1., .5, depth ) * mix( .55, 1., smoothstep( 0., 1., hit.y ) );
          // a hanging lamp, and a plant or chair-back standing between the glass and the wall
          float plane = ( size.z * .42 - p.z ) / ray.z; vec3 mid = p + ray * plane; vec2 lamp = mid.xy - vec2( ( seed.x - .5 ) * 1.1, 2.15 );
          float glow = exp( - dot( lamp, lamp ) * 9. );
          if( plane < t ){ color = mix( color, vec3( .95, .8, .55 ) * ( .7 + cityNight * 3. ), step( length( lamp * vec2( 1., 1.6 ) ), .24 ) ); vec2 leaf = mid.xy - vec2( ( seed.w - .5 ) * 1.6, .8 );
            color = mix( color, vec3( .05, .075, .04 ), step( length( leaf * vec2( 1.5, 1. ) ) + cityNoise( mid.xy * 11. ) * .3, .62 ) * step( .45, seed.y ) ); }
          color += vec3( 1., .72, .4 ) * glow * cityNight * .8;
          // blinds from the top, or curtains drawn to the sides
          float drop = seed.z * .75, folds = .75 + .25 * sin( vPane.x * 95. );
          float blind = step( 1. - drop, vPane.y ) * step( .42, seed.w ), drape = step( .5 - abs( vPane.x - .5 ), .06 + seed.y * .15 ) * step( seed.w, .62 );
          curtain = max( blind, drape );
          vec3 clothColor = mix( vec3( .86, .82, .74 ), roomHue( seed.x + .2 ), .14 );
          return mix( color, clothColor * ( blind > .5 ? .82 + .18 * step( .25, fract( vPane.y * 34. ) ) : folds ), curtain );`}
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float roomCurtain; vec3 room = traceRoom( roomCurtain ); float litBy = vRoomSeed.w;
        ${shop ? 'totalEmissiveRadiance += room * mix( vec3( .40, .38, .34 ), vec3( .95, .76, .54 ), cityNight );'
    : `float lit = step( fract( vRoomSeed.x * 7.31 + vRoomSeed.z ), .46 );
        vec3 lampTint = mix( vec3( 1., .66, .34 ), vec3( .95, .86, .72 ), step( .72, vRoomSeed.y ) );
        vec3 daylight = room * ( .10 + roomCurtain * .30 ), evening = room * mix( vec3( .012, .015, .026 ), lampTint * ( .75 + .55 * vRoomSeed.z ), lit );
        totalEmissiveRadiance += mix( daylight, evening, cityNight );`}
        ${muntins ? `// far buildings: the frame and bars are painted on
        vec2 bar = abs( vPane - vec2( .5, .54 ) ); float frameBar = max( step( .455, abs( vPane.x - .5 ) ), max( step( .465, abs( vPane.y - .5 ) ), max( step( bar.x, .022 ), step( bar.y, .016 ) ) ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .42, .40, .37 ), frameBar ); totalEmissiveRadiance *= 1. - frameBar;` : ''}`);
  };
  material.customProgramCacheKey = () => `room-${shop}-${muntins}`;
  return material;
}
