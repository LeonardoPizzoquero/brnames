const WIDTH = 1000;
const MARGIN = 4;

/** The outer rings of a GeoJSON polygon or multipolygon. */
function rings(geometry) {
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
  return polygons.map((polygon) => polygon[0]);
}

function area(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
}

/** GeoJSON features to SVG paths in a box 1000 units wide, with a place for the label in the middle of each. */
export function toPaths(features) {
  const middle = Math.cos((15 * Math.PI) / 180); // Brazil is centred near 15 degrees south
  const shapes = features.map((feature) =>
    rings(feature.geometry).map((ring) => ring.map(([lon, lat]) => [lon * middle, -lat])),
  );
  const points = shapes.flat(2);
  const left = Math.min(...points.map((p) => p[0]));
  const top = Math.min(...points.map((p) => p[1]));
  const scale = (WIDTH - 2 * MARGIN) / (Math.max(...points.map((p) => p[0])) - left);
  const height = Math.ceil((Math.max(...points.map((p) => p[1])) - top) * scale + 2 * MARGIN);
  const place = ([x, y]) => [
    Number(((x - left) * scale + MARGIN).toFixed(1)),
    Number(((y - top) * scale + MARGIN).toFixed(1)),
  ];
  return {
    width: WIDTH,
    height,
    shapes: shapes.map((shape) => {
      const placed = shape.map((ring) => ring.map(place));
      const largest = placed.reduce((a, b) => (area(b) > area(a) ? b : a));
      const xs = largest.map((p) => p[0]);
      const ys = largest.map((p) => p[1]);
      return {
        path: placed.map((ring) => `M${ring.map((p) => p.join(' ')).join('L')}Z`).join(''),
        center: [
          Math.round((Math.min(...xs) + Math.max(...xs)) / 2),
          Math.round((Math.min(...ys) + Math.max(...ys)) / 2),
        ],
      };
    }),
  };
}
