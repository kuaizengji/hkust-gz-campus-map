"""Meter-scale architectural parts. Plan coordinates are east/south, Z is up."""

import math
from math import tau, sin, cos, atan2
from functools import lru_cache

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon


def lerp(a, b, t):
    return tuple(x + t * (y - x) for x, y in zip(a, b))


def axes(c, angle):
    co, si = cos(angle), sin(angle)
    return lambda u, v: (c[0] + u * co - v * si, c[1] + u * si + v * co)


def inverse(c, angle):
    co, si = cos(angle), sin(angle)
    return lambda p: ((p[0] - c[0]) * co + (p[1] - c[1]) * si, (p[1] - c[1]) * co - (p[0] - c[0]) * si)


def clean(r):
    pts = [tuple(p) for i, p in enumerate(r) if not i or math.dist(p, r[i - 1]) > 0.0001]
    if len(pts) > 1 and math.dist(pts[0], pts[-1]) < 0.0001:
        pts.pop()
    return pts


def pairs(r):
    return zip(r, r[1:] + r[:1])


def clockwise(r):
    r = clean(r)
    return r if sum(a[0] * b[1] - a[1] * b[0] for a, b in pairs(r)) > 0 else r[::-1]


def edges(r):
    # Offsets normal to a wall are positive into the footprint.
    for a, b in pairs(clockwise(r)):
        theta = atan2(b[1] - a[1], b[0] - a[0])
        yield axes(a, theta), math.dist(a, b), theta


def clip(r, dist):
    pts = []
    for a, b in pairs(r):
        x, y = dist(a), dist(b)
        if x >= 0:
            pts.append(a)
        if (x >= 0) != (y >= 0):
            pts.append(lerp(a, b, x / (x - y)))
    return clean(pts)


def inside(p, ring):
    x, y = p
    return (
        sum(
            (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]
            for a, b in pairs(ring)
        )
        % 2
        == 1
    )


def inset(ring, d):
    # Miters are bounded to avoid spikes at acute corners.
    r = clockwise(ring)

    def normal(a, b):
        l = math.dist(a, b)
        return (a[1] - b[1]) / l, (b[0] - a[0]) / l

    result = []
    for i, p in enumerate(r):
        x, y = normal(r[i - 1], p)
        a, b = normal(p, r[(i + 1) % len(r)])
        k = d / max(0.65, 1 + x * a + y * b)
        result.append((p[0] + k * (x + a), p[1] + k * (y + b)))
    return result


def ellipse(c, rx, ry=None, angle=0, n=48):
    at = axes(c, angle)
    return [at(rx * cos(i * tau / n), (ry or rx) * sin(i * tau / n)) for i in range(n)]


def box(c, w, d, theta=0):
    pt = axes(c, theta)
    return [pt(x * w / 2, y * d / 2) for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]


def height(z, p):
    return z(p) if callable(z) else z


def at(p, z):
    return (*p, height(z, p))


@lru_cache(maxsize=None)
def rgb(h):
    def linear(i):
        v = int(h[i : i + 2], 16) / 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return linear(0), linear(2), linear(4), 1.0


class Mesh:
    # One editable object per family and building, batched across facade bays.
    def __init__(self):
        self.points, self.faces, self.tints, self.uvs, self.indices = [], [], [], [], []
        self.keys = []

    def face(self, pts, color="ffffff", mat="Stone", uv=None):
        i = len(self.points)
        self.points.extend((x, -y, h) for x, y, h in pts)
        self.faces.append(tuple(range(i, i + len(pts))))
        if mat not in self.keys:
            self.keys.append(mat)
        self.indices.append(self.keys.index(mat))
        self.tints.extend([rgb(color)] * len(pts))
        self.uvs.extend(uv or [(0.0, 0.0)] * len(pts))

    def cap(self, ring, z, color, holes=(), flip=False, mat="Stone", tex=8):
        rings = [clockwise(ring)] + [clockwise(r)[::-1] for r in holes]
        vertices = [p for r in rings for p in r]
        tris = tessellate_polygon([[Vector(p) for p in r] for r in rings])
        for ids in tris:
            a, b, c = [vertices[i] for i in ids]
            area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
            if abs(area) < 0.0000001:
                continue
            if (area > 0) != flip:
                a, c = c, a
            self.face([at(p, z) for p in (a, b, c)], color, mat, [(x / tex, -y / tex) for x, y in (a, b, c)])

    def wall(self, r, lo, hi, color="ffffff", mat="Stone", repeat=1, pitch=12, closed=True, vertical=None):
        pts = clockwise(r) if closed else r
        u = 0
        for a, b in zip(pts, pts[1:] + (pts[:1] if closed else [])):
            u2 = u + math.dist(a, b) / pitch
            v = [at(a, lo), at(a, hi), at(b, hi), at(b, lo)]
            y = [vertical(p[2]) for p in v] if vertical else [0, repeat, repeat, 0]
            self.face(v, color, mat, list(zip([u, u, u2, u2], y)))
            u = u2

    def prism(self, r, lo, hi, color, top=None, base=None, roof="Stone"):
        ring = clockwise(r)
        self.wall(ring, lo, hi, color)
        self.cap(ring, hi, top or color, mat=roof)
        if base:
            self.cap(ring, lo, base, flip=True)

    def block(self, c, z, w, h, d, angle, color, underside=True):
        ring = box(c, w, d, angle)
        self.wall(ring, z - h / 2, z + h / 2, color)
        self.face([at(p, z + h / 2) for p in ring[::-1]], color)
        if underside:
            self.face([at(p, z - h / 2) for p in ring], color)

    def beam(self, a, b, z, width, h, color):
        self.block(lerp(a, b, 0.5), z, math.dist(a, b), h, width, atan2(b[1] - a[1], b[0] - a[0]), color)

    def rim(self, ring, z, h, w, color, offset=0):
        a = inset(ring, offset - w / 2)
        b = inset(ring, offset + w / 2)
        self.wall(a, z, z + h, color)
        self.wall(b, z, z + h, color)
        for (p, q), (s, t) in zip(pairs(a), pairs(b)):
            self.face([at(v, z + h) for v in (p, s, t, q)], color)
            self.face([at(v, z) for v in (p, q, t, s)], color)

    def emit(self, name, collection, key, mats, origin, detail=False):
        if not self.faces:
            return
        import numpy as np

        data = bpy.data.meshes.new(name)
        x, y = origin
        data.from_pydata([(u - x, v + y, z) for u, v, z in self.points], [], self.faces)
        for k in self.keys:
            data.materials.append(mats[k])
        data.polygons.foreach_set("material_index", np.asarray(self.indices, dtype=np.int32))
        if any(mats[k].get("pattern") for k in self.keys):
            layer = data.uv_layers.new(name="Facade")
            layer.data.foreach_set("uv", np.asarray(self.uvs, dtype=np.float32).ravel())
        col = data.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        col.data.foreach_set("color", np.asarray(self.tints, dtype=np.float32).ravel())
        data.color_attributes.active_color = col
        data.update()
        obj = bpy.data.objects.new(name, data)
        obj.location = (x, -y, 0)
        obj["assetId"] = key
        obj["closeUp"] = detail
        collection.objects.link(obj)
        return obj
