import { SCENE_FRAG } from "@/components/chromagram/shaders";
import LiquidRing from "@/components/chromagram/LiquidRing";
import AngularSweep from "@/components/chromagram/AngularSweep";

export const SCENES = [
  {
    id: "sigil",
    label: "Intro sigil",
    fragment: SCENE_FRAG,
    background: [0, 0, 0],
  },
  {
    id: "ring",
    label: "Fluid ring",
    geometry: LiquidRing,
    background: [0, 0, 0],
  },
  {
    id: "slats",
    label: "Angular sweep",
    geometry: AngularSweep,
    background: [0, 0, 0],
  },
];

export const sceneById = (id) => SCENES.find((scene) => scene.id === id) || SCENES[0];