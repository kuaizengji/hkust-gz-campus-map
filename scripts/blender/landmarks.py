"""Bespoke profiles for the central axis, checked against KPF and entrance photos."""

from math import sqrt, cos, sin, pi, tau, atan2, hypot
from mesh import axes, inverse, at, ellipse, pairs, lerp, clockwise, inset, edges, clip

WHITE = "f3f2ed"
SAND = "dcd7c9"
SILVER = "b9c4cc"
WOOD = "a4774b"
LIME = "82984e"


def railing(m, line, h):
    for a, b in zip(line, line[1:]):
        m.beam(a, b, h + 1.02, 0.078, 0.086, SILVER)
        count = max(1, round(hypot(a[0] - b[0], a[1] - b[1]) / 1.85))
        for i in range(count):
            m.block(lerp(a, b, i / count), h + 0.49, 0.065, 1, 0.065, 0, "9aa6ad", False)


def administration(b, trim, a, layout):
    origin = layout["redBird"]
    pt = axes(origin, 0.54)

    def polar(t, r):
        return pt(r * sin(t), -r * cos(t))

    # C1 recedes in 1 / 3 / 5 / 7 storey terraces at the two tips.
    levels = [0, 5.95, 10.9, 15.48, 20.06, 24.54, 28.48, a["height"]]
    ends = [1.507, 1.322, 1.322, 1.107, 1.107, 0.961, 0.961]

    def arc(s, e, r):
        n = max(2, round(abs(e - s) * 32))
        return [polar(s + (e - s) * i / n, r) for i in range(n + 1)]

    def profile(s, e, inner, outer, lip=0):
        return arc(s, e, inner - lip) + arc(e, s, outer + lip)

    def segment(i, s, e, r1, r2, bridge):
        h = levels[i + 1]
        floor = levels[i]
        shape = profile(s, e, r1, r2)
        b.wall(shape, floor, h - 0.24, mat="Glass", pitch=19.8)
        # Deep projecting eaves with a warmer soffit on the inside of the arc.
        slab = profile(s - 0.0014, e + 0.0014, r1, r2, 1.55 if i not in (0, 6) else 2.06)
        b.prism(slab, h - 0.34, h + 0.12, WHITE, "d9d8d1", "9f8059", "Roof")
        trim.wall(inset(slab, 0.1), h - 0.48, h - 0.36, "827869")
        if bridge:
            b.prism(profile(s, e, r1, r2, 1.58), floor - 0.75, floor + 0.02, WHITE, WHITE, "b48c5c")
            for j in range(-28, 29):
                trim.block(pt(0.47 * j, -54.1), floor - 0.78, 0.15, 0.08, 13.2, 0.54, "805635")
        for inside, r in [(True, r1), (False, r2)]:
            n = round((e - s) * r / 1.37)
            for j in range(n):
                theta = s + (e - s) * (j + 0.5) / n
                cover = (j + 3 * i + (2 if s < 0 else 0)) % 11
                heavy = not bridge and i > 0 and cover in (0, 1, 4, 8)
                if not i and j % 5 == 0:
                    b.block(polar(theta, r), h / 2, 0.64, h, 0.95, theta + 0.54, "d9d7d0")
                elif heavy:
                    b.block(
                        polar(theta, r),
                        (floor + h) / 2,
                        1.26 if cover != 8 else 0.84,
                        h - floor,
                        0.44,
                        theta + 0.54,
                        "e9e6dd",
                    )
                    for k in [-0.29, 0, 0.29]:
                        trim.block(
                            polar(theta + k / r, r + (-0.27 if inside else 0.27)),
                            (floor + h) / 2,
                            0.052,
                            h - floor,
                            0.115,
                            theta + 0.54,
                            "b5b0a6",
                        )
                else:
                    trim.block(polar(theta, r), (floor + h) / 2, 0.104, h - floor, 0.29, theta + 0.54, "c4ced0")
        if i == 6:
            b.rim(slab, h + 0.12, 0.61, 0.23, "dfded7", 0.49)
        if not bridge and i < 6 and ends[i + 1] != ends[i]:
            x, y = (s, s + 0.127) if s < 0 else (e - 0.127, e)
            b.prism(profile(x, y, r1 + 0.85, r2 - 0.9), h + 0.13, h + 0.58, "dedbd3", "748953")
            for r in [r1 + 1.3, r2 - 1.4]:
                b.prism(profile(x, y, r, r + 0.67), h + 0.58, h + 0.98, "567444", "92a257")
            railing(trim, arc(x, y, r1 - 0.5), h + 0.12)

    for side in [-1, 1]:
        for i, end in enumerate(ends):
            t = 0.246
            s, e = sorted([t * side, end * side])
            segment(i, s, e, 42 if i else 43.1, 62.6 if i < 5 else 61.4, False)
        screen = profile(*sorted([0.375 * side, 0.857 * side]), 47.6, 57.7)
        b.prism(screen, levels[-1], levels[-1] + 2.48, "9099a4", "ced0d2", roof="Roof")
        for k in range(7):
            trim.rim(screen, levels[-1] + 0.23 + 0.34 * k, 0.11, 0.18, SILVER)
    # The top two levels are read as one glazed gallery in the entrance elevation.
    segment(4, -0.247, 0.247, 39.6, 67.2, True)
    segment(5, -0.247, 0.247, 39.6, 67.2, False)
    segment(6, -0.247, 0.247, 39.6, 67.2, False)
    for i in [-1, 1]:
        for j in [47, 57, 65]:
            p = pt(i * 10.6, -j)
            b.prism(ellipse(p, 2.5, 3.7, 0.54, 22), 0.06, 0.64, "d2cbb9", "799244")
            b.prism(ellipse(p, 2.15, 3.2, 0.54, 22), 0.63, 1.18, "5a7844", "819542")


