"""Example: a made-up coffee shop opens up, gets furnished piece by piece and closes again at night.

Metres. x: left to right seen from the street, y: street to back, z: up. Copy this file for a new video, then
replace the sizes with real ones (floor plan, facade photo) and mark every guess as a guess.
"""
import math

import bpy

from kit.motion import in_out, out_cubic, phase
from kit.parts import LAYER, Material, Part, glow_socket, mat, tiled, wall
from kit.stage import Film, Shot

WIDTH, DEPTH, HEIGHT = 5.2, 4.2, 2.7
SKIN, WALL = 0.11, 0.14          # outer skin, total wall thickness
FLOOR = 0.02
STREET = -0.2
COUNTER = 1.07
SHELF_TOP = 0.95
BACK = DEPTH - WALL              # inner face of the back wall
TABLES = ((1.35, 1.15), (3.95, 1.45))

Mats = dict[str, Material]


def materials() -> Mats:
    return {
        'green': mat('green', '#2F5D50', 0.7),
        'cream': mat('cream', '#F3EADB', 0.8),
        'wood': mat('wood', '#B98555', 0.55),
        'oak': mat('oak', '#D9AE7C', 0.5),
        'dark': mat('dark', '#2A2724', 0.5, 0.2),
        'clay': mat('clay', '#C8643C', 0.55),
        'steel': mat('steel', '#C9CDD2', 0.25, 0.9),
        'white': mat('white', '#FBF7F0', 0.4),
        'concrete': mat('concrete', '#BDB7AB', 0.9),
        'floor': tiled('floor', '#E6DACB', '#C6B7A3', 0.4),
        'paving': tiled('paving', '#C9C3B7', '#A29B8D', 0.8, 0.85, 0.04, 0.015),
        'glass': mat('glass', '#F6E3C2', 0.12, 0.0, 0.1, '#FFC878', 0.3),
        'case': mat('case', '#DCEBEA', 0.08, 0.0, 0.0, None, 0.25),
        'coffee': mat('coffee', '#5A3A26', 0.6),
        'bread': mat('bread', '#D9964A', 0.7),
        'leaf': mat('leaf', '#4F8A4B', 0.9),
        'leaf2': mat('leaf2', '#7FB069', 0.9),
        'bulb': mat('bulb', '#FFE7BF', 0.4, 0.0, 0.0, '#FFC36B'),
    }


def base(m: Mats) -> None:
    p = Part('base', 0.012)
    p.box((-0.12, -0.1, STREET - 0.02), (WIDTH + 0.12, DEPTH + 0.12, -0.02), m['concrete'])
    p.box((0.02, 0.02, -0.03), (WIDTH - 0.02, DEPTH - 0.02, FLOOR), m['floor'])
    p.box((-0.7, -2.1, STREET - 0.02), (WIDTH + 0.7, -0.1 - LAYER, -0.08), m['paving'])
    p.build()


def glazing(p: Part, m: Mats, axis: str, run: tuple[float, float], z: tuple[float, float], at: float, bars: int) -> None:
    """Frame, bars and glass that fill a wall opening; `at` is the middle of the wall."""
    (r0, r1), (z0, z1) = run, z

    def piece(a: float, b: float, low: float, high: float, half: float, material: Material) -> None:
        lo, hi = ((a, at - half, low), (b, at + half, high)) if axis == 'x' else ((at - half, a, low), (at + half, b, high))
        p.box(lo, hi, material)

    for i in range(bars + 1):
        a = r0 + (r1 - r0 - 0.06) * i / bars
        piece(a, a + 0.06, z0, z1, 0.05, m['dark'])
    for low in (z0, z1 - 0.06):
        piece(r0 + 0.01, r1 - 0.01, low, low + 0.06, 0.05 - LAYER, m['dark'])
    piece(r0 + 0.02, r1 - 0.02, z0 + 0.02, z1 - 0.02, 0.008, m['glass'])


