"""Headless entry point. Usually called through `npm run blender -- ...` (scripts/blender.ts).

blender --background --factory-startup --python blender/run.py -- --scene coffee_shop --beats <beats.json> --out <dir>
    [--frames 0,300 | --start a --end b] [--scale 100] [--anchors file.json] [--check-overlaps 0.5]
"""
import argparse
import importlib
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402

from kit import overlaps  # noqa: E402
from kit.stage import Film  # noqa: E402


def options() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument('--scene', required=True, help='module in blender/scenes, e.g. coffee_shop')
    parser.add_argument('--beats', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--size', default='1080x1920')
    parser.add_argument('--frames', default='', help='comma-separated stills')
    parser.add_argument('--start', type=int, default=0)
    parser.add_argument('--end', type=int, default=-1)
    parser.add_argument('--scale', type=int, default=100)
    parser.add_argument('--samples', type=int, default=48)
    parser.add_argument('--blur', type=float, default=0.35, help='motion blur shutter, 0 switches it off')
    parser.add_argument('--shadow-scale', type=float, default=1.0, help='0.5 renders lamp-lit scenes about 3x faster')
    parser.add_argument('--anchors', default='', help='write the screen position of every label anchor to this file')
    parser.add_argument('--check-overlaps', type=float, default=0.0, metavar='SECONDS', help='only look for flickering surfaces')
    parser.add_argument('--save', default='', help='also save a .blend file to look around in')
    return parser.parse_args(sys.argv[sys.argv.index('--') + 1:])


def use_eevee(scene: bpy.types.Scene) -> None:
    """Blender 4.2 to 4.5 call the engine BLENDER_EEVEE_NEXT, 5.0 calls it BLENDER_EEVEE."""
    for name in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try:
            scene.render.engine = name
            return
        except TypeError:
            continue
    raise RuntimeError('This Blender has no EEVEE engine, use Blender 4.2 or newer')


def setup(opts: argparse.Namespace) -> bpy.types.Scene:
    scene = bpy.context.scene
    r = scene.render
    use_eevee(scene)
    r.resolution_x, r.resolution_y = (int(v) for v in opts.size.split('x'))
    r.resolution_percentage = opts.scale
    r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.compression = 'PNG', 'RGB', 25
    r.use_persistent_data = True
    scene.eevee.taa_render_samples = opts.samples
    scene.eevee.use_raytracing = scene.eevee.use_fast_gi = scene.eevee.use_shadows = True
    scene.eevee.shadow_resolution_scale = opts.shadow_scale
    scene.view_settings.view_transform, scene.view_settings.look = 'Standard', 'None'
    return scene


def write_anchors(film: Film, scene: bpy.types.Scene, frames: list[int], path: Path) -> None:
    """Screen position (full-size pixels) of every anchor on every frame, for labels in Remotion."""
    width, height = scene.render.resolution_x, scene.render.resolution_y
    table: dict[str, list[list[float]]] = {}
    for f in frames:
        t = f / film.fps
        film.camera.location, film.camera.rotation_euler = film.view(t)
        bpy.context.view_layer.update()
        for name, point in film.anchors(t).items():
            seen = world_to_camera_view(scene, film.camera, Vector(point))
            table.setdefault(name, []).append([round(seen.x * width, 1), round((1 - seen.y) * height, 1)])
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({'start': frames[0], 'points': table}, separators=(',', ':')) + '\n', encoding='utf8')


def check_overlaps(film: Film, step: float) -> int:
    """Print every visible pair of surfaces in the same plane over the whole film; returns how many pairs."""
    triangles = overlaps.collect()
    seen: dict[tuple[str, str], list] = {}
    for i in range(int(film.total / step) + 1):
        t = i * step
        for channel in film.channels:
            channel.apply(t)
        bpy.context.view_layer.update()
        for pair, (size, gap, where) in overlaps.overlaps(triangles, film.camera.location).items():
            first = seen.setdefault(pair, [t, t, size, gap, where])
            first[1], first[2] = t, max(first[2], size)
    for (a, b), (start, end, size, gap, where) in sorted(seen.items(), key=lambda item: -item[1][2]):
        spot = ', '.join(f'{v:.2f}' for v in where)
        print(f'OVERLAP {a} + {b}: {size * 1e4:.0f} cm2, gap {gap * 1000:.2f} mm, {start:.1f}-{end:.1f} s, near ({spot})')
    print(f'OVERLAPS: {len(seen)}')
    return len(seen)


def render_stills(film: Film, scene: bpy.types.Scene, frames: list[int], out: Path) -> None:
    for f in frames:
        for channel in film.channels:
            channel.apply(f / film.fps)
        scene.render.filepath = str(out / f'still_{f:04d}.png')
        bpy.ops.render.render(write_still=True)


def render_range(film: Film, scene: bpy.types.Scene, opts: argparse.Namespace, frames: list[int], out: Path) -> None:
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
    for channel in film.channels:
        channel.bake(frames, film.fps)
    scene.render.use_motion_blur, scene.render.motion_blur_shutter = opts.blur > 0, opts.blur
    scene.frame_start, scene.frame_end = 0, frames[-1]
    if opts.save:
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(opts.save).resolve()))
    if opts.end >= 0:
        scene.frame_start, scene.frame_end = opts.start, opts.end
        scene.render.filepath = str(out / 'f_####')
        bpy.ops.render.render(animation=True)


def main() -> None:
    opts = options()
    sheet = json.loads(Path(opts.beats).read_text(encoding='utf8'))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = setup(opts)
    scene.render.fps = sheet['fps']
    film = Film(sheet)
    importlib.import_module(f'scenes.{opts.scene}').build(film)
    film.build_camera()
    if opts.check_overlaps:
        sys.exit(1 if check_overlaps(film, opts.check_overlaps) else 0)
    out = Path(opts.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    frames = list(range(sheet['totalFrames']))
    if opts.anchors:
        write_anchors(film, scene, frames, Path(opts.anchors))
    if opts.frames:
        render_stills(film, scene, [int(f) for f in opts.frames.split(',')], out)
    elif opts.end >= 0 or opts.save:
        render_range(film, scene, opts, frames, out)


main()
