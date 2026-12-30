import React from "react";
import { AbsoluteFill } from "remotion";
import { Stage } from "../three/Stage";
import { Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { Platform, PRODUCTS, Product, ProductId, Sparks, usePreloadProducts } from "./world/Props";

/** cover for Comercial 001 (1080×1920) */
export const CoverC001: React.FC = () => {
  const ready = usePreloadProducts();
  if (!ready) return <AbsoluteFill style={{ backgroundColor: "#060506" }} />;
  const ids: ProductId[] = ["mandarin", "khamrah", "9pm"];
  return (
    <AbsoluteFill style={{ backgroundColor: "#060506" }}>
      <Stage cam={{ p: [0, 1.35, 4.3], t: [0, 1.05, 0], fov: 42 }} bg="#060506">
        <ambientLight intensity={0.35} color="#ffe6c8" />
        <directionalLight position={[2, 5, 4]} intensity={1.2} color="#fff1dc" />
        <pointLight position={[0, 3.2, 2]} intensity={10} distance={8} color="#ffd790" />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[20, 20]} />
          <meshPhysicalMaterial color="#0d0b0c" roughness={0.15} clearcoat={1} />
        </mesh>
        {[["#ff8a1e", -1.1], ["#e9b44c", 0], ["#5f74ff", 1.1]].map(([c, x], i) => (
          <Glow key={i} position={[x as number, 1.8, -1.5]} color={c as string} size={3.2} opacity={0.45} />
        ))}
        <group scale={[1, 0.67, 1]}>
          <Platform t={1} position={[0, 0, 0.5]} />
        </group>
        <Skeleton
          position={[0, 0, -0.65]}
          scale={0.34}
          pose={{ jaw: 0.45, browL: 0.8, browR: 0.3, lid: 0, look: [0, 0.05], armL: [-0.3, 0, -1.4], elbowL: -0.3, armR: [-0.3, 0, 1.4], elbowR: -0.3 }}
        />
        {ids.map((id, i) => (
          <group key={id} position={[(i - 1) * 0.44, 0.6, 0.95 - Math.abs(i - 1) * 0.12]}>
            <Product id={id} h={0.5} position={[0, 0.25, 0]} />
            <pointLight position={[0, 1, 0.8]} intensity={2} distance={2.5} color={PRODUCTS[id].color} />
          </group>
        ))}
        <Sparks t={1} n={220} box={[6, 4, 3]} center={[0, 2, -0.5]} color="#ffd790" size={0.03} />
      </Stage>
      <div style={{ position: "absolute", top: 120, left: 30, right: 30, textAlign: "center" }}>
        <div style={{ fontFamily: "Bebas", fontSize: 150, lineHeight: 0.92, color: "#fff", textShadow: "0 0 40px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
          TRES AROMAS
          <br />
          <span style={{ color: "#FFD790", textShadow: "0 0 40px #ffcf7088, 0 8px 0 rgba(0,0,0,0.6)" }}>TRES DESTINOS</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 1420, left: "50%", translate: "-50% 0", rotate: "-3deg", fontFamily: "Bebas", fontSize: 110, lineHeight: 1, color: "#1a1206", background: "linear-gradient(180deg,#ffe29a,#e2a93b)", border: "6px solid #fff4d6", borderRadius: 30, padding: "12px 40px 2px", boxShadow: "0 0 50px #ffcf7088", whiteSpace: "nowrap" }}>
        ¿CUÁL ERES TÚ?
      </div>
      <div style={{ position: "absolute", top: 1600, left: 40, right: 40, textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 38, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>
        MANDARIN SKY · KHAMRAH QAHWA · 9PM
      </div>
    </AbsoluteFill>
  );
};
