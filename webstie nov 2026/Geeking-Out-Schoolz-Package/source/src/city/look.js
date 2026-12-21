import * as THREE from 'three';

/**
 * The picture's grade and its air. Both replace three.js shader chunks, so this module has
 * to run before the first material compiles (walk-scene.js calls installLook() first).
 *
 * Grade: a filmic curve with a soft shoulder, then a split tone — warm highlights, cool
 * shadows — instead of the stock ACES curve, which crushed the brick and the interiors.
 * Air: distance haze that thins with height and glows toward the sun, instead of a flat
 * linear fog. THREE.Fog only carries a color and two numbers, so `near` holds the sun's
 * compass angle (radians) and `far` the distance at which haze takes over.
 */
let installed = false;
export function installLook() {
  if (installed) return; installed = true;
  const C = THREE.ShaderChunk;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(
    /vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,
    /* glsl */`
    vec3 studioCurve( vec3 x ) { // Hable's shape, tuned for a longer toe and a softer shoulder
      const float A = .24, B = .27, C2 = .12, D = .22, E = .012, F = .30;
      return ( ( x * ( A * x + C2 * B ) + D * E ) / ( x * ( A * x + B ) + D * F ) ) - E / F;
    }
    vec3 CustomToneMapping( vec3 color ) {
      color = max( color * toneMappingExposure, vec3( 0. ) );
      float peak = max( color.r, max( color.g, color.b ) );
      color = mix( color, vec3( peak ), smoothstep( 3., 16., peak ) * .55 ); // bright color rolls toward white
      vec3 perChannel = studioCurve( color * 2.15 ) / studioCurve( vec3( 9.5 ) );
      peak = max( color.r, max( color.g, max( color.b, 1e-4 ) ) ); vec3 hueKept = color / peak * studioCurve( vec3( peak * 2.15 ) ) / studioCurve( vec3( 9.5 ) );
      color = mix( perChannel, hueKept, .6 * ( 1. - smoothstep( 1.5, 8., peak ) ) ); // a filmic curve alone turns orange to yellow
      color = clamp( color, 0., 1. ); color = mix( color, color * color * ( 3. - 2. * color ), .34 );
      float luma = dot( color, vec3( .2126, .7152, .0722 ) );
      color = mix( vec3( luma ), color, 1.12 );
      vec3 shadows = vec3( .975, 1., 1.045 ), highlights = vec3( 1.035, 1.005, .95 );
      color *= mix( shadows, highlights, smoothstep( .08, .72, luma ) );
      return clamp( color, 0., 1. );
    }`);
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogRay = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying vec3 vFogRay; uniform float fogNear; uniform float fogFar;\n#endif';
  C.fog_fragment = /* glsl */`#ifdef USE_FOG
    float hazeDistance = length( vFogRay ); vec3 hazeRay = vFogRay / max( hazeDistance, .001 );
    float haze = 1. - exp( - pow( hazeDistance / fogFar, 1.5 ) );
    haze *= mix( 1., .5, clamp( hazeRay.y * 2.4, 0., 1. ) );
    float towardSun = pow( max( dot( normalize( hazeRay.xz + 1e-4 ), vec2( cos( fogNear ), sin( fogNear ) ) ), 0. ), 5. );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * mix( vec3( 1. ), vec3( 1.32, 1.08, .8 ), towardSun ), haze );
  #endif`;
}

/** The photographed sky: a dome sampling a range-compressed panorama (scripts/city-assets). */
export function createSky() {
  const blank = new THREE.DataTexture(new Uint8Array([120, 150, 190, 255]), 1, 1); blank.needsUpdate = true;
  const uniforms = {
    map: { value: blank }, gain: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, turn: { value: 0 },
    haze: { value: new THREE.Color('#cfd6da') }, hazeHeight: { value: .16 },
    sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color(0, 0, 0) }, stars: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 ray; void main(){ ray = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform float gain, turn, hazeHeight, stars; uniform vec3 haze, sun, glow, tint; varying vec3 ray;
      float hash( vec3 p ){ p = fract( p * .3183 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      void main(){
        vec3 d = normalize( ray );
        float u = atan( d.z, d.x ) / 6.2831853 + turn, v = acos( clamp( d.y, -1., 1. ) ) / 3.14159265;
        // The seam would otherwise pick the smallest mip: sample with the derivative of the unwrapped angle.
        vec2 at = vec2( u, 1. - min( v / .5298, .995 ) );
        vec2 dx = dFdx( at ), dy = dFdy( at ); dx.x -= floor( dx.x + .5 ); dy.x -= floor( dy.x + .5 );
        vec3 c = textureGrad( map, at, dx, dy ).rgb; c = min( c + ( hash( d * 9173. ) - .5 ) / 255., vec3( .995 ) ); c = c * c / ( 1. - c * c ) * gain * tint; // stored as sqrt( c / ( 1 + c ) )
        if( stars > 0. ){ vec3 cell = floor( d * 190. ); float s = step( .9972, hash( cell ) ); c += s * stars * smoothstep( .1, .5, d.y ) * hash( cell + 3. ); }
        c = mix( haze, c, smoothstep( -.02, hazeHeight, d.y ) );
        float near = max( dot( d, normalize( sun ) ), 0. );
        c += glow * ( pow( near, 900. ) * 26. + pow( near, 60. ) * .55 + pow( near, 7. ) * .16 );
        gl_FragColor = vec4( c, 1. );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material);
  mesh.name = 'Sky'; mesh.frustumCulled = false; mesh.renderOrder = -10;
  mesh.onBeforeRender = (_r, _s, camera) => { mesh.position.setFromMatrixPosition(camera.matrixWorld); mesh.scale.setScalar(camera.far * .5 || 50); mesh.updateMatrixWorld(); };
  return { mesh, uniforms };
}

// ── Light ───────────────────────────────────────────────────────────────────
// Day is a late, low sun from down the street; dark is the blue hour, when the street
// lamps, windows and signs carry the picture.
export const LIGHTING = {
  day: {
    sky: 'sky-day', skyGain: 2.3, skyTint: [1.08, 1, .92], skyTurn: .0, haze: '#d3dfe6', hazeHeight: .26, stars: 0,
    sun: [-.74, .60, .36], sunColor: '#ffdfb0', sunIntensity: 7.2, glow: [1.9, 1.5, 1.0],
    fog: '#c6d6e0', fogReach: 205, exposure: 1.22, environment: 1.0, interior: 1.05, night: 0, bloom: .16,
  },
  dark: {
    sky: 'sky-dusk', skyGain: .40, skyTint: [.62, .72, 1.22], skyTurn: .0, haze: '#5b5470', hazeHeight: .3, stars: 0,
    sun: [-.45, .62, .64], sunColor: '#8ea4e6', sunIntensity: .55, glow: [0, 0, 0],
    fog: '#3a3d58', fogReach: 150, exposure: 1.12, environment: 1.1, interior: 1.2, night: 1, bloom: .42,
  },
};
