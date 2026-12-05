import { SCENE_FRAG } from "@/components/chromagram/shaders";
import { RING_SCENE_FRAG } from "@/components/chromagram/ring-shaders";
import AngularSweep from "@/components/chromagram/AngularSweep";
import { WEAVE_SCENE_FRAG } from "@/components/chromagram/weave-shaders";
import { COSMOS_SCENE_FRAG } from "@/components/chromagram/cosmos-shaders";
import { URBAN_SCENE_FRAG } from "@/components/chromagram/urban-shaders";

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
    diffusion: 0.6,
    background: [0, 0, 0],
  },
  {
    id: "slats",
    label: "Angular sweep",
    geometry: AngularSweep,
    background: [0, 0, 0],
  },
  {
    id: "weave",
    label: "Linear weave",
    fragment: WEAVE_SCENE_FRAG,
    diffusion: 0.45,
    background: [0, 0, 0],
  },
  {
    id: "cosmos",
    label: "Cosmic map",
    fragment: COSMOS_SCENE_FRAG,
    width: 9840,
    duration: 60,
    diffusion: 0.6,
    detail: 1,
    background: [0, 0, 0],
  },
  {
    id: "urban",
    label: "Urban grid",
    fragment: URBAN_SCENE_FRAG,
    width: 9840,
    duration: 60,
    diffusion: 0.4,
    detail: 1,
    background: [0, 0, 0],
  },
];

export const sceneById = (id) => SCENES.find((scene) => scene.id === id) || SCENES[0];