def walls(m: Mats) -> bpy.types.Object:
    """Back and side walls: green outside, cream inside."""
    p = Part('walls', 0.008)
    side = [(1.0, 3.0, 0.95, 2.1)]
    wall(p, 'x', (0.0, WIDTH), (DEPTH - SKIN, DEPTH), (0.0, HEIGHT), m['green'])
    wall(p, 'x', (WALL, WIDTH - WALL), (BACK, DEPTH - SKIN), (0.0, HEIGHT), m['cream'])
    for outer, inner in (((0.0, SKIN), (SKIN, WALL)), ((WIDTH - SKIN, WIDTH), (WIDTH - WALL, WIDTH - SKIN))):
        wall(p, 'y', (SKIN, DEPTH - SKIN), outer, (0.0, HEIGHT), m['green'], side)
        wall(p, 'y', (SKIN, DEPTH - SKIN), inner, (0.0, HEIGHT), m['cream'], side)
        glazing(p, m, 'y', (1.0, 3.0), (0.95, 2.1), (outer[0] + outer[1]) / 2, 3)
    return p.build()


def front(m: Mats) -> bpy.types.Object:
    """Street facade with window, door and striped awning; lifts away to show the inside."""
    p = Part('front', 0.008)
    window, door = (0.55, 3.05, 0.7, 2.1), (3.6, 4.55, 0.0, 2.15)
    wall(p, 'x', (0.0, WIDTH), (0.0, SKIN - LAYER), (0.0, HEIGHT), m['green'], [window, door])
    wall(p, 'x', (WALL + LAYER, WIDTH - WALL - LAYER), (SKIN - LAYER, WALL), (0.0, HEIGHT), m['cream'], [window, door])
    glazing(p, m, 'x', window[:2], window[2:], 0.05, 3)
    glazing(p, m, 'x', door[:2], (0.03, 2.15), 0.05, 1)
    p.box((4.36, -0.05, 0.95), (4.4, -0.01, 1.35), m['steel'])
    stripes = 11
    for i in range(stripes):
        a, b = 0.1 + (WIDTH - 0.2) * i / stripes, 0.1 + (WIDTH - 0.2) * (i + 1) / stripes
        color = m['clay'] if i % 2 == 0 else m['white']
        p.prism([(-LAYER, 2.52), (-LAYER, 2.56), (-0.85, 2.27), (-0.85, 2.23)], a, b, color)
        p.box((a, -0.87, 2.09), (b, -0.852, 2.272), color)
    return p.build()


def roof(m: Mats) -> bpy.types.Object:
    p = Part('roof', 0.01)
    x0, x1, y0, y1, z = -0.08, WIDTH + 0.08, -0.08, DEPTH + 0.08, HEIGHT + 0.01
    p.box((x0, y0, z), (x1, y1, z + 0.15), m['cream'])
    for lo, hi in (((x0, y1 - 0.12), (x1, y1)), ((x0, y0 + 0.12), (x0 + 0.12, y1 - 0.12)), ((x1 - 0.12, y0 + 0.12), (x1, y1 - 0.12))):
        p.box((*lo, z + 0.15), (*hi, z + 0.4), m['cream'])
    p.box((x0, y0, z + 0.15), (x1, y0 + 0.12, z + 0.72), m['green'])
    p.box((x0 - 0.03, y0 - 0.03, z + 0.72), (x1 + 0.03, y0 + 0.15, z + 0.77), m['cream'])
    p.box((3.4, 2.4, z + 0.15), (4.4, 3.2, z + 0.65), m['steel'])
    p.cylinder((3.9, 2.8, z + 0.66), 0.28, 0.05, 'z', m['dark'], 24)
    # Round sign with a cup on it.
    cx, cz = 1.8, z + 0.52
    p.cylinder((cx, y0 - 0.05, cz), 0.5, 0.09, 'y', m['cream'], 40)
    p.cylinder((cx, y0 - 0.05, cz), 0.55, 0.07, 'y', m['dark'], 40)
    p.cylinder((cx - 0.03, y0 - 0.16, cz - 0.06), 0.13, 0.26, 'z', m['clay'], 28, 0.2)
    p.cylinder((cx - 0.03, y0 - 0.16, cz + 0.066), 0.17, 0.012, 'z', m['coffee'], 28)
    for lo, hi in (((0.14, 0.0), (0.27, 0.035)), ((0.12, -0.12), (0.25, -0.085)), ((0.235, -0.1), (0.27, 0.02))):
        p.box((cx + lo[0], y0 - 0.18, cz + lo[1]), (cx + hi[0], y0 - 0.14, cz + hi[1]), m['clay'])
    return p.build()


