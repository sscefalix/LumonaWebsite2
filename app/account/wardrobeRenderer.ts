export type Vec3 = [number, number, number];
type UV = [number, number, number, number];
export type Cube = {
  from: Vec3;
  to: Vec3;
  uv: UV[];
  origin?: Vec3;
  rotation?: Vec3;
};
type Model = { cubes: Cube[]; texture: string };
export type RenderPart = {
  cubes: Cube[];
  image?: HTMLImageElement;
  offset: Vec3;
  scale: number;
  fallback?: string;
};

const FACES: readonly [number, number, number][] = [
  [2, 3, 0],
  [7, 6, 5],
  [3, 7, 1],
  [6, 2, 4],
  [6, 7, 2],
  [0, 1, 4],
];

async function loadTexture(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.referrerPolicy = "no-referrer";
  image.src = src;
  try {
    await image.decode();
    return image;
  } catch {
    if (image.complete && image.naturalWidth > 0) return image;
    throw new Error("Skin texture failed to load");
  }
}

function bodyPart(
  from: Vec3,
  size: Vec3,
  u: number,
  v: number,
  expansion = 0,
): Cube {
  const [w, h, d] = size;
  const y = v + d;
  return {
    from: from.map((value) => value - expansion) as Vec3,
    to: from.map((value, index) => value + size[index] + expansion) as Vec3,
    uv: [
      [u + d, y, u + d + w, y + h],
      [u + d + w + d, y, u + d + w + d + w, y + h],
      [u + d + w, y, u + d + w + d, y + h],
      [u, y, u + d, y + h],
      [u + d, v, u + d + w, y],
      [u + d + w, v, u + d + w + w, y],
    ],
  };
}

/** Загрузчик сцены: скин игрока и JSON-модели надетой косметики. */
export function createWardrobeScene(player: string) {
  const skin = loadTexture(
    `https://mc-heads.net/skin/${encodeURIComponent(player)}`,
  ).catch(() => undefined);
  const models = new Map<
    string,
    Promise<{ cubes: Cube[]; image: HTMLImageElement }>
  >();

  return async (outfit: Record<string, string | undefined>) => {
    const parts: RenderPart[] = [];
    const image = await skin;
    const modern = Boolean(image && image.height === image.width);

    function addPart(
      from: Vec3,
      size: Vec3,
      u: number,
      v: number,
      outerU: number,
      outerV: number,
      fallback: string,
    ) {
      const cubes = [bodyPart(from, size, u, v)];
      if (modern || (v === 0 && image)) {
        cubes.push(bodyPart(from, size, outerU, outerV, v === 0 ? 0.4 : 0.22));
      }
      parts.push({ cubes, image, offset: [0, 0, 0], scale: 1, fallback });
    }

    addPart([-4, 0, -4], [8, 8, 8], 0, 0, 32, 0, "#eac39e");
    addPart([-4, -12, -2], [8, 12, 4], 16, 16, 16, 32, "#47636a");
    addPart([-8, -12, -2], [4, 12, 4], 40, 16, 40, 32, "#608484");
    addPart(
      [4, -12, -2],
      [4, 12, 4],
      modern ? 32 : 40,
      modern ? 48 : 16,
      48,
      48,
      "#608484",
    );
    addPart([-4, -24, -2], [4, 12, 4], 0, 16, 0, 32, "#38445f");
    addPart(
      [0, -24, -2],
      [4, 12, 4],
      modern ? 16 : 0,
      modern ? 48 : 16,
      0,
      48,
      "#38445f",
    );
    if (!image) {
      for (const x of [-3, 2]) {
        parts.push({
          cubes: [bodyPart([x, 3, -4.05], [1, 1.5, 0.1], 0, 0)],
          offset: [0, 0, 0],
          scale: 1,
          fallback: "#29422c",
        });
      }
    }

    await Promise.all(
      Object.entries(outfit).map(async ([slot, id]) => {
        if (!id || slot === "trail") return;
        let pending = models.get(id);
        if (!pending) {
          pending = fetch(`/wardrobe/${encodeURIComponent(id)}.json`)
            .then((response) => {
              if (!response.ok) throw new Error("Model not found");
              return response.json() as Promise<Model>;
            })
            .then(async (model) => ({
              cubes: model.cubes,
              image: await loadTexture(model.texture),
            }))
            .catch((error) => {
              models.delete(id);
              throw error;
            });
          models.set(id, pending);
        }
        const model = await pending;
        const isPet = slot === "pet";
        parts.push({
          ...model,
          offset: isPet ? [12, id === "moon_moth" ? -4 : -24, -2] : [0, 0, 0],
          scale: isPet ? 0.65 : 1,
        });
      }),
    );
    return { parts, fallback: !image };
  };
}

