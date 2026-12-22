import {Config} from '@remotion/cli/config';

// JPEG frames are faster for opaque MP4 renders.
// Overlay renders override this with --image-format=png (needed for alpha).
Config.setVideoImageFormat('jpeg');
// bt709 converts JPEG frames to limited-range yuv420p, which plays everywhere (CapCut, phones).
// Without it the output is full-range yuvj420p. Alpha renders override with --pixel-format=yuva444p10le.
Config.setPixelFormat('yuv420p');
Config.setColorSpace('bt709');
Config.setOverwriteOutput(true);
