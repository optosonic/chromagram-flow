import { SCENE_FRAG } from "@/components/chromagram/shaders";
import { RING_SCENE_FRAG } from "@/components/chromagram/ring-shaders";

export const SCENES = [
  {
    id: "sigil",
    label: "Intro sigil",
    fragment: SCENE_FRAG,
    background: [5 / 255, 1 / 255, 1 / 255],
  },
  {
    id: "ring",
    label: "Fluid ring",
    fragment: RING_SCENE_FRAG,
    background: [8 / 255, 17 / 255, 28 / 255],
  },
];

export const sceneById = (id) => SCENES.find((scene) => scene.id === id) || SCENES[0];