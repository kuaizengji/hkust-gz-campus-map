"""Laboratories, residential courts, civic buildings and stadium."""

from math import sin, sqrt
from mesh import axes, inverse, inset, ellipse, clip, pairs, box, clockwise, edges, inside, at

WHITE = "efefea"
METAL = "a8b2bb"
STEEL = "606d79"
CAMPUS = axes((0, 0), 0.54)
UV = inverse((0, 0), 0.54)


def roof(b, t, r, h, lab):
    b.cap(r, h, "c1c7cb" if lab else "d1cfc7", mat="Roof")
    b.rim(r, h - 0.14, 0.76, 0.31, WHITE, 0.21)
    _, length, theta = max(edges(r), key=lambda e: e[1])
    project = inverse((0, 0), theta)
    u, v = zip(*(project(p) for p in r))
    pt = axes(axes((0, 0), theta)((min(u) + max(u)) / 2, (min(v) + max(v)) / 2), theta)
    # Test the corners as well as midpoints against the recesses of each wing.
    for x in [-42, -21, 0, 21, 42] if lab else [0, -16, 16, -32, 32]:
        for y in [0, -9, 9] if lab else [0, -5, 5, -12, 12, -18, 18]:
            w = 18 if lab else 10
            if not all(inside(pt(x + i, y + j), r) for i in (-w / 2 - 1, 0, w / 2 + 1) for j in [-4, 0, 4]):
                continue
            if lab and y:
                # Aisles of plant and parallel duct runs, with slatted screens.
                b.block(pt(x, y), h + 1.36, w, 2.72, 6, theta, "949ea9", False)
                b.block(pt(x, y), h + 2.75, w + 0.36, 0.2, 6.33, theta, "d3d8dc")
                for d in [-1, 1]:
                    for z in [0.62, 1.24, 1.84, 2.38]:
                        t.block(pt(x, y + d * 3.02), h + z, w, 0.17, 0.16, theta, "63707e")
                for k in [-6, 0, 6]:
                    t.block(pt(x + k, y), h + 2.92, 5.7, 0.15, 4.3, theta, "bac1c5")
            elif lab:
                b.block(pt(x, y), h + 0.55, w, 1.1, 3.6, theta, "66737f")
                for k in range(-3, 4):
                    t.block(pt(x + 2.48 * k, y), h + 1.18, 2.39, 0.17, 3.41, theta, "415969")
                if not x:
                    b.block(pt(x, y), h + 1.47, 9.2, 2.94, 5.8, theta, "9faab5")
                    t.block(pt(x, y), h + 2.98, 9.7, 0.18, 6.25, theta, "ced2d1")
            else:
                b.block(pt(x, y), h + 1.15, w, 2.3, 5.68, theta, "a2a8a9", False)
                b.block(pt(x, y), h + 2.33, w + 0.18, 0.18, 5.96, theta, "deded8")
                for k in [-2.65, 2.65]:
                    t.block(pt(x + k, y), h + 2.64, 2.8, 0.51, 3.12, theta, "929aa1")
                    for j in [-0.85, 0, 0.85]:
                        t.block(pt(x + k + j, y), h + 2.91, 0.71, 0.045, 2.48, theta, "505f67")
                break


