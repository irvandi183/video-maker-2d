"""Builds the two generated files of video-maker-lite. Run from the repo root after changing the template or the skill:

    python tools/build_lite.py            # write
    python tools/build_lite.py --check    # exit 1 when they are out of date

- plugins/video-maker-lite/.../assets/project.tar.gz: the part of the video-maker template that renders in Claude chat
- dist/video-maker-lite.zip: the skill as a ZIP, for uploading without GitHub
"""
import gzip
import io
import json
import sys
import tarfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / 'plugins/video-maker/template'
SKILL = ROOT / 'plugins/video-maker-lite/skills/video-maker-lite'
PROJECT = SKILL / 'assets/project.tar.gz'
ZIP = ROOT / 'dist/video-maker-lite.zip'

# Only what works offline with ffmpeg; narration, transcripts and CapCut need Claude Code.
SCRIPTS = ['audio-master.ts', 'color-grade.ts', 'edit-prep.ts', 'finish-mix.ts', 'photo-sheet.ts', 'safe-zone-check.ts', 'lib/media.ts']
SCRIPT_NAMES = {'audio:master': 'audio-master', 'grade': 'color-grade', 'edit:prep': 'edit-prep', 'finish:mix': 'finish-mix', 'photos:sheet': 'photo-sheet', 'safezone': 'safe-zone-check'}
SKIP_DEPENDENCIES = {'@remotion/cli', '@remotion/google-fonts'}
FONTS = {'caveat': '5.3.1', 'dm-mono': '5.3.1', 'dm-sans': '5.3.1', 'figtree': '5.3.1', 'fraunces': '5.3.2', 'ibm-plex-mono': '5.3.2',
         'instrument-serif': '5.3.1', 'montserrat': '5.3.1', 'permanent-marker': '5.3.1'}
FIXED_DATE = (2026, 1, 1, 0, 0, 0)


def text(path: Path) -> bytes:
    """Same bytes on Windows and Linux."""
    data = path.read_bytes()
    return data if path.suffix in {'.gz', '.zip'} else data.replace(b'\r\n', b'\n')


def files_in(folder: Path) -> list[Path]:
    return sorted(p for p in folder.rglob('*') if p.is_file())


def package_json() -> bytes:
    source = json.loads(text(TEMPLATE / 'package.json'))
    dependencies = {k: v for k, v in source['dependencies'].items() if k not in SKIP_DEPENDENCIES}
    fonts = {f'@fontsource/{name}': version for name, version in FONTS.items()}
    package = {
        'name': 'video-maker-chat', 'private': True, 'type': 'module',
        'scripts': {'stills': 'node chat/stills.mjs', 'render': 'node chat/render.mjs', **{k: source['scripts'][k] for k in SCRIPT_NAMES}},
        'dependencies': dict(sorted({**dependencies, **fonts}.items())),
    }
    return (json.dumps(package, indent=2) + '\n').encode()


def project() -> bytes:
    members = {f.relative_to(TEMPLATE).as_posix(): text(f) for d in ('src', 'props', 'public') for f in files_in(TEMPLATE / d)}
    members |= {f'scripts/{name}': text(TEMPLATE / 'scripts' / name) for name in SCRIPTS}
    members['tsconfig.json'] = text(TEMPLATE / 'tsconfig.json')
    members['package.json'] = package_json()
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode='w', format=tarfile.USTAR_FORMAT) as tar:
        for name in sorted(members):
            info = tarfile.TarInfo(name)  # no owner, no dates
            info.size, info.mode = len(members[name]), 0o644
            tar.addfile(info, io.BytesIO(members[name]))
    return gzip.compress(raw.getvalue(), mtime=0)


def skill_zip(project_bytes: bytes) -> bytes:
    raw = io.BytesIO()
    with zipfile.ZipFile(raw, 'w', zipfile.ZIP_DEFLATED) as archive:
        for f in sorted({*files_in(SKILL), PROJECT}):
            info = zipfile.ZipInfo(f'{SKILL.name}/{f.relative_to(SKILL).as_posix()}', FIXED_DATE)
            archive.writestr(info, project_bytes if f == PROJECT else text(f), zipfile.ZIP_DEFLATED)
    return raw.getvalue()


def main() -> None:
    project_bytes = project()
    outputs = {PROJECT: project_bytes, ZIP: skill_zip(project_bytes)}
    if '--check' in sys.argv:
        stale = [str(p.relative_to(ROOT)) for p, data in outputs.items() if not p.exists() or p.read_bytes() != data]
        sys.exit(f'Out of date, run tools/build_lite.py: {", ".join(stale)}' if stale else 0)
    for path, data in outputs.items():
        path.write_bytes(data)
        print(f'{path.relative_to(ROOT)}  {len(data) / 1024:.0f} KB')


main()
