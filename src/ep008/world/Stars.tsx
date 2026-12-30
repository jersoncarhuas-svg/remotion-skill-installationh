import React from "react";
import { V3 } from "../../lib/util";
import { AP, Athlete, Look } from "../../ep005/world/Football";
import { AMARELO, AZUL, VERDE } from "./KitBrasil";

/** stylized, fictional 3D figures (no photos, no real faces) */
export const NEY: Look = { shirt: AMARELO, shorts: AZUL, socks: "#f4f4f4", boots: "#ff5fa2", skin: "#c08560", hair: "#1a120c", hairStyle: "buzz", beard: true, num: null, numLabel: "11", numColor: VERDE };
export const RON: Look = { shirt: AMARELO, shorts: AZUL, socks: "#f4f4f4", boots: "#f4f4f4", skin: "#6b4128", hair: "#0d0a08", hairStyle: "curly", beard: false, num: null, numLabel: "10", numColor: VERDE };

/** Neymar-style hair: short faded sides + lighter styled crest on top */
const NeyHair: React.FC = () => (
  <>
    <mesh position={[0, 0.298, 0.035]} rotation={[0.35, 0, 0]} scale={[0.07, 0.055, 0.12]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#c9a052" roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.315, 0.0]} rotation={[0.1, 0, 0]} scale={[0.055, 0.04, 0.09]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color="#e0bb6a" roughness={0.75} />
    </mesh>
  </>
);
/** Ronaldinho-style hair: long hair tied back + headband */
const RonHair: React.FC = () => {
  const hm = <meshStandardMaterial color="#0d0a08" roughness={0.85} />;
  return (
    <>
      <mesh position={[0, 0.215, 0.0]} rotation={[-0.3, 0, 0]}>
        <torusGeometry args={[0.152, 0.022, 10, 40]} />
        <meshStandardMaterial color="#f4f4f4" roughness={0.6} />
      </mesh>
      {/* tie + tail down the back */}
      <mesh position={[0, 0.2, -0.16]}>
        <sphereGeometry args={[0.05, 14, 10]} />
        {hm}
      </mesh>
      <mesh position={[0, 0.06, -0.19]} rotation={[0.2, 0, 0]}>
        <capsuleGeometry args={[0.038, 0.2, 6, 12]} />
        {hm}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.1, 0.12, -0.12]} rotation={[0.35, 0, s * 0.25]}>
          <capsuleGeometry args={[0.03, 0.12, 6, 10]} />
          {hm}
        </mesh>
      ))}
    </>
  );
};
export const Star: React.FC<{ who: "ney" | "ron"; pose?: AP; position?: V3; ry?: number; rx?: number; rz?: number; scale?: number }> = ({ who, ...rest }) =>
  who === "ney" ? <Athlete {...rest} look={NEY} headExtra={<NeyHair />} scale={rest.scale ?? 0.97} /> : <Athlete {...rest} look={RON} headExtra={<RonHair />} scale={rest.scale ?? 1.0} />;
