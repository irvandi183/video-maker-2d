import {spawnSync} from 'node:child_process';

/** Run a binary; throw with stderr on failure. */
export function run(bin: string, args: string[], cwd?: string): string {
  const result = spawnSync(bin, args, {encoding: 'utf8', maxBuffer: 1024 * 1024 * 256, cwd});
  if (result.error) {
    throw new Error(`${bin} failed to start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${bin} exited ${result.status}: ${(result.stderr || '').slice(-1500)}`);
  }
  return result.stdout;
}

export interface MediaInfo {
  width: number;
  height: number;
  fps: number;
  duration: number;
  rotation: number;
  codec: string;
  hasAudio: boolean;
}

interface ProbeStream {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  tags?: {rotate?: string};
  side_data_list?: {rotation?: number}[];
}

export function probe(file: string): MediaInfo {
  const json = JSON.parse(run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file])) as {
    streams: ProbeStream[];
    format: {duration?: string};
  };
  const video = json.streams.find((s) => s.codec_type === 'video');
  if (!video || !video.width || !video.height) {
    throw new Error(`No video stream in ${file}`);
  }
  const [num, den] = String(video.r_frame_rate ?? '0/1').split('/').map(Number);
  const sideRotation = video.side_data_list?.find((d) => typeof d.rotation === 'number')?.rotation;
  return {
    width: video.width,
    height: video.height,
    fps: den ? num / den : num,
    duration: Number(json.format.duration ?? 0),
    rotation: Number(video.tags?.rotate ?? sideRotation ?? 0),
    codec: video.codec_name ?? '?',
    hasAudio: json.streams.some((s) => s.codec_type === 'audio'),
  };
}

/** ffmpeg drawtext showing the timestamp (top-left). */
export const TIMESTAMP = "drawtext=text='%{pts\\:hms}':x=4:y=4:fontsize=14:fontcolor=yellow:box=1:boxcolor=black@0.6";