def labs(b, t, r, h, n):
    first = 6.25
    b.wall(inset(r, 0.6), 0.02, first, mat="Glass", pitch=18)
    b.cap(r, first, "a89c85", flip=True)
    b.wall(r, first, h, mat="Laboratory", repeat=n - 1, pitch=24)
    roof(b, t, r, h, True)
    for i in range(n):
        z = first + (h - first) * i / (n - 1)
        b.rim(r, z - 0.48, 0.52, 1.54 if i else 2.56, WHITE)
    for pt, length, angle in edges(r):
        if length < 5:
            continue
        count = max(1, round(length / 6.5))
        for i in range(count):
            b.block(pt((i + 0.5) * length / count, -0.04), first / 2, 0.56, first, 0.82, angle, "cececa", False)
        if length < 16:
            continue
        # Parallel aluminium blades, aligned to actual wing bearings.
        spacing = length / round(length / 1.36)
        for j in range(round(length / spacing)):
            t.block(
                pt((j + 0.5) * spacing, -0.26), (h + first) / 2, 0.104, h - first, 0.59, angle + 0.13, "d6dee1"
            )
        if length > 42:
            for j in range(1, n):
                z = first + (h - first) * j / (n - 1)
                t.block(pt(length / 2, -0.73), z - 0.57, length, 0.119, 0.13, angle, "777d80")
            # Interrupt the ribbon windows at the vertical cores.
            for u in [length * 0.24, length * 0.75]:
                b.block(pt(u, -0.32), h / 2, 3.45, h, 0.88, angle, "e6e6df")
                t.block(pt(u, -0.8), (h + first) / 2, 1.58, h - first, 0.155, angle, "9ba9b0")
        elif length > 18:
            # Stacked projecting end bays facing the hub.
            for i in range(0, n - 1, 2):
                low = first + i * (h - first) / (n - 1)
                high = min(h, first + (i + 2) * (h - first) / (n - 1))
                w = 0.55 * length
                pos = pt(length * (0.39 if i == 2 else 0.58), -1.45)
                bay = box(pos, w, 3.2, angle)
                b.wall(bay, low, high, mat="Glass", repeat=1, pitch=18)
                b.block(pos, low, w + 0.21, 0.48, 3.42, angle, "dfdddb")
                b.block(pos, high, w + 0.21, 0.38, 3.42, angle, WHITE)
                for j in range(11):
                    t.block(
                        axes(pos, angle)(w * (j / 10 - 0.5), -1.66),
                        (low + high) / 2,
                        0.134,
                        high - low,
                        0.37,
                        angle,
                        "c1c4c1",
                    )


def residence(b, t, r, h, n, north):
    first = 5.2 if not north else 4.7
    podium = inset(r, 0.95)
    b.wall(podium, 0.03, first, mat="Glass", pitch=21)
    b.cap(r, first, "92785e", flip=True)
    b.rim(r, first - 0.45, 0.51, 1.65, WHITE)
    b.wall(r, first, h, mat="Residence", pitch=25.6, repeat=n - 1)
    roof(b, t, r, h, False)
    for pt, length, angle in edges(r):
        if length < 3.1:
            continue
        count = max(1, round(length / (5.8 if north else 6.4)))
        step = length / count
        for j in range(count + 1):
            x = j * step
            heavy = j == count or j % 3 == 0
            end = length < 18
            col = WHITE if not end else "e7e2d9"
            b.block(pt(x, 0), (h + first) / 2, 1.06 if heavy else 0.42, h - first + 0.15, 1.14, angle, col)
            b.block(pt(x, 0.06), first / 2, 0.54, first, 0.72, angle, "d2cfc7", False)
            if not heavy or j == count:
                continue
            # Sun screens sit in front of a recessed strip of balcony glazing.
            x += step * 0.58
            width = step * 0.44
            t.block(pt(x, -0.32), (h + first) / 2, width, h - first, 0.19, angle, "744125")
            for k in range(6):
                t.block(
                    pt(x + width * (k / 6 - 0.43), -0.59),
                    (h + first) / 2,
                    0.133,
                    h - first,
                    0.42,
                    angle - 0.21,
                    "be8151",
                )
        if length < 8:
            continue
        if length < 19:
            b.block(pt(length * 0.23, -0.54), (first + h) / 2, length * 0.36, h - first, 0.32, angle, "d9d6ce")
        for i in range(1, n):
            level = first + i * (h - first) / (n - 1)
            if i % (3 if north else 4) == 0 or i == n - 1:
                b.block(pt(length / 2, -0.17), level, length + 0.27, 0.43, 1.29, angle, WHITE)
            elif length > 16:
                t.block(pt(length / 2, -0.23), level, length, 0.14, 0.45, angle, "bdbab4")
        if length > 24:
            for k in [-1, 1]:
                t.block(pt(length / 2 + k * 2.52, 0.14), 2.35, 0.22, 4.7, 0.94, angle, STEEL)
            b.block(pt(length / 2, -0.95), 4.4, 6.87, 0.23, 3.24, angle, "dedbd0")


