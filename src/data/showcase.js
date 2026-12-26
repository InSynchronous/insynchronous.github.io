// Screenshot carousel data. One entry per shot, in flip order. Images live
// in public/projects/ (card shots) and public/projects/shots/ (extra captures).
// `url` is the project repo the caption title links to.

const base = import.meta.env.BASE_URL

export const showcase = [
  {
    slug: 'temubot-jobs',
    title: 'TemuBot personal agent',
    caption:
      'Coding jobs run in isolated worktrees. The diff shows first, and nothing merges until I approve it.',
    url: 'https://github.com/InSynchronous/temu-code',
    image: `${base}projects/temubot.webp`,
    alt: 'TemuBot coding jobs view with a finished job, diff stat, and diff',
  },
  {
    slug: 'rendrx-normals',
    title: 'RendrX normals view',
    caption:
      'Same terrain as a normals buffer. Ugly colors, but this is the data the deferred renderer actually lights.',
    url: 'https://github.com/InSynchronous/rendrX',
    image: `${base}projects/shots/rendrx-debug.webp`,
    alt: 'RendrX terrain rendered as an RGB normals buffer',
  },
  {
    slug: 'quizzy-online',
    title: 'Quizlet but free (quizzy)',
    caption:
      'Live lobby captured with 11 people in it: screen names, a challenge set to A Christmas Carol vocab, and room codes. No accounts, nothing leaves the browser.',
    url: 'https://github.com/InSynchronous/quizletbutfree',
    image: `${base}projects/shots/quizzy-online.webp`,
    alt: 'quizzy Who’s online panel listing eleven players in the lobby',
  },
  {
    slug: 'temubot-dm',
    title: 'TemuBot DM harness',
    caption:
      'The DM inbox, names redacted in the source shot. Replies get drafted in my voice and held for approval.',
    url: 'https://github.com/InSynchronous/temu-code',
    image: `${base}projects/shots/temubot-dm.webp`,
    alt: 'TemuBot DM harness inbox with held messages and lane goals, names redacted',
  },
  {
    slug: 'orbitalx',
    title: 'OrbitalX spacecraft sim',
    caption:
      'Satellite paths, maneuvers, and camera views through bgfx. The GIF is the sim itself running.',
    url: 'https://github.com/InSynchronous/OrbitalX',
    image: `${base}projects/orbitalx.webp`,
    alt: 'OrbitalX animating satellite orbits from geostationary altitude',
  },
  {
    slug: 'rendrx-terrain',
    title: 'RendrX voxel engine',
    caption:
      'Infinite voxel terrain. Deferred renderer, shadow maps, and terrain chunks built on worker threads.',
    url: 'https://github.com/InSynchronous/rendrX',
    image: `${base}projects/rendrx.webp`,
    alt: 'RendrX voxel terrain with block lighting and shadows',
  },
  {
    slug: 'ultrahawk-ground',
    title: 'UltraHawk ground station',
    caption:
      'Flight planning and live telemetry for the STM32-H7 board, built to tune the stabilization loop on the ground.',
    url: 'https://github.com/InSynchronous/UltraHawk-Basestation',
    image: `${base}projects/shots/groundstation.webp`,
    alt: 'UltraHawk ground station dashboard',
  },
  {
    slug: 'supercomputer',
    title: 'Supercomputer — 8-bit CPU',
    caption:
      'Vivado waveform from the Verilog CPU. Sixteen instructions, 256 bytes of RAM, running on a real Cmod A7.',
    url: 'https://github.com/InSynchronous/cpu',
    image: `${base}projects/shots/cpu.webp`,
    alt: 'Vivado simulation waveform showing the CPU clock and program counter',
  },
  {
    slug: 'vectorx',
    title: 'VectorX TVC simulation',
    caption:
      '6DOF output with two-axis thrust vectoring. Gimbal rates get checked here before they touch hardware.',
    url: 'https://github.com/InSynchronous/VectorX',
    image: `${base}projects/shots/vectorx.webp`,
    alt: 'Matplotlib output from the VectorX flight simulation',
  },
  {
    slug: 'raytracer',
    title: 'Raytracer',
    caption:
      'Stanford horse from the CPU raytracer. Global illumination in plain C++, no GPU anywhere near it.',
    url: 'https://github.com/InSynchronous/raytracer',
    image: `${base}projects/shots/raytracer.webp`,
    alt: 'Stanford horse model rendered by the CPU raytracer',
  },
]
