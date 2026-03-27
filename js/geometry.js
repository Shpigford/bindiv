import * as THREE from 'three';

// AkroBin front wall constants (same for all bins)
const TOP_INTERIOR_ANGLE = 120;
const BOTTOM_INTERIOR_ANGLE = 135;
const TOP_SLOPE = Math.tan(((180 - TOP_INTERIOR_ANGLE) * Math.PI) / 180);
const BOTTOM_SLOPE = Math.tan(((180 - BOTTOM_INTERIOR_ANGLE) * Math.PI) / 180);
const FRONT_INSET = 24;

function computeRoundedCorner(prev, curr, next, radius) {
  const d1x = prev.x - curr.x;
  const d1y = prev.y - curr.y;
  const d2x = next.x - curr.x;
  const d2y = next.y - curr.y;

  const len1 = Math.hypot(d1x, d1y);
  const len2 = Math.hypot(d2x, d2y);

  if (len1 < 0.001 || len2 < 0.001) return null;

  const n1x = d1x / len1, n1y = d1y / len1;
  const n2x = d2x / len2, n2y = d2y / len2;

  const dot = Math.max(-1, Math.min(1, n1x * n2x + n1y * n2y));
  const angle = Math.acos(dot);

  if (angle < 0.01 || angle > Math.PI - 0.01) return null;

  const halfAngle = angle / 2;
  const maxT = Math.min(len1, len2) * 0.45;
  const t = Math.min(radius / Math.tan(halfAngle), maxT);
  const r = t * Math.tan(halfAngle);

  const t1x = curr.x + n1x * t;
  const t1y = curr.y + n1y * t;
  const t2x = curr.x + n2x * t;
  const t2y = curr.y + n2y * t;

  const bisx = n1x + n2x;
  const bisy = n1y + n2y;
  const bisLen = Math.hypot(bisx, bisy);
  const centerDist = r / Math.sin(halfAngle);
  const cx = curr.x + (bisx / bisLen) * centerDist;
  const cy = curr.y + (bisy / bisLen) * centerDist;

  const startAngle = Math.atan2(t1y - cy, t1x - cx);
  const endAngle = Math.atan2(t2y - cy, t2x - cx);

  const cross = n1x * n2y - n1y * n2x;

  return { t1: { x: t1x, y: t1y }, cx, cy, r, startAngle, endAngle, ccw: cross > 0 };
}

function buildRoundedPolygon(shape, vertices, radius) {
  const n = vertices.length;
  const corners = vertices.map((v, i) => {
    const prev = vertices[(i - 1 + n) % n];
    const next = vertices[(i + 1) % n];
    return computeRoundedCorner(prev, v, next, radius);
  });

  const first = corners[0];
  shape.moveTo(first ? first.t1.x : vertices[0].x, first ? first.t1.y : vertices[0].y);

  for (let i = 0; i < n; i++) {
    const c = corners[i];
    if (c) {
      shape.lineTo(c.t1.x, c.t1.y);
      shape.absarc(c.cx, c.cy, c.r, c.startAngle, c.endAngle, c.ccw);
    } else {
      shape.lineTo(vertices[i].x, vertices[i].y);
    }
  }
}

function buildRoundedRect(shape, w, h, r) {
  buildRoundedPolygon(shape, [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ], r);
}

function buildLengthDivider(shape, w, h, r) {
  const inset = Math.min(FRONT_INSET, w * 0.4);
  const topAtLeft = h - inset * TOP_SLOPE;
  const bottomAtLeft = inset * BOTTOM_SLOPE;

  let vertices;

  if (topAtLeft <= bottomAtLeft) {
    const tipX = inset - h / (TOP_SLOPE + BOTTOM_SLOPE);
    const tipY = (inset - tipX) * BOTTOM_SLOPE;
    vertices = [
      { x: inset, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: inset, y: h },
      { x: Math.max(0, tipX), y: tipY },
    ];
  } else {
    vertices = [
      { x: inset, y: 0 },
      { x: w, y: 0 },
      { x: w, y: h },
      { x: inset, y: h },
      { x: 0, y: topAtLeft },
      { x: 0, y: bottomAtLeft },
    ];
  }

  buildRoundedPolygon(shape, vertices, r);
}

export function createDividerMesh(params) {
  const { type, width, height, thickness, cornerRadius, clearance } = params;

  const w = width - clearance * 2;
  const h = height - clearance;
  const r = Math.min(cornerRadius, w / 4, h / 4);

  const shape = new THREE.Shape();

  if (type === 'length') {
    buildLengthDivider(shape, w, h, r);
  } else {
    buildRoundedRect(shape, w, h, r);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    steps: 1,
    curveSegments: 32,
  });

  geometry.center();

  const material = new THREE.MeshPhongMaterial({
    color: 0xededed,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    specular: 0x111111,
    shininess: 30,
  });

  return new THREE.Mesh(geometry, material);
}