# Cross-street and courtyard wings. Each break is in the drawing's campus
# frame, independent of the active camera. Heights are visual estimates.
def stepped(b, t, a, r):
    h, n = a["height"], a["floors"]
    north = a["center"][1] < 0
    levels = {
        "w1098450403": (0, [(191, h, n), (None, 22, 6)]),
        "w1098450437": (0, [(98, 22, 6), (143, h, n), (None, 22, 6)]),
        "w1098450438": (0, [(211, 45, 13), (None, h, n)]),
        "w1098450439": (0, [(283, h, n), (318, 29, 8), (None, 22, 6)]),
        "w1098450436": (1, [(140, 32, 9), (None, h, n)]),
        "w1098450443": (0, [(539, 38, 11), (None, h, n)]),
        "w1098450450": (0, [(-35, 24, 7), (-8, h, n), (None, 21.7, 6)]),
        "w1098450451": (1, [(-371, 18.3, 5), (None, h, n)]),
        "w1098450452": (0, [(99, 20, 6), (None, h, n)]),
        "w1098450453": (0, [(175, 34, 10), (None, h, n)]),
        "w1098450454": (0, [(119, 27, 8), (None, h, n)]),
        "w1098450455": (1, [(-378, h, n), (None, 18.4, 5)]),
        "w1098450456": (0, [(-8, h, n), (20, 21, 6), (None, 18, 5)]),
    }
    axis, bands = levels.get(a["id"], (0, [(None, h, n)]))

    def station(p):
        u, v = UV(p)
        # 1A and 5C turn diagonally at the court. Cut across the elbow so
        # neither half has an artificial edge spanning the open courtyard.
        if a["id"] == "w1098450403":
            return u + 0.35 * v
        if a["id"] == "w1098450436":
            return v - 0.23 * (u - 490)
        return (u, v)[axis]

    for limit, top, count in bands:
        part = clip(r, lambda p: limit - station(p)) if limit else r
        if len(part) > 2:
            residence(b, t, part, top, count, north)
        if limit:
            r = clip(r, lambda p: station(p) - limit)


def general(b, t, a):
    r = clockwise(a["rings"][0])
    h, n = a["height"], a["floors"]
    if a["style"] == "academic":
        labs(b, t, r, h, n)
    elif a["style"] == "residential":
        stepped(b, t, a, r)
    else:
        link = a["id"] in (
            "w1098450390",
            "w1098450391",
            "w1098450392",
            "w1098450395",
            "w1098450396",
            "w1098450399",
        )
        low = 5.96 if link else 0.04
        b.wall(r, low, h, mat="Glass" if link else "Laboratory", repeat=1 if link else n)
        b.prism(inset(r, -0.4), h - 0.43, h, WHITE, "a8aeae", roof="Roof")
        b.rim(r, h, 0.4, 0.24, WHITE)
        if link:
            b.prism(r, low - 0.42, low, WHITE, "979a96", WHITE)
        else:
            for pt, length, angle in edges(r):
                count = max(1, int(length / 4))
                for i in range(count):
                    b.block(pt(length * i / count, 0), h / 2, 0.48, h, 0.61, angle, WHITE)
            if a["name"] != "university":
                for i in range(1, 5):
                    p = axes(a["center"], 0.54)((i - 2.5) * 5, 0)
                    b.block(p, h + 0.89, 4.25, 1.75, 6, 0.54, "8e9899")
                    t.block(p, h + 1.8, 4.01, 0.2, 5.52, 0.54, STEEL)


def high_street(b, t):
    # Colonnades flank the pedestrian street, broken at the entrances
    # seen on the phase-I drawing. They are illustrative, not POIs.
    for y, spans in [
        (171, [(133, 216), (221, 274), (279, 336), (343, 388), (393, 446), (450, 505)]),
        (205, [(131, 157), (162, 210), (215, 269), (277, 320), (325, 389), (397, 448), (454, 511)]),
    ]:
        for start, end in spans:
            a, q = CAMPUS(start, y), CAMPUS(end, y)
            b.beam(a, q, 4.81, 4.35, 0.36, WHITE)
            b.beam(a, q, 4.61, 4.08, 0.15, "a87f50")
            for u in range(start, end, 6):
                b.block(CAMPUS(u, y), 2.4, 0.42, 4.79, 0.43, 0.54, "cdcdc1")
                for k in [-1, 1]:
                    t.block(CAMPUS(u, y + k * 1.02), 4.37, 0.24, 0.38, 2.1, 0.54, WHITE)