def bar(m: Mats) -> bpy.types.Object:
    p = Part('bar', 0.01)
    p.box((0.7, 2.3, FLOOR), (3.7, 2.8, COUNTER - 0.07), m['green'])
    for i in range(24):
        x = 0.74 + i * 0.123
        p.box((x, 2.27, 0.1), (x + 0.085, 2.3 - LAYER, COUNTER - 0.1), m['wood'])
    p.box((0.62, 2.2, COUNTER - 0.07), (3.78, 2.88, COUNTER), m['oak'])
    p.box((0.4, BACK - 0.48, FLOOR), (3.9, BACK - LAYER, SHELF_TOP - 0.05), m['cream'])
    for i in range(5):
        x = 0.44 + i * 0.69
        p.box((x, BACK - 0.5, 0.1), (x + 0.65, BACK - 0.48 - LAYER / 2, SHELF_TOP - 0.1), m['oak'])
    p.box((0.36, BACK - 0.54, SHELF_TOP - 0.05), (3.94, BACK - LAYER, SHELF_TOP), m['wood'])
    return p.build()


def shelves(m: Mats) -> bpy.types.Object:
    """Wall shelves with cups and jars, menu board on the right."""
    p = Part('shelves', 0.006)
    for z in (1.72, 2.12):
        p.box((0.7, BACK - 0.26, z), (3.6, BACK - LAYER, z + 0.04), m['wood'])
        for i in range(13):
            x, tall = 0.85 + i * 0.215, (i + (z > 2)) % 3 == 0
            if tall:
                p.cylinder((x, BACK - 0.13, z + 0.15), 0.07, 0.22, 'z', m['coffee'] if i % 2 else m['clay'], 16)
                p.cylinder((x, BACK - 0.13, z + 0.275), 0.075, 0.03, 'z', m['oak'], 16)
            else:
                p.cylinder((x, BACK - 0.13, z + 0.085), 0.045, 0.09, 'z', m['white'], 16, 0.065)
    p.box((4.08, BACK - 0.05, 1.1), (4.92, BACK - LAYER, 2.25), m['wood'])
    p.box((4.13, BACK - 0.06, 1.15), (4.87, BACK - 0.05 - LAYER, 2.2), m['dark'])
    for i, length in enumerate((0.34, 0.56, 0.48, 0.56, 0.4, 0.52)):
        z = 2.06 - i * 0.15
        p.box((4.2, BACK - 0.07, z), (4.2 + length, BACK - 0.06 - LAYER / 2, z + (0.06 if i == 0 else 0.03)), m['clay'] if i == 0 else m['cream'])
    return p.build()


def machine(m: Mats) -> bpy.types.Object:
    """Espresso machine with two groups, grinder next to it."""
    p, y, z = Part('machine', 0.015, 3), BACK - 0.44, SHELF_TOP
    p.box((0.8, y, z + 0.02), (1.75, y + 0.38, z + 0.12), m['steel'])
    p.box((0.84, y + 0.17, z + 0.1), (1.71, y + 0.37, z + 0.36), m['steel'])
    p.box((0.78, y + 0.02, z + 0.34), (1.77, y + 0.39, z + 0.56), m['clay'])
    p.box((0.82, y + 0.05, z + 0.565), (1.73, y + 0.36, z + 0.58), m['steel'])
    for x in (1.06, 1.49):
        p.cylinder((x, y + 0.1, z + 0.315), 0.055, 0.07, 'z', m['steel'], 20)
        p.cylinder((x, y - 0.03, z + 0.3), 0.018, 0.2, 'y', m['dark'], 12)
        p.cylinder((x, y + 0.1, z + 0.165), 0.032, 0.08, 'z', m['white'], 16, 0.045)
    for i in range(6):
        p.cylinder((0.91 + i * 0.145, y + 0.2, z + 0.62), 0.04, 0.08, 'z', m['white'], 16, 0.055)
    x = 2.15
    p.box((x - 0.1, y + 0.08, z), (x + 0.1, y + 0.34, z + 0.36), m['dark'])
    p.cylinder((x, y + 0.2, z + 0.48), 0.05, 0.22, 'z', m['coffee'], 20, 0.12)
    p.cylinder((x, y + 0.2, z + 0.605), 0.125, 0.025, 'z', m['dark'], 20)
    return p.build()


