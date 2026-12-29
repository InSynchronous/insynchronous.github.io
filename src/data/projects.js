// Shared project + toolkit data. The home section, the gallery page, and
// the toolkit marquee all read from here so filtering stays consistent.
//
// Each project's `stack` lists toolkit slugs (see `toolkit` below). Clicking
// a toolkit row sends you to /projects/?stack=<slug>, filtered to matches.
// Slugs with no projects currently (esp32, bambu, picoctf) show an honest
// empty state on the gallery page instead of pretending.

const base = import.meta.env.BASE_URL

export const toolkit = [
  { name: 'c/c++', tag: 'systems programming & build toolchains' },
  { name: 'python', tag: 'scripting, data & automation' },
  { name: 'javascript', tag: 'static web apps, tooling & canvas games' },
  { name: 'kicad', tag: 'schematic to manufactured PCB' },
  { name: 'onshape', tag: 'parametric CAD assemblies' },
  { name: 'esp32', tag: 'firmware, sensors & motor control' },
  { name: 'stm32', tag: 'STM32-H7 firmware, SPI sensors & flight control' },
  { name: 'verilog', tag: 'RTL & digital logic' },
  { name: 'opengl', tag: 'real-time 3D, shaders & camera simulation' },
  { name: 'bgfx', tag: 'cross-backend rendering over OpenGL/Vulkan/Metal' },
  { name: 'bambu', tag: 'slicing, printing & tuning' },
  { name: 'picoctf', tag: 'CTFs & reverse engineering' },
]

