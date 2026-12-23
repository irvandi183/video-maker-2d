"""Find surfaces that share a plane: the renderer cannot decide which one is in front, so they flicker."""
from collections import defaultdict
from typing import NamedTuple

import bpy
import numpy as np
from mathutils import Vector

MIN_GAP = 0.0015   # metres; closer than this the depth buffer can swap the two surfaces
MIN_AREA = 1e-4    # square metres; smaller overlaps are below one pixel
PROBE = 0.003      # how far in front of the surface the visibility probe starts
SKEW = np.array([0.0131, 0.0073, 0.0117])  # keeps probe rays off shared triangle edges


class Triangles(NamedTuple):
    """Triangles of one object in its own space, with one material name per triangle."""

    owner: bpy.types.Object
    corners: np.ndarray
    materials: list[str]


class Surface(NamedTuple):
    name: str
    material: str
    corners: np.ndarray
    normal: np.ndarray
    offset: float


def collect() -> list[Triangles]:
    found = []
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH':
            continue
        mesh = obj.data
        mesh.calc_loop_triangles()
        points = np.array([v.co for v in mesh.vertices])
        index = np.array([t.vertices for t in mesh.loop_triangles])
        found.append(Triangles(obj, points[index], [mesh.materials[t.material_index].name for t in mesh.loop_triangles]))
    return found


def surfaces(triangles: list[Triangles]) -> list[Surface]:
    """World-space triangles of everything that is rendered right now."""
    out = []
    for owner, corners, materials in triangles:
        if owner.hide_render:
            continue
        matrix = np.array(owner.matrix_world)
        world = corners @ matrix[:3, :3].T + matrix[:3, 3]
        cross = np.cross(world[:, 1] - world[:, 0], world[:, 2] - world[:, 0])
        size = np.linalg.norm(cross, axis=1)
        for i in np.nonzero(size > 1e-9)[0]:
            normal = cross[i] / size[i]
            out.append(Surface(owner.name, materials[i], world[i], normal, float(normal @ world[i, 0])))
    return out


def clip(subject: list[np.ndarray], window: np.ndarray, normal: np.ndarray) -> list[np.ndarray]:
    """Part of a convex polygon inside a triangle that lies in (nearly) the same plane."""
    for a, b in zip(window, np.roll(window, -1, axis=0)):
        inward = np.cross(normal, b - a)
        side = [float(inward @ (p - a)) for p in subject]
        kept = []
        for i, point in enumerate(subject):
            j = (i + 1) % len(subject)
            if side[i] >= 0:
                kept.append(point)
            if side[i] * side[j] < 0:
                kept.append(point + (subject[j] - point) * (side[i] / (side[i] - side[j])))
        subject = kept
        if len(subject) < 3:
            return []
    return subject


def area(polygon: list[np.ndarray]) -> float:
    total = sum((np.cross(b - polygon[0], c - polygon[0]) for b, c in zip(polygon[1:], polygon[2:])), np.zeros(3))
    return float(np.linalg.norm(total)) / 2


def buried(corners: np.ndarray, point: np.ndarray, normal: np.ndarray) -> bool:
    """True when the spot just in front of a surface is inside another solid, so nobody can see it.

    Counts every triangle a ray leaves minus every triangle it enters (`corners`: triangles x 3 x xyz).
    """
    direction, origin = normal + SKEW, point + normal * PROBE
    base, e1, e2 = corners[:, 0], corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]
    across = np.cross(direction, e2)
    det = np.einsum('ij,ij->i', e1, across)
    with np.errstate(divide='ignore', invalid='ignore'):
        to = origin - base
        u = np.einsum('ij,ij->i', to, across) / det
        q = np.cross(to, e1)
        v, reach = q @ direction / det, np.einsum('ij,ij->i', e2, q) / det
        hit = (abs(det) > 1e-12) & (u >= 0) & (v >= 0) & (u + v <= 1) & (reach > 0)
    return int(np.sign(np.cross(e1, e2) @ direction)[hit].sum()) > 0


def overlaps(triangles: list[Triangles], camera: Vector) -> dict[tuple[str, str], tuple[float, float, np.ndarray]]:
    """{(surface, surface): (area, gap, where)} for visible pairs with different materials."""
    now = surfaces(triangles)
    planes = defaultdict(list)
    for s in now:
        planes[tuple(np.round(s.normal, 2) + 0.0)].append(s)
    corners = np.array([s.corners for s in now])
    eye, found = np.array(camera), {}
    for group in planes.values():
        group.sort(key=lambda s: s.offset)
        for i, a in enumerate(group):
            for b in group[i + 1:]:
                if b.offset - a.offset > MIN_GAP:
                    break
                if a.material == b.material or a.normal @ (eye - a.corners[0]) <= 0:
                    continue
                shared = clip(list(a.corners), b.corners, a.normal)
                if len(shared) < 3 or area(shared) < MIN_AREA:
                    continue
                middle = np.mean(shared, axis=0)
                probes = [middle, *(middle + (p - middle) * 0.8 for p in shared)]
                if all(buried(corners, p, b.normal) for p in probes):
                    continue
                key = tuple(sorted((f'{a.name}/{a.material}', f'{b.name}/{b.material}')))
                before = found.get(key, (0.0, 0.0, middle))
                found[key] = (before[0] + area(shared), b.offset - a.offset, before[2])
    return found
