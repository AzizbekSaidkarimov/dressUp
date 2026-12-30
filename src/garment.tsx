import { Image, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { Garment, Kind, kinds } from './data';
import { c } from './theme';

const edge = { stroke: '#1B1130', strokeOpacity: 0.22, strokeWidth: 1, strokeLinejoin: 'round' as const };
const seam = { stroke: '#1B1130', strokeOpacity: 0.28, strokeWidth: 1.3, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const shade = { fill: '#1B1130', fillOpacity: 0.12 };

function Shape({ kind, color }: { kind: Kind; color: string }) {
  const b = { fill: color, ...edge };
  switch (kind) {
    case 'futbolka': return <G><Path {...b} d="M36 16 L14 26 L7 46 L22 51 L26 43 V88 H74 V43 L78 51 L93 46 L86 26 L64 16 C61 26 39 26 36 16Z" /><Path {...seam} d="M33 18 C38 32 62 32 67 18" /></G>;
    case 'koylak': return <G><Path {...b} d="M38 12 L18 20 L8 74 L20 77 L27 42 V90 H73 V42 L80 77 L92 74 L82 20 L62 12 L50 22Z" /><Path {...shade} d="M38 12 L34 24 L43 31 L50 22 L57 31 L66 24 L62 12 L50 22Z" /><Path {...seam} d="M50 24 V89 M58 44 H67 V54 H58Z M10 68 L21 70 M90 68 L79 70" />{[36, 50, 64, 78].map(y => <Circle key={y} cx="50" cy={y} r="1.5" fill="#1B1130" fillOpacity=".55" />)}</G>;
    case 'sviter': return <G><Path {...b} d="M37 14 L18 22 L7 78 L20 82 L27 48 V88 H73 V48 L80 82 L93 78 L82 22 L63 14 C58 22 42 22 37 14Z" /><Path {...shade} d="M37 14 C42 22 58 22 63 14 L66 17 C59 29 41 29 34 17Z M27 81 H73 V88 H27Z M8.500 71 L21.500 75 L20 82 L7 78Z M91.500 71 L78.500 75 L80 82 L93 78Z" /><Path {...seam} d="M40 34 L45 41 L40 48 L45 55 L40 62 L45 69 L40 76 M60 34 L55 41 L60 48 L55 55 L60 62 L55 69 L60 76" /></G>;
    case 'kurtka': return <G><Path {...b} d="M36 14 C24 16 17 21 15 32 L7 76 Q13 82 21 79 L26 50 V86 Q50 92 74 86 V50 L79 79 Q87 82 93 76 L85 32 C83 21 76 16 64 14 Q50 8 36 14Z" /><Path {...shade} d="M36 14 Q50 8 64 14 L62 25 Q50 30 38 25Z" /><Path {...seam} d="M50 28 V89 M26 41 Q38 45 50 41 Q62 45 74 41 M26 56 Q38 60 50 56 Q62 60 74 56 M26 71 Q38 75 50 71 Q62 75 74 71 M13 44 L25 47 M10 59 L23 62 M87 44 L75 47 M90 59 L77 62" /></G>;
    case 'palto': return <G><Path {...b} d="M38 8 L22 14 L10 66 L21 69 L28 38 L24 95 H76 L72 38 L79 69 L90 66 L78 14 L62 8 L50 16Z" /><Path {...shade} d="M38 8 L30 24 L37 28 L33 32 L50 52 L67 32 L63 28 L70 24 L62 8 L50 24Z" /><Path {...seam} d="M50 52 V95 M31 66 H41 M59 66 H69 M12 60 L22 63 M88 60 L78 63" />{[58, 70].map(y => <G key={y}><Circle cx="45" cy={y - 2} r="1.900" fill="#1B1130" fillOpacity=".6" /><Circle cx="55" cy={y - 2} r="1.900" fill="#1B1130" fillOpacity=".6" /></G>)}</G>;
    case 'shim': return <G><Path {...b} d="M30 7 H70 L77 94 H56 L50 38 L44 94 H23Z" /><Path {...shade} d="M30 7 H70 L70.500 14 H29.500Z" /><Path {...seam} d="M50 14 V38 M29 26 Q38 25 39 15 M71 26 Q62 25 61 15 M24 88 H44.500 M55.500 88 H76.500" /></G>;
    case 'shortik': return <G><Path {...b} d="M26 22 H74 L84 74 L56 78 L50 50 L44 78 L16 74Z" /><Path {...shade} d="M26 22 H74 L75.500 30 H24.500Z" /><Path {...seam} d="M50 30 V50 M46 31 L43 42 M54 31 L57 42 M17 69 L45 73 M83 69 L55 73" /></G>;
    case 'yubka': return <G><Path {...b} d="M34 18 H66 L84 82 Q50 92 16 82Z" /><Path {...shade} d="M34 18 H66 L68 26 H32Z" /><Path {...seam} d="M42 27 L34 85 M50 27 V88 M58 27 L66 85" /></G>;
    case 'libos': return <G><Path {...b} d="M37 8 L30 10 L33 32 L36 44 L18 90 Q50 98 82 90 L64 44 L67 32 L70 10 L63 8 C60 22 40 22 37 8Z" /><Path {...shade} d="M36 43 H64 L65.500 48 H34.500Z" /><Path {...seam} d="M42 49 L34 91 M50 49 V94 M58 49 L66 91" /></G>;
    case 'krossovka': return <G><Path {...b} d="M8 40 Q16 46 26 40 L34 33 L56 54 Q64 59 78 60 Q93 62 93 74 H8Z" /><Path fill="#FFF" {...edge} d="M6 72 H94 V78 Q93 82 88 82 H12 Q6 82 6 76Z" /><Path {...shade} d="M8 40 Q16 46 26 40 L28 72 H8Z M78 60 Q93 62 93 72 H74 Q71 65 78 60Z" /><Path {...seam} d="M37 49 L45 43 M44 55 L51 49 M51 60 L58 55" /></G>;
    case 'botinka': return <G><Path {...b} d="M22 14 H54 L55 46 Q58 54 72 55 Q91 58 91 76 H20Z" /><Path fill="#3A2A2A" d="M18 75 H93 V84 H60 L56 81 H42 V86 H18Z" /><Path {...shade} d="M22 14 H54 V22 H21.500Z M72 55 Q91 58 91 75 H72 Q67 64 72 55Z" /><Path {...seam} d="M46 28 H55 M46 36 H55 M47 44 H56 M50 51 L58 48" /></G>;
    case 'tufli': return <G><Path {...b} d="M8 44 Q18 50 32 43 Q42 56 58 59 Q92 62 93 74 H8Z" /><Path fill="#17131C" d="M7 73 H94 V78 H34 V83 H7Z" /><Path {...seam} stroke="#FFF" strokeOpacity={0.35} d="M66 61 Q61 67 64 73 M36 50 L43 45 M42 54 L49 50" /></G>;
    case 'sharf': return <G><Path {...b} d="M28 18 Q50 6 72 18 Q78 32 66 40 L70 88 H52 L48 44 Q30 42 28 18Z" /><Path {...b} d="M34 40 L30 80 H47 L51 42Z" /><Path {...shade} d="M28 18 Q50 34 72 18 Q74 26 70 32 Q50 42 31 30Z M53 74 H69 V80 H53Z M31 68 H48 V74 H31Z" /><Path {...seam} d="M55 88 V94 M61 88 V94 M67 88 V94 M33 80 V86 M39 80 V86 M45 80 V86" /></G>;
    case 'shapka': return <G><Circle cx="50" cy="16" r="9" {...b} /><Path {...b} d="M18 66 Q16 22 50 22 Q84 22 82 66Z" /><Rect {...b} x="13" y="62" width="74" height="20" rx="7" /><Path {...shade} d="M13 69 Q13 62 20 62 H80 Q87 62 87 69 V75 Q87 82 80 82 H20 Q13 82 13 75Z" /><Path {...seam} d="M36 26 Q30 42 32 61 M50 23 V61 M64 26 Q70 42 68 61" /></G>;
    case 'soyabon': return <G><Path d="M50 48 V84 Q50 92 42 92 Q35 92 35 85" stroke="#8A5A3C" strokeWidth={4} fill="none" strokeLinecap="round" /><Path {...b} d="M6 50 Q10 12 50 10 Q90 12 94 50 Q83 42 72 50 Q61 42 50 50 Q39 42 28 50 Q17 42 6 50Z" /><Path {...seam} stroke="#FFF" strokeOpacity={0.3} d="M50 10 Q30 24 28 49 M50 10 V49 M50 10 Q70 24 72 49" /></G>;
  }
}
export type Look = Pick<Garment, 'kind' | 'color' | 'photoUrl'>;
export const Cloth = ({ g, size }: { g: Look; size: number }) => g.photoUrl
  ? <Image source={{ uri: g.photoUrl }} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: size, height: size, borderRadius: size * .12, backgroundColor: '#DDD6EA' }} />
  :  <Svg width={size} height={size} viewBox="0 0 100 100"><Shape kind={g.kind} color={g.color} /></Svg>;

