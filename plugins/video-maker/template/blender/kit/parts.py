"""Materials and simple solids. One Part becomes one Blender object, so it moves as one piece."""
import math
from collections.abc import Callable, Sequence

import bmesh
import bpy

Point = tuple[float, float, float]
Span = tuple[float, float]
Material = bpy.types.Material

LAYER = 0.004  # metres between surfaces that would share a plane; without a gap they flicker


def linear(hex_color: str) -> tuple[float, float, float, float]:
    """'#RRGGBB' (sRGB) to the linear RGBA Blender expects."""
    raw = hex_color.lstrip('#')
    channels = [int(raw[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    r, g, b = (c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels)
    return r, g, b, 1.0


def mat(name: str, color: str, rough: float = 0.7, metal: float = 0.0, glow: float = 0.0,
        glow_color: str | None = None, alpha: float = 1.0) -> Material:
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    inputs = m.node_tree.nodes['Principled BSDF'].inputs
    inputs['Base Color'].default_value = linear(color)
    inputs['Roughness'].default_value = rough
    inputs['Metallic'].default_value = metal
    inputs['Emission Color'].default_value = linear(glow_color or color)
    inputs['Emission Strength'].default_value = glow
    inputs['Alpha'].default_value = alpha
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    return m


def glow_socket(material: Material) -> bpy.types.NodeSocket:
    """Animate its `default_value` to switch a lamp or a window on."""
    return material.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']


def tiled(name: str, color: str, grout: str, size: float, rough: float = 0.35, vary: float = 0.04,
          gap: float = 0.012) -> Material:
    """Square floor tiles with grout lines."""
    m = mat(name, color, rough)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    coord, brick = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeTexBrick')
    brick.offset, brick.squash = 0.0, 1.0
    base = linear(color)
    brick.inputs['Color1'].default_value = base
    brick.inputs['Color2'].default_value = (*(max(0.0, c * (1 - vary * 2)) for c in base[:3]), 1.0)
    brick.inputs['Mortar'].default_value = linear(grout)
    for key, value in (('Scale', 1.0), ('Mortar Size', gap), ('Mortar Smooth', 0.0), ('Brick Width', size), ('Row Height', size)):
        brick.inputs[key].default_value = value
    links.new(coord.outputs['Object'], brick.inputs['Vector'])
    links.new(brick.outputs['Color'], nodes['Principled BSDF'].inputs['Base Color'])
    return m


class Part:
    """Collects solids into one mesh object with several materials."""

    def __init__(self, name: str, bevel: float = 0.0, segments: int = 2) -> None:
        self.name, self.bevel, self.segments = name, bevel, segments
        self.bm = bmesh.new()
        self.mats: list[Material] = []
        self.caps: set[bmesh.types.BMFace] = set()

    def slot(self, material: Material) -> int:
        if material not in self.mats:
            self.mats.append(material)
        return self.mats.index(material)

    def faces(self, points: Sequence[Point], faces: Sequence[Sequence[int]], material: Material, smooth: bool = False) -> 'Part':
        verts = [self.bm.verts.new(p) for p in points]
        slot = self.slot(material)
        for face in faces:
            f = self.bm.faces.new([verts[i] for i in face])
            f.material_index, f.smooth = slot, smooth
        return self

    def box(self, lo: Point, hi: Point, material: Material) -> 'Part':
        (x0, y0, z0), (x1, y1, z1) = lo, hi
        points = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        return self.faces(points, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], material)

    def prism(self, profile: Sequence[Span], x0: float, x1: float, material: Material) -> 'Part':
        """Extrude a (y, z) outline along x: roofs, awnings, vehicles."""
        n = len(profile)
        points = [(x0, y, z) for y, z in profile] + [(x1, y, z) for y, z in profile]
        sides = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        return self.faces(points, [tuple(range(n)), tuple(reversed(range(n, 2 * n))), *sides], material)

    def cylinder(self, center: Point, radius: float, length: float, axis: str, material: Material, sides: int = 20,
                 top: float | None = None) -> 'Part':
        """Round bar around `axis`; `top` gives the far end another radius (cones, cups, pots)."""
        cx, cy, cz = center
        end = radius if top is None else top
        ring = [(math.cos(2 * math.pi * i / sides), math.sin(2 * math.pi * i / sides)) for i in range(sides)]

        def place(a: float, b: float, h: float) -> Point:
            return {'x': (cx + h, cy + a, cz + b), 'y': (cx + a, cy + h, cz + b), 'z': (cx + a, cy + b, cz + h)}[axis]

        points = [place(a * radius, b * radius, -length / 2) for a, b in ring] + [place(a * end, b * end, length / 2) for a, b in ring]
        self.faces(points, [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides) for i in range(sides)], material, smooth=True)
        # The caps get their own corners, so the round side stays smooth and the edge stays sharp.
        for cap, size, outward in ((points[:sides], radius, -1), (points[sides:], end, 1)):
            if size > 1e-4:
                face = self.bm.faces.new([self.bm.verts.new(p) for p in cap])
                face.material_index = self.slot(material)
                face.normal_update()
                if face.normal['xyz'.index(axis)] * outward < 0:
                    face.normal_flip()
                self.caps.add(face)
        return self

    def blob(self, center: Point, radius: float, material: Material, squash: float = 1.0, detail: int = 2) -> 'Part':
        """Faceted ball: leaves, bushes, flowers."""
        made = bmesh.ops.create_icosphere(self.bm, subdivisions=detail, radius=radius)
        slot = self.slot(material)
        for v in made['verts']:
            v.co = (center[0] + v.co.x, center[1] + v.co.y, center[2] + v.co.z * squash)
        for f in {f for v in made['verts'] for f in v.link_faces}:
            f.material_index = slot
        return self

    def build(self) -> bpy.types.Object:
        bmesh.ops.recalc_face_normals(self.bm, faces=[f for f in self.bm.faces if f not in self.caps])
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        self.bm.free()
        for m in self.mats:
            mesh.materials.append(m)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        if self.bevel:
            mod = obj.modifiers.new('bevel', 'BEVEL')
            mod.width, mod.segments, mod.limit_method, mod.angle_limit = self.bevel, self.segments, 'ANGLE', math.radians(40)
        return obj


def _is_solid(along: list[float], up: list[float], openings: Sequence[tuple[float, float, float, float]]) -> Callable[[int, int], bool]:
    def solid(i: int, k: int) -> bool:
        if not (0 <= i < len(along) - 1 and 0 <= k < len(up) - 1):
            return False
        r, h = (along[i] + along[i + 1]) / 2, (up[k] + up[k + 1]) / 2
        return not any(a < r < b and low < h < high for a, b, low, high in openings)

    return solid


def wall(part: Part, axis: str, run: Span, thick: Span, z: Span, material: Material,
         openings: Sequence[tuple[float, float, float, float]] = ()) -> None:
    """Wall along `axis` ('x' or 'y') with openings [(from, to, z_low, z_high)] for doors and windows.

    One connected mesh: separate boxes would leave bevelled seams that shimmer when the camera moves.
    """
    along = sorted({*run, *(v for a, b, _, _ in openings for v in (a, b))})
    up = sorted({*z, *(v for _, _, low, high in openings for v in (low, high))})
    solid = _is_solid(along, up, openings)
    index: dict[tuple[int, int, int], int] = {}
    points: list[Point] = []
    faces: list[tuple[int, ...]] = []

    def corner(i: int, k: int, side: int) -> int:
        key = (i, k, side)
        if key not in index:
            index[key] = len(points)
            points.append((along[i], thick[side], up[k]) if axis == 'x' else (thick[side], along[i], up[k]))
        return index[key]

    for i in range(len(along) - 1):
        for k in range(len(up) - 1):
            if not solid(i, k):
                continue
            ring = [(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)]
            faces += [tuple(corner(*c, side) for c in ring) for side in (0, 1)]
            for (a, b), (di, dk) in zip(zip(ring, ring[1:] + ring[:1]), ((0, -1), (1, 0), (0, 1), (-1, 0))):
                if not solid(i + di, k + dk):
                    faces.append((corner(*a, 0), corner(*b, 0), corner(*b, 1), corner(*a, 1)))
    part.faces(points, faces, material)
