import { SCENE_FRAG } from "@/components/chromagram/shaders";
import { RING_SCENE_FRAG } from "@/components/chromagram/ring-shaders";
import { SLAT_SCENE_FRAG } from "@/components/chromagram/slat-shaders";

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
    fragment: RING_SCENE_FRAG,
    background: [0, 0, 0],
  },
  {
    id: "slats",
    label: "Angular sweep",
    fragment: SLAT_SCENE_FRAG,
    background: [0, 0, 0],
  },
];

export const sceneById = (id) => SCENES.find((scene) => scene.id === id) || SCENES[0];