def library(b, trim, a):
    # Sweep both skins along surveyed wall segments. The vault has a complete
    # underside; the eye is a gap in the fins with curtain glazing behind it.
    c = a["center"]
    theta = 0.508
    uv = inverse(c, theta)
    pt = axes(c, theta)
    r = [uv(p) for p in a["rings"][0]]
    # Ends are chamfered. Split at the two short end walls.
    front_pts = sorted([p for p in r if p[1] > 0])
    rear_pts = sorted([p for p in r if p[1] < 0])

    def facade(x, front, t=0):
        chain = front_pts if front else rear_pts
        for (u, y), (w, v) in zip(chain, chain[1:]):
            if u <= x <= w and w > u:
                return pt(x, y + (v - y) * (x - u) / (w - u) + (t if front else -t))
        raise ValueError(f"Library station {x} outside facade")

    def vault(x):
        return 9.25 * sqrt(max(0, 1 - ((x - 2.35) / 13.75) ** 2))

    h = a["height"]
    ring = clockwise(a["rings"][0])
    for front in [True, False]:
        xs = sorted(
            set(
                [2.35 + 13.75 * cos(pi * j / 56) for j in range(57)]
                + [x for x, y in (front_pts if front else rear_pts)]
            )
        )

        def f(x, y, t=0):
            return at(facade(x, front, t), y)

        for l, x in zip(xs, xs[1:]):
            a0, a1 = f(l, vault(l)), f(l, h)
            b0, b1 = f(x, vault(x)), f(x, h)
            pts = [a0, a1, b1, b0]
            coords = [(l / 19, vault(l) * 5 / h), (l / 19, 5), (x / 19, 5), (x / 19, vault(x) * 5 / h)]
            if front:
                pts, coords = pts[::-1], coords[::-1]
            b.face(pts, "eef4ff", "Glass", coords)
            if vault(x) + vault(l) > 0:
                b.face(
                    [
                        f(l, vault(l), 1.1),
                        f(l, vault(l) + 0.87, 1.1),
                        f(x, vault(x) + 0.87, 1.1),
                        f(x, vault(x), 1.1),
                    ],
                    WHITE,
                )
                b.face([f(l, vault(l), 1.1), a0, b0, f(x, vault(x), 1.1)], WHITE)
                if front:
                    b.face([a0, b0, at(facade(x, False), vault(x)), at(facade(l, False), vault(l))], "e0d4c0")

        def eye(x):
            return 5.85 * sqrt(max(0, 1 - ((x + 16.5) / 12.1) ** 2)) if front else 0

        def scoop(x):
            return h - 5.4 * sqrt(max(0, 1 - ((x - 31.5) / 12.35) ** 2))

        # Fins are shadow-casting solids with a top recess on the east side.
        for i in range(-43, 44):
            x = i * 1.08
            bottom = vault(x) + (0.38 if vault(x) else 0.1)
            top = scoop(x)
            cut = eye(x)
            for low, high in [(bottom, 16.7 - cut), (16.7 + cut, top)] if cut else [(bottom, top)]:
                if high <= low:
                    continue
                a1, a2 = facade(x, front, -0.05), facade(x + 0.34, front, 0.98)
                b.beam(a1, a2, (low + high) / 2, 0.156, high - low, "dee1df")
        if front:
            for j in range(96):

                def oval(k, out, t):
                    w = k * tau / 96
                    return f(-16.5 + (12.1 + out) * cos(w), 16.7 + (5.85 + out) * sin(w), t)

                b.face([oval(j, 0, 0), oval(j, 0, 1.19), oval(j + 1, 0, 1.19), oval(j + 1, 0, 0)], SILVER)
                b.face(
                    [oval(j, 0, 1.2), oval(j, 0.41, 1.2), oval(j + 1, 0.41, 1.2), oval(j + 1, 0, 1.2)], WHITE
                )
            for j in range(-9, 10):
                x = -16.5 + j * 1.26
                trim.block(facade(x, True, 0.24), 16.7, 0.115, 2 * eye(x), 0.17, theta, WHITE)
            for j in range(-5, 6):
                width = 12.1 * sqrt(1 - (j / 5.85) ** 2)
                strip = [facade(-16.5 + width * (i / 7 - 1), True, 0.27) for i in range(15)]
                for p, q in zip(strip, strip[1:]):
                    trim.beam(p, q, 16.7 + j, 0.14, 0.083, "e2e2dd")
        for i in range(48):
            x0, x1 = [31.5 - 12.35 * cos(k * pi / 48) for k in (i, i + 1)]
            b.face(
                [
                    f(x0, scoop(x0), 1.06),
                    f(x0, scoop(x0) - 0.32, 1.06),
                    f(x1, scoop(x1) - 0.32, 1.06),
                    f(x1, scoop(x1), 1.06),
                ],
                WHITE,
            )
    for p, q in pairs(ring):
        if uv(p)[1] * uv(q)[1] < 0:
            b.wall([p, q], 0, h, mat="Glass", repeat=5, closed=False)
    # Use the five visible bands plus a stepped roof envelope. The official
    # floor count alone does not establish the internal layout.
    b.cap(ring, h, "bbc2c9", mat="Roof")
    b.rim(ring, h - 0.18, 0.65, 0.38, WHITE)
    for x in (-30, 31):
        light = ellipse(pt(x, -2.5), 11.3, 4.32, theta, 48)
        b.prism(light, h, h + 2.96, "bfc6ce", "899fb0")
        b.rim(light, h + 2.84, 0.34, 0.4, WHITE)
        for p, q in pairs(light):
            trim.beam(p, q, h + 2.15, 0.19, 0.34, "dddddb")
            trim.block(p, h + 1.51, 0.14, 3, 0.15, 0, WHITE)
        for j in range(-8, 9):
            trim.block(
                pt(x + 1.2 * j, -2.5), h + 2.99, 0.095, 0.11, 8.4 * sqrt(1 - (j / 9) ** 2), theta, SILVER
            )


