// La même lumière, moins de calcul par point (24/12, « l'aventure plus fluide »).
//
// Au téléphone de Jérémie, peindre les points prend un tiers de chaque image, et presque chaque point refait le même calcul de
// lumière. Le programme de three.js y fait du travail dont le résultat est zéro, ou deux fois le même. Ici, quatre retouches
// à son texte, qui donnent le même résultat :
//   - ombres simples : 17 lectures de la carte des ombres, qui ne tombent que sur 9 cases différentes : 9 lectures, avec leur poids ;
//   - une face qui tourne le dos au soleil ne reçoit rien de lui : son ombre n'est pas cherchée ;
//   - une lumière qui n'apporte rien à ce point (éteinte, trop loin, dans l'ombre) : son reflet n'est pas calculé ;
//   - les reflets d'une image d'ambiance (`environment`) : aucune page n'en a ; ils étaient calculés, puis multipliés par zéro.
// À appeler avant de créer le moteur de rendu (src/rendu.ts). Une version de three.js dont le texte a changé garde le sien, et
// src/lumiere-legere.test.ts le dit. `#lumiere=non` dans l'adresse l'éteint (pour comparer).
import { ShaderChunk } from 'three'

const DEBUT_PCF = '#if defined( SHADOWMAP_TYPE_PCF )', FIN_PCF = '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'
/** Les 17 points de three.js : la case du milieu et ses 8 voisines (à un pas), et 8 à un demi-pas, qui tombent dans l'une d'elles
 *  selon la place du point dans sa case (`g`, `d` : à gauche ou à droite, en bas ou en haut). */
const NEUF = `${DEBUT_PCF}

			vec2 enCases = shadowCoord.xy * shadowMapSize;
			vec2 dedans = fract( enCases );
			ivec2 milieu = ivec2( floor( enCases ) );
			ivec2 derniere = ivec2( shadowMapSize ) - 1;
			vec2 d = step( 0.5, dedans );
			vec2 g = 1.0 - d;
			#define CASE( i, j ) lirePose( shadowMap, clamp( milieu + ivec2( i, j ), ivec2( 0 ), derniere ), shadowCoord.z )

			shadow = (
				CASE( 0, 0 ) * 4.0 +
				CASE( - 1, 0 ) * ( 1.0 + 2.0 * g.x ) +
				CASE( 1, 0 ) * ( 1.0 + 2.0 * d.x ) +
				CASE( 0, - 1 ) * ( 1.0 + 2.0 * g.y ) +
				CASE( 0, 1 ) * ( 1.0 + 2.0 * d.y ) +
				CASE( - 1, - 1 ) * ( 1.0 + g.x * g.y ) +
				CASE( 1, - 1 ) * ( 1.0 + d.x * g.y ) +
				CASE( - 1, 1 ) * ( 1.0 + g.x * d.y ) +
				CASE( 1, 1 ) * ( 1.0 + d.x * d.y )
			) * ( 1.0 / 17.0 );

		`
const LIRE = `float lirePose( sampler2D depths, ivec2 ou, float compare ) {

		float depth = unpackRGBAToDepth( texelFetch( depths, ou, 0 ) );

		#ifdef USE_REVERSED_DEPTH_BUFFER

			return step( depth, compare );

		#else

			return step( compare, depth );

		#endif

	}

	float getShadow(`

/** Les textes de three.js, retouchés ; `null` : l'un d'eux n'est plus celui qu'on connaît. */
export function retouches(c: Record<string, string>): Record<string, string> | null {
  let connu = true
  const changer = (texte: string, de: string, vers: string): string => { if (texte.split(de).length !== 2) { connu = false; return texte } return texte.replace(de, () => vers) }
  let ombre = c.shadowmap_pars_fragment
  const a = ombre.indexOf(DEBUT_PCF), b = ombre.indexOf(FIN_PCF)
  if (a < 0 || b < a || ombre.slice(a, b).split('texture2DCompare').length !== 18) return null
  ombre = ombre.slice(0, a) + NEUF + ombre.slice(b)
  ombre = changer(ombre, 'float getShadow(', LIRE)
  const debut = changer(c.lights_fragment_begin, 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', `#if ( defined( STANDARD ) || defined( LAMBERT ) ) && ! defined( USE_CLEARCOAT )
		directLight.visible = dot( geometryNormal, directLight.direction ) > 0.0;
		#endif
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]`)
  const fin = changer(c.lights_fragment_end, '#if defined( RE_IndirectSpecular )', '#if defined( RE_IndirectSpecular ) && ( defined( USE_ENVMAP ) || defined( USE_CLEARCOAT ) || defined( USE_SHEEN ) )')
  const reflet = 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );'
  const diffus = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'
  const physique = changer(changer(c.lights_physical_pars_fragment, reflet, `if ( irradiance != vec3( 0.0 ) ) {\n\t${reflet}`), diffus, `${diffus}\n\t}`)
  return connu ? { shadowmap_pars_fragment: ombre, lights_fragment_begin: debut, lights_fragment_end: fin, lights_physical_pars_fragment: physique } : null
}

let faite = false
export function allegerLumiere(): void {
  if (faite || new URLSearchParams(location.hash.slice(1)).get('lumiere') === 'non') return
  faite = true
  const r = retouches(ShaderChunk as unknown as Record<string, string>)
  if (!r) return
  const avant = Object.fromEntries(Object.keys(r).map((k) => [k, (ShaderChunk as unknown as Record<string, string>)[k]]))
  Object.assign(ShaderChunk, r)
  // Pour la page de mesure (outils/mesure-telephone.js) : comparer les deux sur l'appareil même.
  ;(window as unknown as { lumiereLegere: (oui: boolean) => void }).lumiereLegere = (oui) => { Object.assign(ShaderChunk, oui ? r : avant) }
}