/** To‘plamni polga yoyib qo‘yilgandek ko‘rsatadi. */
export function FlatLay({ items, w, label }: { items: Garment[]; w: number; label?: boolean }) {
  const by = (s: string) => items.find(x => kinds[x.kind].slot === s);
  const ex = items.filter(x => kinds[x.kind].slot === 'qoshimcha');
  const outer = by('ustki'), mid = by('orta'), base = by('asos');
  const put: [Garment | undefined, number, number, number, number][] = outer
    ? [[base, .57, mid ? .0 : .02, mid ? .33 : .4, 5], [mid, .47, mid ? .2 : 0, .44, 4], [by('past'), .55, mid ? .56 : .42, .45, -3], [outer, 0, .02, .58, -4], [by('oyoq'), .06, .68, .31, 0], [ex[0], .33, .56, .26, 8], [ex[1], .36, .82, .18, -6], [ex[2], .82, .02, .18, 6]]
    : [[base, .04, .02, .52, -4], [by('past'), .48, .22, .5, 4], [by('oyoq'), .08, .62, .36, 0], [ex[0], .74, .0, .22, 8]];
  return (
    <View style={{ width: w, height: w * 1.02 }} accessible accessibilityRole="image" accessibilityLabel={(label === false ? '' : 'To‘plam: ') + items.map(x => x.name).join(', ')}>
      {put.map(([g, x, y, s, r]) => g && <View key={g.id} style={{ position: 'absolute', left: x * w, top: y * w, transform: [{ rotate: `${r}deg` }] }}><Cloth g={g} size={s * w} /></View>)}
    </View>
  );
}
export function Logo({ size, on = 'dark' }: { size: number; on?: 'dark' | 'light' }) {
  const k = on === 'dark' ? c.white : c.ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessibilityLabel="DressUp">
      <G transform="rotate(-15 128 128) translate(12.8 12.8) scale(.9)">
        <Path fill={k} fillRule="evenodd" d="M12 62H46A66 66 0 0 1 46 194H12ZM44 94V162H46A34 34 0 0 0 46 94Z" />
        <Path fill={k} fillRule="evenodd" d="M244 62H210A66 66 0 0 0 210 194H244ZM212 94V162H210A34 34 0 0 1 210 94Z" />
        <Circle cx="128" cy="128" r="28" fill={c.coral} />
      </G>
    </Svg>
  );
}