def stands(b, t, a):
    r = clockwise(a["rings"][0])
    theta = -0.265
    pt = axes(a["center"], theta)
    b.prism(inset(r, 1.55), 0.1, 3.35, "c4c8cb", "cacdca")
    for row in range(9):
        u = 3.6 - 0.89 * row
        h = 3.45 + 0.4 * row
        b.block(pt(u, 0), h, 0.95, 0.39, 63, theta, "c2c9cc")
        for bay in range(-3, 4):
            v = 8.89 * bay
            b.block(pt(u, v), h + 0.31, 0.6, 0.23, 7.58, theta, "466c83")
            b.block(pt(u - 0.31, v), h + 0.51, 0.105, 0.54, 7.58, theta, "527d93")
            for j in [-3.1, -1.55, 0, 1.55, 3.1]:
                t.block(pt(u, v + j), h + 0.45, 0.58, 0.06, 0.074, theta, "d5ded7")
    for j in range(-4, 5):
        x = j * 8
        b.block(pt(-5.1, x), 5.01, 0.51, 10, 0.66, theta, WHITE)
        b.block(pt(0.1, x), 9.7, 11.46, 0.31, 0.46, theta, "adb9c4")
    b.prism(r, 9.94, 10.55, "ced6da", "f0efec", "b4c4cf", roof="Roof")
    for j in range(-4, 5):
        x = j * 1.36
        extent = 39 * sqrt(1 - (j / 5) ** 2)
        t.beam(pt(x, -extent), pt(x, extent), 10.59, 0.125, 0.079, "bfc6c9")


def sports_hall(b, t, a):
    r = clockwise(a["rings"][0])
    peak = a["height"]
    deck = peak - 3.68
    pt = axes((294, 215), 0.59)
    skin = inset(r, -1.45)
    b.wall(r, 0.02, 4.1, mat="Glass", pitch=21)
    b.rim(r, 3.78, 0.43, 6.83, WHITE)
    b.wall(skin, 4.19, deck, mat="Copper", pitch=18)
    b.prism(skin, deck - 0.18, deck, WHITE, "8b9a53", roof="Garden")
    b.rim(skin, deck, 0.56, 0.47, WHITE)
    b.rim(skin, deck + 0.005, 0.098, 2.7, "bb7951", 3.35)
    b.rim(skin, deck + 0.1, 0.11, 0.18, "dbcd95", 4.74)
    for flat, length, ang in edges(skin):
        for k in range(round(length / 0.78)):
            t.block(
                flat((k + 0.5) * length / round(length / 0.78), -0.018),
                (4.19 + deck) / 2,
                0.066,
                deck - 4.19,
                0.12,
                ang,
                "c87338",
            )
        for k in range(round(length / 6.2)):
            b.block(flat((k + 0.5) * length / round(length / 6.2), 1.35), 2, 0.28, 4, 0.43, ang, "d0d2d0")
    c = pt(-60, -6)
    drum = ellipse(c, 39.4, 26.7, -0.02, 80)
    b.prism(drum, deck, peak - 0.16, "525e63", "bfccd5", roof="Roof")
    b.rim(drum, peak - 0.38, 0.38, 0.42, "505d66")
    axis = axes(c, -0.02)
    for j in range(-41, 42):
        radius = 26.25 * sqrt(1 - (j / 42) ** 2)
        t.block(axis(j * 0.918, 0), peak - 0.117, 0.066, 0.078, radius * 2, -0.02, "8c9ba6")
    b.beam(axis(-19, 0), axis(19, 0), peak - 0.06, 0.3, 0.16, "8c9da7")
    for side in [-1, 1]:
        for d in [-1, 1]:
            b.beam(axis(side * 19, 0), axis(side * 27, d * 19.12), peak - 0.06, 0.31, 0.16, WHITE)
    for j in range(0, len(drum), 4):
        a1, a2 = drum[j], drum[(j + 1) % len(drum)]
        t.beam(a1, a2, deck + 1.51, 0.19, 1.44, "25353c")
    path = [pt(u, -12 + 8 * sin(u / 9) + 0.0037 * u * (u - 48)) for u in range(-18, 108, 2)]
    for p, q in zip(path, path[1:]):
        if inside(q, r):
            b.beam(p, q, deck + 0.087, 2.56, 0.06, "ded1af")
    for i in range(8):
        center = pt(-17 + 14 * i, -36 + 0.0038 * (14 * i - 9) ** 2)
        base = ellipse(center, 3.1, n=20)
        rim = ellipse(center, 2.18, n=20)
        for (p, q), (k, l) in zip(pairs(base), pairs(rim)):
            b.face([at(p, deck), at(k, peak - 1), at(l, peak - 1), at(q, deck)], "517986")
            t.beam(k, l, peak - 1.15, 0.11, 0.28, "cad8df")
            t.block(k, peak - 1.35, 0.09, 0.72, 0.09, 0, WHITE)
        b.prism(rim, peak - 1.03, peak - 0.63, WHITE, "b0d7df")
