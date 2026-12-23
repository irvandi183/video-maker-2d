"""The stage every scene stands on: backdrop, sun, nightfall, camera moves and the usual entrances."""
import math
from collections.abc import Callable
from typing import Any, NamedTuple

import bpy
from mathutils import Vector

from kit.motion import FALL, Channel, Curve, drop, in_out, out_back, phase
from kit.parts import Part, Point, linear

DAY = {'near': '#D9D6CE', 'far': '#E4E1D9', 'world': '#F4F6FA'}
NIGHT = {'near': '#59617A', 'far': '#262F4A', 'world': '#93A3CB'}


class Shot(NamedTuple):
    """Camera pose that starts moving in at `start` (seconds) and then keeps orbiting slowly.

    az: degrees around the target (0 = from the front, positive = from the right), el: degrees above the horizon,
    dist: metres from the target, drift: orbit speed in degrees per second, move: seconds to travel here.
    """

    start: float
    target: Point
    az: float
    el: float
    dist: float
    drift: float = 0.9
    move: float = 1.25

    def pose(self, t: float) -> tuple[float, ...]:
        return *self.target, self.az + self.drift * (t - self.start), self.el, self.dist


def _backdrop_material(center: Point, inner: float, outer: float) -> tuple[bpy.types.Material, Any, Any]:
    """Ground that takes shadows near the subject and melts into one flat colour; returns its two colour sockets."""
    m = bpy.data.materials.new('ground')
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    surface = nodes['Principled BSDF']
    surface.inputs['Roughness'].default_value = 1.0
    surface.inputs['Specular IOR Level'].default_value = 0.0
    flat, blend = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeMixShader')
    where, dist, ramp = nodes.new('ShaderNodeNewGeometry'), nodes.new('ShaderNodeVectorMath'), nodes.new('ShaderNodeMapRange')
    dist.operation = 'DISTANCE'
    dist.inputs[1].default_value = center
    ramp.interpolation_type = 'SMOOTHSTEP'
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = inner, outer
    links.new(where.outputs['Position'], dist.inputs[0])
    links.new(dist.outputs['Value'], ramp.inputs['Value'])
    links.new(ramp.outputs['Result'], blend.inputs['Fac'])
    links.new(surface.outputs['BSDF'], blend.inputs[1])
    links.new(flat.outputs['Emission'], blend.inputs[2])
    links.new(blend.outputs['Shader'], nodes['Material Output'].inputs['Surface'])
    return m, surface.inputs['Base Color'], flat.inputs['Color']