def gardens(b, trim, a, layout):
    frame = axes((0, 0), 0.54)
    ground = 6.3
    deck = 12.25
    outer, hole, lens = map(clockwise, a["rings"])
    # Continuous concourse over the meandering canal, with a genuine atrium.
    b.cap(outer, deck, "e8e3d6", [hole, lens], mat="Roof")
    b.cap(outer, ground, "a89275", [hole, lens], flip=True)
    for i, r in enumerate([outer, hole, lens]):
        b.wall(r, ground, deck - 0.2, mat="Glass", pitch=14)
        for z in [ground - 0.1, deck - 0.6]:
            b.rim(r, z, 0.66, 1.57, WHITE)
        b.rim(r, deck, 0.9, 0.17, SILVER)
        if i < 2:
            for pt, length, theta in edges(r):
                for j in range(max(1, round(length / 1.42))):
                    trim.block(
                        pt(j * 1.42, 0), (ground + deck) / 2, 0.112, deck - ground, 0.44, theta, "c9d8d6"
                    )
            railing(trim, r + r[:1], deck)
    # Buildings facing the water below the main circulation deck.
    for i, (x, y, w, d, angle) in enumerate(
        [
            (-135, 35, 10.7, 11, 0.69),
            (-137, 1, 16.9, 18.5, 0.89),
            (-90, 13, 14.7, 17.5, 0.68),
            (-93, -40, 17, 23, 0.91),
            (-94, -71, 8, 10.3, -0.12),
        ]
    ):
        c = frame(x, y)
        floor = ellipse(c, w, d, angle)
        b.wall(floor, 0.08, ground, mat="Glass", pitch=16)
        b.rim(floor, 0.12, 0.33, 0.65, "aeaea4")
        for j in range(0, 48, 3):
            b.block(floor[j], ground / 2, 0.35, ground, 0.34, 0, WHITE)
        if i == 3:
            continue
        turf = ellipse(c, w * 0.96, d * 0.98, angle)
        b.prism(turf, deck + 0.02, deck + 0.26, "d0c9b9", "83aa51", roof="Garden")
        pt = axes(c, angle)
        if i in (1, 2):
            b.rim(ellipse(c, w * 0.73, d * 0.77, angle), deck + 0.23, 0.09, 3.65, "bb7255")
            b.block(c, deck + 0.32, w * 0.94, 0.07, 1.68, angle, "ddcfaf")
            for k in range(12):
                sh = pt(w * 0.43 * cos(k * 2.4), d * 0.42 * sin(k * 2.4))
                trim.prism(
                    ellipse(sh, 0.63 + (k % 3) * 0.27, n=7),
                    deck + 0.34,
                    deck + 0.74 + (k % 4) * 0.21,
                    "547537",
                    "91a44e",
                )
        if i == 0:
            for j in range(7):
                radius = 4.85 + j * 0.86
                arc = [
                    pt(radius * cos(0.93 * pi * k / 22), radius * sin(0.93 * pi * k / 22)) for k in range(23)
                ]
                for p, q in zip(arc, arc[1:]):
                    b.beam(p, q, deck + 0.39 + j * 0.28, 0.95, 0.38, "b56a49")
    c = frame(-93, -40)
    for r, z, w in [
        (ellipse(c, 19.1, 24, 0.95), deck + 0.18, 2.25),
        (ellipse(c, 17.2, 21.8, 0.95), deck + 0.4, 0.58),
    ]:
        b.rim(r, z, 0.22, w, WHITE)
    drum = ellipse(c, 16.3, 21.1, 0.92, 64)
    b.wall(drum, deck, 16.55, mat="Glass", pitch=16)
    b.prism(inset(drum, -0.84), 16.48, 17.24, WHITE, "809f4b", WOOD, "Garden")
    b.rim(drum, 17, 0.54, 0.22, WHITE)
    crown = ellipse(c, 8.84, 12.5, 0.98, 64)
    b.prism(crown, 17.15, a["height"], "d7d4cb", "d0d3d3", roof="Roof")
    b.rim(crown, a["height"] - 0.25, 0.42, 0.46, WHITE)
    for p in crown:
        trim.block(p, 18.8, 0.18, 3.3, 0.16, 0, WHITE)
    for p, q in layout["hallLinks"]:
        theta = atan2(q[1] - p[1], q[0] - p[0])
        pt = axes(p, theta)
        length = hypot(p[0] - q[0], p[1] - q[1])
        b.beam(p, q, ground + 0.08, 6.7, 0.62, WHITE)
        b.beam(p, q, deck - 0.18, 6.92, 0.54, WHITE)
        for d in [-3.03, 3.03]:
            b.beam(pt(0, d), pt(length, d), deck + 0.4, 0.57, 0.64, "7d984c")
            b.beam(pt(0, d), pt(length, d), ground + 0.82, 0.29, 0.92, "b5b5b0")
            for j in range(1, int(length), 4):
                b.block(pt(j, d), 9.2, 0.23, 5.75, 0.28, theta, SILVER)
            railing(trim, [pt(0, d), pt(length, d)], deck)
    for p, q in [
        ((-168, -111), (-164, -119)),
        ((-62, -112), (-68, -119)),
        ((-147, 85), (-151, 123)),
        ((-78, 96), (-68, 118)),
    ]:
        b.beam(frame(*p), frame(*q), 6.32, 5.25, 0.6, WHITE)
        for d in [-2.41, 2.41]:
            b.beam(frame(p[0] + d, p[1]), frame(q[0] + d, q[1]), 7, 0.22, 0.99, SILVER)