export const projects = [
  {
    slug: 'ballistic',
    title: 'Ballistic platformer',
    subtitle: 'Physics platformer & level editor',
    description:
      '3D platformer built around rolling balls in C++ with bgfx and ReactPhysics3D. Includes a level editor with gizmo manipulation, rigid-body physics, Blinn-Phong lighting, shadow maps, and miniaudio sound.',
    tech: ['C++', 'bgfx', 'ReactPhysics3D', 'GLFW', 'ImGui'],
    stack: ['c/c++', 'bgfx'],
    url: 'https://github.com/InSynchronous/ballistic',
    image: `${base}projects/ballistic.webp`,
    alt: 'Ballistic level editor showing a rolling ball, checkered block, floating platforms, and a transform gizmo',
  },
  {
    slug: 'temubot',
    title: 'TemuBot personal agent',
    subtitle: 'Agent runtime, web dashboard & Discord harness',
    description:
      'Personal AI agent in Python. Runs coding jobs in git worktrees through the OpenCode CLI, holds sends and merges for approval, and drafts Discord replies in my voice. Controlled from Telegram or the local web dashboard.',
    tech: ['Python', 'Telegram', 'OpenCode CLI', 'MCP', 'SQLite'],
    stack: ['python'],
    url: 'https://github.com/InSynchronous/temu-code',
    image: `${base}projects/temubot.webp`,
    alt: 'TemuBot dashboard showing coding jobs with diffs and merge state',
  },
  {
    slug: 'orbitalx',
    title: 'OrbitalX spacecraft sim',
    subtitle: 'Orbital analysis & real-time rendering',
    description:
      'C++ orbital analysis and simulation. Predicts satellite paths, executes maneuvers, and renders views from simulated cameras.',
    tech: ['C++', 'bgfx', 'OpenGL', 'GLFW', 'Orbital mechanics'],
    stack: ['c/c++', 'opengl', 'bgfx'],
    url: 'https://github.com/InSynchronous/OrbitalX',
    image: `${base}projects/orbitalx.webp`,
    alt: 'OrbitalX animating satellite orbits from geostationary altitude',
  },
  {
    slug: 'rendrx',
    title: 'RendrX voxel engine',
    subtitle: 'Voxel world & deferred rendering',
    description:
      'Minecraft clone from scratch in C++ with OpenGL and GLFW. Infinite terrain generated on worker threads, frustum and backface culling, deferred rendering, shadow maps, and hemispherical lighting.',
    tech: ['C++', 'OpenGL', 'GLFW', 'Deferred rendering', 'PBR'],
    stack: ['c/c++', 'opengl'],
    url: 'https://github.com/InSynchronous/rendrX',
    image: `${base}projects/rendrx.webp`,
    alt: 'RendrX voxel terrain with block lighting and shadows',
  },
  {
    slug: 'quizzy',
    title: 'Quizlet but free (quizzy)',
    subtitle: 'Static study sets & grammar practice',
    description:
      'Study app with no account and no backend. Chapter sets, flashcards, fill-in-the-blank, and grammar practice that grades typed sentences against rules, accepts paraphrases, and explains the specific miss. Progress stays in localStorage.',
    tech: ['JavaScript', 'Static files', 'localStorage', 'WebRTC'],
    stack: ['javascript'],
    url: 'https://github.com/InSynchronous/quizletbutfree',
    image: `${base}projects/quizzy.webp`,
    alt: 'quizzy grammar practice showing a checked compound sentence',
  },
  {
    slug: 'ultrahawk',
    title: 'UltraHawk flight computer',
    subtitle: 'Autonomous flight & stabilization',
    description:
      '2-layer STM32-H7 flight computer for an autonomous drone. SPI IMU bring-up, sensor fusion, stabilization loop. I wrote all the firmware.',
    tech: ['C++', 'STM32-H7', 'Sensor fusion', 'PCB'],
    stack: ['c/c++', 'kicad', 'stm32', 'onshape'],
    url: 'https://github.com/InSynchronous/UltraHawk',
    image: `${base}projects/ultrahawk.webp`,
    alt: 'UltraHawk rev1 flight controller PCB render',
  },
  {
    slug: 'basestation',
    title: 'UltraHawk ground station',
    subtitle: 'Telemetry & flight planning',
    description:
      'Ground-station software for the UltraHawk airframe: flight planning, stabilization tuning, live telemetry.',
    tech: ['C++', 'Qt', 'Telemetry', 'Cross-platform'],
    stack: ['c/c++'],
    url: 'https://github.com/InSynchronous/UltraHawk-Basestation',
    image: `${base}projects/basestation.webp`,
    alt: 'Screenshot of the UltraHawk ground station dashboard',
  },
  {
    slug: 'cpu',
    title: 'Supercomputer: 8-bit CPU',
    subtitle: 'Verilog softcore on Artix-7',
    description:
      '8-bit accumulator CPU in Verilog for the Cmod A7. Sixteen instructions, sixteen registers, 128-word ROM, 256 bytes of RAM as the stack. Synthesized and running on the board.',
    tech: ['Verilog', 'Artix-7', 'Vivado', 'FPGA'],
    stack: ['verilog'],
    url: 'https://github.com/InSynchronous/cpu',
    image: `${base}projects/cpu.webp`,
    alt: 'Vivado simulation waveform showing the CPU clock, program counter, and LED output',
  },
  {
    slug: 'vectorx',
    title: 'VectorX TVC simulation',
    subtitle: 'Guidance, navigation & control',
    description:
      '6DOF rocket sim with two-axis thrust-vector control and rate-limited gimbals. Built to find control bugs before hardware did.',
    tech: ['Python', '6DOF dynamics', 'matplotlib', 'TVC'],
    stack: ['python'],
    url: 'https://github.com/InSynchronous/VectorX',
    image: `${base}projects/vectorx.webp`,
    alt: 'Matplotlib output from the VectorX flight simulation',
  },
  {
    slug: 'raytracer',
    title: 'Raytracer',
    subtitle: '3D graphics & rendering',
    description:
      'CPU raytracer with global illumination and .OBJ import. Plain C++, no GPU.',
    tech: ['C++', 'Global illumination', '.OBJ', 'CMake'],
    stack: ['c/c++'],
    url: 'https://github.com/InSynchronous/raytracer',
    image: `${base}projects/raytracer.webp`,
    alt: 'Stanford horse model rendered by the raytracer',
  },
]