class Film:
    """Timeline of one video. A scene adds objects, entrances, lights, `shots` and `anchors`, then calls nothing else."""

    def __init__(self, sheet: dict[str, Any]) -> None:
        self.beats: dict[str, float] = sheet['beats']
        self.fps: int = sheet['fps']
        self.total: float = sheet['totalFrames'] / self.fps
        self.channels: list[Channel] = []
        self.shots: list[Shot] = []
        self.anchors: Callable[[float], dict[str, Point]] = lambda t: {}
        self.dusk: float = math.inf
        self._view: tuple[float, tuple[Point, Point]] | None = None

    # --- animated values ---
    def add(self, owner: Any, path: str, index: int, fn: Curve) -> None:
        self.channels.append(Channel(owner, path, index, fn))

    def show(self, obj: bpy.types.Object, start: float, end: float = math.inf) -> None:
        self.add(obj, 'hide_render', -1, lambda t: not start <= t < end)

    def drop_in(self, obj: bpy.types.Object, land: float, height: float = 4.2) -> None:
        """Falls and lands at `land` seconds: put `land` on the spoken noun."""
        self.show(obj, land - FALL)
        rest = obj.location.z
        self.add(obj, 'location', 2, lambda t: rest + drop(t, land, height))

    def pop_in(self, obj: bpy.types.Object, start: float, duration: float = 0.42) -> None:
        """Grows from its origin with a small overshoot."""
        self.show(obj, start)
        for axis in range(3):
            self.add(obj, 'scale', axis, lambda t: max(0.001, out_back(phase(t, start, duration))))

    def lift(self, obj: bpy.types.Object, height: Curve) -> None:
        """Moves a layer up by `height(t)` metres: roofs and walls that open to show the inside."""
        rest = obj.location.z
        self.add(obj, 'location', 2, lambda t: rest + height(t))

    def night(self, t: float) -> float:
        """0 by day, 1 after dark. Set `film.dusk` (seconds) to make it fall."""
        return in_out(phase(t, self.dusk, 1.2)) if self.dusk < math.inf else 0.0

    # --- lights ---
    def lamp(self, name: str, where: Point, color: str, power: Curve, radius: float = 0.1) -> None:
        light = bpy.data.lights.new(name, 'POINT')
        light.color, light.shadow_soft_size = linear(color)[:3], radius
        holder = bpy.data.objects.new(name, light)
        holder.location = where
        bpy.context.scene.collection.objects.link(holder)
        self.add(light, 'energy', -1, power)

    def build_stage(self, center: Point, ground_z: float) -> None:
        """Ground, sky and sun. `center` is the middle of the subject, `ground_z` the street level."""
        ground, near, far = _backdrop_material(center, 7.0, 18.0)
        plane = Part('ground')
        plane.box((-90, -90, ground_z - 0.2), (90, 120, ground_z), ground)
        plane.build()
        world = bpy.data.worlds.new('world')
        bpy.context.scene.world = world
        world.use_nodes = True
        nodes, links = world.node_tree.nodes, world.node_tree.links
        light = nodes['Background']
        # The camera sees the flat backdrop colour, the light keeps the world colour.
        seen, blend, path = nodes.new('ShaderNodeBackground'), nodes.new('ShaderNodeMixShader'), nodes.new('ShaderNodeLightPath')
        links.new(path.outputs['Is Camera Ray'], blend.inputs['Fac'])
        links.new(light.outputs['Background'], blend.inputs[1])
        links.new(seen.outputs['Background'], blend.inputs[2])
        links.new(blend.outputs['Shader'], nodes['World Output'].inputs['Surface'])
        for socket, key in ((near, 'near'), (far, 'far'), (light.inputs['Color'], 'world'), (seen.inputs['Color'], 'far')):
            self._day_to_night(socket, 'default_value', linear(DAY[key]), linear(NIGHT[key]))
        self.add(light.inputs['Strength'], 'default_value', -1, lambda t: 0.6 - 0.2 * self.night(t))
        self._sun()

    def _day_to_night(self, owner: Any, path: str, day: tuple[float, ...], dark: tuple[float, ...]) -> None:
        for i in range(3):
            self.add(owner, path, i, lambda t, a=day[i], z=dark[i]: a + (z - a) * self.night(t))

    def _sun(self) -> None:
        sun = bpy.data.lights.new('sun', 'SUN')
        sun.angle = math.radians(5)
        holder = bpy.data.objects.new('sun', sun)
        holder.rotation_euler = (math.radians(46), math.radians(8), math.radians(-34))
        bpy.context.scene.collection.objects.link(holder)
        self.add(sun, 'energy', -1, lambda t: 2.7 - 1.85 * self.night(t))
        self._day_to_night(sun, 'color', linear('#FFF6EA'), linear('#9DB6E8'))

    # --- camera ---
    def build_camera(self) -> None:
        if not self.shots:
            raise ValueError('The scene set no film.shots')
        data = bpy.data.cameras.new('camera')
        data.lens, data.sensor_width = 50, 36
        # A near plane close to the subject keeps millimetre gaps apart; Blender's default (0.1 m) makes them flicker.
        data.clip_start, data.clip_end = 0.15 * min(s.dist for s in self.shots), 400.0
        self.camera = bpy.data.objects.new('camera', data)
        self.camera.rotation_mode = 'XYZ'
        bpy.context.scene.collection.objects.link(self.camera)
        bpy.context.scene.camera = self.camera
        for i in range(3):
            self.add(self.camera, 'location', i, lambda t, i=i: self.view(t)[0][i])
            self.add(self.camera, 'rotation_euler', i, lambda t, i=i: self.view(t)[1][i])

    def view(self, t: float) -> tuple[Point, Point]:
        """Camera position and rotation at `t`; shots blend into each other, there are no cuts."""
        if self._view and self._view[0] == t:
            return self._view[1]
        pose = self.shots[0].pose(t)
        for shot in self.shots[1:]:
            if t > shot.start:
                k = in_out(phase(t, shot.start, shot.move))
                pose = tuple(a + (b - a) * k for a, b in zip(pose, shot.pose(t)))
        x, y, z, az, el, dist = pose
        a, e = math.radians(az), math.radians(el)
        eye = Vector((x, y, z)) + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
        result = (tuple(eye), (math.pi / 2 - e, 0.0, a))
        self._view = (t, result)
        return result