def activity(b, trim, a):
    ring = clockwise(a["rings"][0])
    # Site photo from the street: a tall, straight hall to the north and a
    # planted wedge falling all the way to the pavement at the east tip.
    start, _, angle = max(edges(ring), key=lambda e: e[1])
    pt = axes(start(0, 0), angle)
    uv = inverse(start(0, 0), angle)
    apex = max(ring, key=lambda p: uv(p)[0])
    tip, side = uv(apex)

    def cut(p):
        u, v = uv(p)
        return v - (u - 22) * side / (tip - 22)

    hall = clip(ring, lambda p: -cut(p))
    ramp = clip(ring, cut)
    high = a["height"]

    def surface(p):
        u, _ = uv(p)
        return max(0.65, min(high - 0.72, 13.05 - (u - 29) * (12.4 / (tip - 29))))

    # A separate blade of glass rises above the accessible green roof.
    for outline, roof, turf in [(hall, lambda p: high, False), (ramp, surface, True)]:
        b.wall(outline, 0.07, roof, mat="Glass", repeat=2, pitch=22)
        lip = inset(outline, -0.86 if turf else -1.35)
        b.prism(
            lip,
            lambda p: roof(p) - 0.36,
            lambda p: roof(p) + 0.23,
            WHITE,
            "80994e" if turf else "d3d5d4",
            WOOD,
            "Roof" if not turf else "Garden",
        )
        b.wall(lip, lambda p: roof(p) + 0.21, lambda p: roof(p) + 0.67, "e6e1d4")
        for local, w, theta in edges(outline):
            n = max(1, round(w / 0.72))
            for j in range(n):
                p = local(w * (j + 0.5) / n, -0.37)
                z = roof(p) - 0.48
                base = 3.35 if 14 < w < 46 and n * 0.3 < j < n * 0.69 and z > 5 else 0.25
                if z <= base:
                    continue
                # The interior dividing face of the wedge abuts the taller hall.
                if w > 50 or w < 4:
                    # Alternate clusters of full-height and recessed louvres.
                    if j % 17 in (0, 1, 2, 7, 8) and z > 6:
                        base += 2.7
                if abs(cut(p)) < 0.5:
                    if turf:
                        continue
                    base = surface(p) + 0.24
                    if z <= base:
                        continue
                b.block(p, (base + z) / 2, 0.155, z - base, 1.0, theta + 0.28, "be9b64" if j % 4 else "947653")
                trim.block(
                    local(w * (j + 0.5) / n, -0.89), (base + z) / 2, 0.094, z - base, 0.072, theta, "ecd2a8"
                )
    # The winding path follows the ramp, never the horizontal roof.
    route = [
        (1, 11),
        (16, 15),
        (32, 14),
        (45, 21),
        (56, 29),
        (68, 30),
        (77, 27),
        (92, 30),
        (103, 37),
        (114, 40),
        (126, 39),
        (138, 39),
    ]
    # Smooth the bends between the photo-derived control points.
    for _ in range(3):
        route = (
            [route[0]] + [lerp(a, b, t) for a, b in zip(route, route[1:]) for t in (0.25, 0.75)] + [route[-1]]
        )
    for p, q in zip(route, route[1:]):
        for w, h, col in [(1.17, 0.265, "bab19d"), (0.89, 0.29, "e4dabf")]:
            b.face(
                [
                    at(pt(u, v + d), lambda r: surface(r) + h)
                    for (u, v), d in [(p, w), (q, w), (q, -w), (p, -w)]
                ],
                col,
            )
        if 18 < p[0] < 105 and int(p[0]) % 4 == 0:
            patch = ellipse(pt(p[0], p[1] + 4.6), 2.6, 1.1, angle + 0.24, 11)
            trim.prism(patch, lambda x: surface(x) + 0.22, lambda x: surface(x) + 0.48, "687a39", "738a34")
    for u in range(50, 113, 3):
        trim.beam(pt(u, 0.52), pt(u, (u - 22) * side / (tip - 22) - 0.92), high + 0.26, 0.09, 0.08, "b0b5b8")
    # A pavilion at the rounded end visible in the activity center photo.
    canopy = ellipse(pt(-4, 23.2), 6.7, 3.75, angle, 32)
    b.prism(canopy, 3.66, 4.04, WHITE, "cdcac4", WOOD)
    for d in [-4.5, 4.5]:
        b.block(pt(-4 + d, 24.8), 1.88, 0.36, 3.75, 0.36, angle, SILVER)