def counter_goods(m: Mats) -> bpy.types.Object:
    """Pastry case and a tray of cups on the counter."""
    p, z = Part('goods', 0.006), COUNTER
    p.box((2.5, 2.36, z), (3.45, 2.76, z + 0.05), m['wood'])
    p.box((2.52, 2.38, z + 0.05), (3.43, 2.74, z + 0.36), m['case'])
    p.box((2.5, 2.36, z + 0.36), (3.45, 2.76, z + 0.39), m['wood'])
    for i in range(5):
        p.blob((2.62 + i * 0.175, 2.52, z + 0.1), 0.07, m['bread'], 0.7)
        p.blob((2.62 + i * 0.175, 2.64, z + 0.1), 0.06, m['coffee'] if i % 2 else m['clay'], 0.75)
    p.box((1.0, 2.4, z), (1.6, 2.7, z + 0.02), m['dark'])
    for i in range(4):
        p.cylinder((1.1 + i * 0.133, 2.55, z + 0.065), 0.035, 0.09, 'z', m['white'], 16, 0.05)
        p.cylinder((1.1 + i * 0.133, 2.55, z + 0.1), 0.042, 0.012, 'z', m['coffee'], 16)
    return p.build()


def table(m: Mats, k: int) -> list[bpy.types.Object]:
    """Round table and three stools, built around the origin and then placed."""
    top = Part(f'table_{k}', 0.01)
    top.cylinder((0, 0, 0.72), 0.44, 0.045, 'z', m['oak'], 40)
    top.cylinder((0, 0, 0.36), 0.035, 0.68, 'z', m['dark'], 16)
    top.cylinder((0, 0, 0.02), 0.24, 0.036, 'z', m['dark'], 32)
    for a in (0.6, 3.4):
        cx, cy = 0.2 * math.cos(a), 0.2 * math.sin(a)
        top.cylinder((cx, cy, 0.79), 0.04, 0.085, 'z', m['white'], 16, 0.058)
        top.cylinder((cx, cy, 0.825), 0.05, 0.01, 'z', m['coffee'], 16)
    made = [top.build()]
    x, y = TABLES[k]
    made[0].location = (x, y, FLOOR)
    for i in range(3):
        a = 0.5 + k * 0.7 + i * 2 * math.pi / 3
        stool = Part(f'stool_{k}{i}', 0.01)
        stool.cylinder((0, 0, 0.45), 0.17, 0.06, 'z', m['clay'], 28)
        for q in range(4):
            b = math.pi / 4 + q * math.pi / 2
            stool.cylinder((0.11 * math.cos(b), 0.11 * math.sin(b), 0.21), 0.014, 0.42, 'z', m['dark'], 10)
        made.append(stool.build())
        made[-1].location = (x + 0.68 * math.cos(a), y + 0.68 * math.sin(a), FLOOR)
    return made


def plant(m: Mats, name: str, size: float) -> bpy.types.Object:
    p = Part(name)
    p.cylinder((0, 0, 0.16 * size), 0.12 * size, 0.32 * size, 'z', m['clay'], 24, 0.17 * size)
    for i in range(7):
        a, r = i * 2.4, 0.13 * size * (i % 3)
        p.blob((r * math.cos(a), r * math.sin(a), (0.5 + 0.09 * i) * size), (0.21 - 0.012 * i) * size, m['leaf' if i % 2 else 'leaf2'], 0.9)
    return p.build()


def lamps(m: Mats) -> tuple[bpy.types.Object, list[tuple[float, float, float]]]:
    """Rail with three pendant lamps over the counter; returns the lamp positions."""
    p, y = Part('lamps', 0.005), 2.5
    p.box((WALL + LAYER, y - 0.025, 2.5), (WIDTH - WALL - LAYER, y + 0.025, 2.55), m['dark'])
    spots = [(x, y, 1.9) for x in (1.2, 2.2, 3.2)]
    for x, _, z in spots:
        p.cylinder((x, y, 2.27), 0.008, 0.47, 'z', m['dark'], 8)
        p.cylinder((x, y, z + 0.1), 0.19, 0.17, 'z', m['clay'], 28, 0.05)
        p.blob((x, y, z), 0.075, m['bulb'], 1.0, 3)
    return p.build(), spots


