import type { SceneRoom } from "anwyn/scene";

/** The rooms to download, made by tools/scene. Their pictures are in public/scenes. */
export const herbs: SceneRoom = {
  photo: "/scenes/herbs/photo.webp",
  size: [1280, 960],
  screen: [
    [492.27, 130.47],
    [1052.92, 171.46],
    [994.79, 591.09],
    [436.81, 507.51],
  ],
  cut: true,
  glow: ["/scenes/herbs/glow-r.webp", "/scenes/herbs/glow-g.webp", "/scenes/herbs/glow-b.webp"],
  mirror: "/scenes/herbs/mirror.webp",
  power: 0.96,
};

export const night: SceneRoom = {
  photo: "/scenes/night/photo.webp",
  size: [1280, 960],
  screen: [
    [154.12, 159.17],
    [725.78, 140.63],
    [797.55, 525.91],
    [221.2, 584.22],
  ],
  cut: true,
  dim: "/scenes/night/dim.webp",
  glow: ["/scenes/night/glow-r.webp", "/scenes/night/glow-g.webp", "/scenes/night/glow-b.webp"],
  brightness: [0.42, 0.62],
};