def c11(b, trim, a):
    # South elevation in the July 2026 site photograph: a recessed glazed
    # base under four storeys of uninterrupted white vertical blades.
    r = a["rings"][0]
    high = a["height"]
    plinth = 8
    lower = inset(r, 3.05)
    # Fan of paths and three landscaped beds in front of the colonnade.
    # Local axes align to the chord between the two ends of the facade.
    pt = axes(a["center"], 0.54)
    walk = [(-65, 9), (-36, 17), (-8, 20.4), (27, 19.4), (55, 14.7), (74, 7.8)]
    walk = [pt(x, y) for x, y in walk]
    for p, q in zip(walk, walk[1:]):
        b.beam(p, q, 0.235, 6, 0.085, "d5d2c5")
    for side0 in (-1, 1):
        pts = [pt(side0 * u, v) for u, v in [(39, 17), (26, 23), (19, 30), (11, 35)]]
        for p, q in zip(pts, pts[1:]):
            b.beam(p, q, 0.26, 2.68, 0.056, "d7d2c3")
    for u, w, v, ang in [(0, 17, 28, 0.54), (-43, 15, 23, 0.82), (43, 15, 23, 0.26)]:
        rim = ellipse(pt(u, v), w, 5.5, ang, 28)
        b.prism(rim, 0.25, 0.49, "c9c5b7", "87a651", roof="Garden")
    b.wall(lower, 0.05, plinth, mat="Glass", pitch=20)
    b.cap(r, plinth, "c5b9a3", flip=True)
    b.rim(r, plinth - 0.45, 0.59, 1.6, WHITE)
    b.wall(r, plinth, high - 0.32, mat="Glass", pitch=22, repeat=a["floors"] - 1)
    b.cap(r, high - 0.32, "cbd1d0", mat="Roof")
    b.rim(r, high - 0.63, 0.63, 1.82, WHITE)
    for pt, length, theta in edges(r):
        if length < 2.5:
            continue
        columns = max(1, round(length / 9.3))
        for j in range(columns):
            b.block(pt((j + 0.5) * length / columns, 1.1), plinth / 2, 0.68, plinth, 0.84, theta, "c0c0ba")
        bays = max(1, round(length / 3.15))
        for k in range(bays):
            x = k * length / bays
            b.block(pt(x, -0.29), (plinth + high) / 2, 0.62, high - plinth, 1.22, theta, WHITE)
            trim.block(pt(x + 0.2, -0.89), (plinth + high) / 2, 0.097, high - plinth, 0.071, theta, "c5ccca")
            trim.block(
                pt(x + 0.5 * length / bays, -0.17),
                (plinth + high) / 2,
                0.12,
                high - plinth,
                0.34,
                theta,
                "a2aeb3",
            )
        for k in range(1, a["floors"] - 1):
            z = plinth + k * (high - plinth) / (a["floors"] - 1)
            b.block(pt(length / 2, -0.08), z, length, 0.28, 0.38, theta, "9ca7ad")
        if length > 20:
            # Soffit lines across the deep entrance overhang.
            for u in range(2, int(length), 2):
                trim.block(pt(u, 1.74), plinth - 0.17, 0.14, 0.12, 3.31, theta, "978b78")
            trim.block(pt(length / 2, 1.42), high - 0.26, length, 0.13, 0.66, theta, "a8adae")