def build(film: Film) -> None:
    """Order of the video. Beat times come from beats.json, which comes from the narration."""
    b, m = film.beats, materials()
    film.dusk = b['lampu'] - 0.1
    film.build_stage((WIDTH / 2, 1.6, 0.0), STREET)
    base(m)
    walls(m)

    def opened(t: float) -> float:
        return in_out(phase(t, b['buka'] - 0.35, 1.1)) * (1 - in_out(phase(t, b['jadi'] - 0.55, 1.0)))

    for layer, height in ((roof(m), 15.0), (front(m), 13.0)):
        film.lift(layer, lambda t, height=height: height * opened(t))
        film.add(layer, 'hide_render', -1, lambda t: opened(t) > 0.999)

    film.drop_in(bar(m), b['bar'], 3.2)
    film.drop_in(shelves(m), b['bar'] + 0.22, 2.6)
    film.drop_in(machine(m), b['mesin'], 2.2)
    film.drop_in(counter_goods(m), b['mesin'] + 0.45, 2.2)
    seats = [obj for k in range(len(TABLES)) for obj in table(m, k)]
    for i, obj in enumerate(seats):
        film.drop_in(obj, b['meja'] + i * 0.07, 2.8)
    for i, (x, y, z, size) in enumerate(((4.72, 3.55, FLOOR, 1.25), (0.42, 0.5, FLOOR, 1.0), (-0.25, -0.5, -0.08, 1.1), (4.95, -0.5, -0.08, 1.1))):
        pot = plant(m, f'plant_{i}', size)
        pot.location = (x, y, z)
        if i < 2:
            film.pop_in(pot, b['meja'] + 0.75 + i * 0.12)

    rail, spots = lamps(m)
    film.drop_in(rail, b['lampu'], 1.8)

    def lit(t: float) -> float:
        return out_cubic(phase(t, b['lampu'] + 0.3, 0.35))

    film.add(glow_socket(m['bulb']), 'default_value', -1, lambda t: 9.0 * lit(t))
    film.add(glow_socket(m['glass']), 'default_value', -1, lambda t: 0.06 + 1.3 * film.night(t))
    for i, (x, y, z) in enumerate(spots):
        film.lamp(f'pendant_{i}', (x, y, z - 0.12), '#FFC070', lambda t: 34 * lit(t))
    film.lamp('room', (2.6, 1.3, 2.2), '#FFD9A6', lambda t: 14 + 10 * film.night(t), 0.3)
    film.lamp('porch', (2.6, -0.6, 1.95), '#FFC070', lambda t: 26 * lit(t), 0.15)

    film.shots = [
        Shot(0.0, (2.55, 0.9, 1.6), 27, 15, 23.0, -1.4),
        Shot(b['buka'] - 0.35, (2.6, 1.7, 1.45), -16, 38, 20.5, 1.2, 1.4),
        Shot(b['mesin'] - 0.45, (2.05, 3.1, 1.55), 13, 26, 11.5, -1.4, 1.1),
        Shot(b['meja'] - 0.45, (2.65, 1.5, 1.35), -20, 40, 19.5, 1.4, 1.2),
        Shot(b['lampu'] - 0.3, (2.6, 2.0, 1.65), 8, 25, 17.5, -1.2, 1.3),
        Shot(b['jadi'] - 0.5, (2.55, 0.9, 1.6), 24, 13, 23.0, -1.0, 1.5),
    ]
    film.anchors = lambda t: {
        'bar': (2.2, 2.25, 0.85),
        'machine': (1.28, BACK - 0.42, 1.42),
        'grinder': (2.15, BACK - 0.24, 1.5),
        'table': (TABLES[1][0], TABLES[1][1], 0.76),
        'lamp': (2.2, 2.5, 1.98),
        'door': (4.08, 0.0, 1.2),
    }
