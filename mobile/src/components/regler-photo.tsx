import { useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';

import { CarteSvg } from '@/components/carte-image';
import { cvGlisse, cvZoom, type Photo } from '@/data/carte-couverture';
import type { Draw } from '@/data/carte-dessin';

const ecart = (e: GestureResponderEvent) => { const [a, b] = e.nativeEvent.touches; return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0; };
// la couverture en direct : un doigt déplace la photo, deux doigts zooment (cadrage : carte-couverture.ts). onEnd garde le résultat
export function ReglerPhoto({ photo, draw, width, onEnd }: { photo: Photo; draw: (p: Photo) => Draw; width: number; onEnd: (p: Photo) => void }) {
  const [p, setP] = useState(photo), g = draw(p), cur = useRef(photo), last = useRef({ x: 0, y: 0, d: 0 });
  const go = (n: Photo) => { cur.current = n; setP(n); }, end = () => onEnd(cur.current);
  const move = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches[0]; if (!t) return; const d = ecart(e), l = last.current, k = g.w / width; last.current = { x: t.pageX, y: t.pageY, d };
    if (!!d !== !!l.d) return; // un doigt posé ou levé : on repart de là
    go(d ? cvZoom(cur.current, g.w, g.h, cur.current.z * d / l.d) : cvGlisse(cur.current, g.w, g.h, (t.pageX - l.x) * k, (t.pageY - l.y) * k));
  };
  return (
    <View onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderMove={move} onResponderRelease={end} onResponderTerminate={end}
      onResponderGrant={e => { const t = e.nativeEvent.touches[0]; last.current = { x: t?.pageX ?? 0, y: t?.pageY ?? 0, d: ecart(e) }; }}
      style={s.box} accessible accessibilityRole="adjustable" accessibilityLabel="Cadrage de la photo" accessibilityActions={[{ name: 'increment', label: 'Zoomer' }, { name: 'decrement', label: 'Dézoomer' }]}
      onAccessibilityAction={e => { const n = cvZoom(p, g.w, g.h, p.z + (e.nativeEvent.actionName === 'increment' ? 0.25 : -0.25)); go(n); onEnd(n); }}>
      <CarteSvg g={g} width={width} />
    </View>
  );
}
const s = StyleSheet.create({ box: { alignSelf: 'center', borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden' } });