def sundial(b, trim, layout):
    # Four lofts. Each has an elliptical cross-section that twists along a
    # cubic centreline, rather than a silhouette extrusion.
    from mathutils import Vector

    base = layout["redBird"]
    pt = axes(base, 0.54)
    shapes = [
        (
            [
                (-0.18, -0.02, 1.33, 0.57),
                (-1.08, -0.15, 2.52, 0.86),
                (-1.17, -0.13, 3.94, 0.73),
                (-0.92, -0.06, 5.61, 0.48),
                (-1.06, 0, 7.46, 0.23),
                (-1.67, -0.18, 8.76, 0.01),
            ],
            "e1001c",
            1,
        ),
        (
            [
                (0.04, 0.1, 1.35, 0.35),
                (0.86, 0.19, 1.54, 0.68),
                (1.78, 0.45, 2.01, 0.48),
                (2.28, 0.67, 2.99, 0.014),
            ],
            "ef1424",
            -1,
        ),
        (
            [(0, -0.1, 1.32, 0.41), (0.5, -0.64, 2, 0.48), (1.09, -1, 2.82, 0.23), (1.31, -1.19, 3.75, 0.01)],
            "cc0019",
            1,
        ),
        (
            [(0, 0, 1.32, 0.36), (-0.15, 0.67, 2.18, 0.44), (-0.08, 0.86, 3, 0.24), (0.31, 0.97, 3.83, 0.015)],
            "b50017",
            -1,
        ),
    ]
    for pts, col, hand in shapes:
        line = list(map(Vector, pts))

        def curve(s):
            u = max(0, min(0.999999, s)) * (len(line) - 1)
            i = int(u)
            t = u - i
            v, w, x, y = [line[max(0, min(len(line) - 1, j))] for j in (i - 1, i, i + 1, i + 2)]
            return (
                w
                + (x - v) * (0.5 * t)
                + (2 * v - 5 * w + 4 * x - y) * (0.5 * t * t)
                + (3 * w - v - 3 * x + y) * (0.5 * t * t * t)
            )

        prev = []
        for i in range(52):
            t = i / 51
            x, y, z, width = curve(t)
            dx, dy, dz, _ = curve(t + 0.003) - curve(t - 0.003)
            pitch = atan2(dx, dz)
            twist = hand * (0.83 - 0.57 * t)
            ring = []
            for j in range(16):
                u = width * cos(j * tau / 16)
                v = width * 0.18 * sin(j * tau / 16)
                r = u * cos(twist) - v * sin(twist)
                ring.append(at(pt(x + r * cos(pitch), y + u * sin(twist) + v * cos(twist)), z - r * sin(pitch)))
            if prev:
                for (p, q), (s, w) in zip(pairs(prev), pairs(ring)):
                    b.face([p, s, w, q], col, "Enamel")
            prev = ring
    for i in range(13):
        t = i / 13
        trim.beam(
            pt(0.23 + 0.94 * t, 0.21 - 1.42 * t),
            pt(0.32 + 0.95 * t, 0.25 - 1.42 * t),
            2.15 + t * t * 1.64,
            0.043,
            0.055,
            "efcd88",
        )