/** Отрисовка сцены гардероба на canvas (ортографическая проекция, painter's sort). */
export function drawWardrobe(
  canvas: HTMLCanvasElement,
  parts: RenderPart[],
  angle: number,
  zoom: number,
): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const width = canvas.width;
  const height = canvas.height;
  let top = 12;
  for (const part of parts) {
    for (const cube of part.cubes) {
      top = Math.max(top, cube.to[1] * part.scale + part.offset[1]);
    }
  }
  const unit = Math.min(width / 36, height / (top + 28)) * zoom;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);
  context.imageSmoothingEnabled = false;

  const queue: { depth: number; paint: () => void }[] = [];
  for (const part of parts) {
    for (const cube of part.cubes) {
      const points = Array.from({ length: 8 }, (_, index) => {
        const point = cube.from.map((value, axis) =>
          index & (1 << axis) ? cube.to[axis] : value,
        ) as Vec3;
        cube.rotation?.forEach((degrees, axis) => {
          if (!degrees || !cube.origin) return;
          const a = (axis + 1) % 3;
          const b = (axis + 2) % 3;
          const radians = (degrees * Math.PI) / 180;
          const x = point[a] - cube.origin[a];
          const y = point[b] - cube.origin[b];
          point[a] =
            cube.origin[a] + x * Math.cos(radians) - y * Math.sin(radians);
          point[b] =
            cube.origin[b] + x * Math.sin(radians) + y * Math.cos(radians);
        });
        const [x, y, z] = point.map(
          (value, axis) => value * part.scale + part.offset[axis],
        ) as Vec3;
        const depth = z * cos - x * sin;
        return [
          width / 2 + (x * cos + z * sin) * unit,
          height * 0.94 - (y + 24 + depth * 0.09) * unit,
          depth - y * 0.09,
        ] as Vec3;
      });

      FACES.forEach(([a, b, c], faceIndex) => {
        const [x, y] = points[a];
        const ux = points[b][0] - x;
        const uy = points[b][1] - y;
        const vx = points[c][0] - x;
        const vy = points[c][1] - y;
        const uv = cube.uv[faceIndex];
        if (ux * vy - uy * vx <= 0 || !uv) return;
        const [u, v, s, t] = uv;
        const image = part.image;
        queue.push({
          depth: (points[b][2] + points[c][2]) / 2,
          paint: () => {
            context.setTransform(ux, uy, vx, vy, x, y);
            if (!image) {
              context.fillStyle = part.fallback ?? "#888888";
              context.fillRect(0, 0, 1, 1);
              return;
            }
            const ratio = image.width / (part.fallback ? 64 : 128);
            if (s < u) {
              context.translate(1, 0);
              context.scale(-1, 1);
            }
            if (t < v) {
              context.translate(0, 1);
              context.scale(1, -1);
            }
            context.drawImage(
              image,
              Math.min(u, s) * ratio,
              Math.min(v, t) * ratio,
              Math.abs(s - u) * ratio,
              Math.abs(t - v) * ratio,
              0,
              0,
              1,
              1,
            );
          },
        });
      });
    }
  }
  queue.sort((left, right) => right.depth - left.depth);
  for (const face of queue) face.paint();
}
