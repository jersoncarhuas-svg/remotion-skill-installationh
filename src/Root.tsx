import React from "react";
import { Composition, Folder, Still } from "remotion";
import { Avatar, Banner, ShortCover } from "./branding/Branding";
import timeline from "./timeline.json";
import { SleepVideo } from "./Video";
import { EarthVideo } from "./ep002/EarthVideo";
import vt002 from "./ep002/voice-timings.json";
import { Cover002 } from "./ep002/Cover";
import { WhaleVideo } from "./ep003/WhaleVideo";
import { Cover003 } from "./ep003/Cover";
import vt003 from "./ep003/voice-timings.json";
import { BHVideo } from "./ep004/BHVideo";
import vt004 from "./ep004/voice-timings.json";
import { Cover004 } from "./ep004/Cover";
import { Commercial } from "./c001/Commercial";
import vtc001 from "./c001/voice-timings.json";
import { CoverC001 } from "./c001/Cover";
import { CR7Video } from "./ep005/CR7Video";
import vt005 from "./ep005/voice-timings.json";
import { Cover005 } from "./ep005/Cover";
import { MessiVideo } from "./ep006/MessiVideo";
import vt006 from "./ep006/voice-timings.json";
import { Cover006 } from "./ep006/Cover";
import { FusionVideo } from "./ep007/FusionVideo";
import vt007 from "./ep007/voice-timings.json";
import { Cover007 } from "./ep007/Cover";
import { NeymarRonaldinhoVideo } from "./ep008/NeymarRonaldinhoVideo";
import vt008 from "./ep008/voice-timings.json";
import { Cover008 } from "./ep008/Cover";

export const RemotionRoot: React.FC = () => {
  return (
    <>
    <Folder name="Hipotesis404">
      <Composition
        id="SinDormir"
        component={SleepVideo}
        durationInFrames={Math.round(timeline.end * 30)}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TierraSinRotacion"
        component={EarthVideo}
        durationInFrames={Math.round(vt002.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/final002/mix_002.wav" }}
      />
      <Composition
        id="Ballena"
        component={WhaleVideo}
        durationInFrames={Math.round(vt003.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/final003/mix_003.wav" }}
      />
      <Composition
        id="AgujeroNegro"
        component={BHVideo}
        durationInFrames={Math.round(vt004.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/final004/mix_004.wav" }}
      />
      <Composition
        id="Comercial001"
        component={Commercial}
        durationInFrames={Math.round(vtc001.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/comercial001/mix_comercial001.wav" }}
      />
      <Composition
        id="CR7-24Horas"
        component={CR7Video}
        durationInFrames={Math.round(vt005.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/ep005/mix_005.wav" }}
      />
      <Composition
        id="Messi-24Horas"
        component={MessiVideo}
        durationInFrames={Math.round(vt006.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/ep006/mix_006.wav" }}
      />
      <Composition
        id="MessiCR7-Fusion"
        component={FusionVideo}
        durationInFrames={Math.round(vt007.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/ep007/mix_007.wav" }}
      />
      <Composition
        id="NeymarRonaldinho-Fusion"
        component={NeymarRonaldinhoVideo}
        durationInFrames={Math.round(vt008.duration * 30)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ audio: "audio/ep008/mix_008.wav" }}
      />
    </Folder>
      <Folder name="Canal">
        <Still id="Avatar" component={Avatar} width={800} height={800} />
        <Still id="Banner" component={Banner} width={2560} height={1440} />
        <Still id="PortadaSinDormir" component={ShortCover} width={1080} height={1920} />
        <Still id="PortadaTierraSinRotacion" component={Cover002} width={1080} height={1920} />
        <Still id="PortadaBallena" component={Cover003} width={1080} height={1920} />
        <Still id="PortadaAgujeroNegro" component={Cover004} width={1080} height={1920} />
        <Still id="PortadaComercial001" component={CoverC001} width={1080} height={1920} />
        <Still id="Portada005" component={Cover005} width={1080} height={1920} />
        <Still id="Portada006" component={Cover006} width={1080} height={1920} />
        <Still id="Portada007" component={Cover007} width={1080} height={1920} />
        <Still id="Portada008" component={Cover008} width={1080} height={1920} />
      </Folder>
    </>
  );
};
