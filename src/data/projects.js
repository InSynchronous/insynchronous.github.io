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
    overview: [
      'Ballistic is a 3D rolling-ball platformer written in C++ on top of a custom bgfx renderer and ReactPhysics3D for rigid-body dynamics. Alongside gameplay, it ships an integrated level editor built with ImGui and my fork of the ImGui-bgfx connector.',
      'The engine handles windowing through GLFW, texture loading via stb_image, and spatial/sound playback with miniaudio. Levels can be assembled and adjusted directly inside the viewport using transform gizmo manipulation before running the physics simulation.',
      'Built from source with CMake and recursive submodules targeting Linux x86 machines, with prebuilt binaries published on GitHub Releases.',
    ],
    highlights: [
      'Integrated level editor with interactive transform gizmo manipulation',
      '3D rigid-body physics simulation via ReactPhysics3D',
      'Custom bgfx renderer with Blinn-Phong lighting and shadow mapping',
      'GLFW windowing, stb_image texture loading, and miniaudio audio engine',
      'ImGui editor UI running through a custom fork of the ImGui-bgfx connector',
    ],
    build: {
      lang: 'sh',
      code: `git clone --recurse-submodules https://github.com/InSynchronous/ballistic.git
cd ballistic
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j$(nproc)`,
    },
    related: ['orbitalx', 'rendrx', 'raytracer'],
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
    overview: [
      'TemuBot is a self-hosted personal agent running on macOS (or any Python 3 environment). It connects to Telegram and a local web dashboard at 127.0.0.1:8789 backed by an agent API on 127.0.0.1:8792, keeping memory, reminders, and routines in SQLite under ~/.dispatch/agent/.',
      'Coding tasks run in isolated git worktrees through the OpenCode CLI and pause before merging or pushing so diffs can be reviewed first. Outbound messages, memory writes, and state changes require approval bound to the exact payload.',
      'It also includes a Playwright-driven browser mode with screenshot receipts for sites without APIs, MCP server calls (including Composio-backed Gmail, Docs, and Sheets), a rate-limited Telegram guest secretary, and a Discord DM harness that triages threads into lanes and drafts replies in my voice.',
    ],
    highlights: [
      'Telegram bot and local web dashboard (127.0.0.1:8789) backed by an agent API (127.0.0.1:8792)',
      'Background coding jobs executed in git worktrees via the OpenCode CLI with approval-gated merges',
      'Payload-bound approval gates for outbound messages, memory writes, and state changes',
      'Persistent Playwright Chrome browser control with page text and screenshot receipts',
      'SQLite storage for memory, reminders, and routines plus MCP tool integration',
      'Discord DM harness with thread lanes, voice-matched reply drafts, and approval queue',
    ],
    build: {
      lang: 'sh',
      code: `python3 -m venv harness/.venv
harness/.venv/bin/pip install playwright "mcp>=2"
cp .env.example .env`,
    },
    shots: [
      {
        src: `${base}projects/shots/temubot-dm.webp`,
        alt: 'TemuBot Discord DM harness inbox showing lanes, Needs you queue, and redacted threads',
        caption: 'Discord DM harness inbox triaging threads into lanes with an approval queue (names redacted).',
      },
    ],
    related: ['quizzy', 'orbitalx', 'basestation'],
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
    overview: [
      'OrbitalX is a spacecraft orbital analysis and simulation demonstrator written in C++ with bgfx, supporting Vulkan and Metal (macOS) backends alongside GLFW windowing. It visualizes real satellites such as the ISS and Tiangong (CSS) alongside simulated spacecraft.',
      'Real satellites are propagated from TLE data using SGP4 via libsgp4, while non-SGP4 entities run a Keplerian propagator with an RK4 integrator, J2 perturbation modeling, and U.S. Standard Atmosphere 1976 data for rough orbital decay estimates.',
      'The renderer supports multiple viewpoints across polar, geostationary, and low Earth orbits, a satellite follow camera, simulated wide-angle camera optics, and a reverse depth buffer so distant bodies like the Moon render cleanly without z-fighting. Releases target x86 Linux (AppImage) and Apple Silicon macOS (.app).',
    ],
    highlights: [
      'SGP4 TLE satellite propagation via libsgp4 (ISS, CSS/Tiangong, and custom objects)',
      'Keplerian propagation with RK4 integration, J2 perturbation, and 1976 U.S. Standard Atmosphere decay',
      'Line-of-sight satellite passover prediction and maneuver nodes on simulated craft',
      'Cross-backend bgfx rendering over Vulkan and Metal with reverse depth buffer for far objects',
      'Polar, geostationary, low Earth orbit, and target-follow camera modes',
    ],
    table: {
      caption: 'Third-party assets & libraries',
      headers: ['Component', 'Role'],
      rows: [
        ['libsgp4', 'SGP4 orbital propagation from TLE sets'],
        ['bgfx / bx', 'Cross-backend rendering (Vulkan / Metal)'],
        ['GLFW', 'Windowing and input handling'],
        ['NASA Earth & Moon maps', 'Planetary surface textures'],
        ['Dragon.obj (House-From-Scratch)', 'SpaceX Dragon spacecraft model'],
      ],
    },
    build: {
      lang: 'sh',
      code: `git clone git@github.com:InSynchronous/OrbitalX.git --recurse-submodules
cd OrbitalX
# Build bgfx for your platform, then:
./build-linux.sh   # or ./build-osx.sh`,
    },
    related: ['vectorx', 'rendrx', 'ballistic'],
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
    overview: [
      'RendrX is a Minecraft-style voxel engine written from scratch in C++ using OpenGL and GLFW for windowing and keyboard/mouse input. Fly around with WASD, Shift, and Space, pan with the mouse or arrow keys, pick block types with 0 to 9, and break or place blocks with left and right click.',
      'To keep chunk generation off the main render loop, infinite terrain generation runs across worker threads using std::thread. Geometry is trimmed before draw calls with frustum, backface, and neighboring-face culling so hidden internal block faces are never rendered.',
      'Shading runs through a deferred rendering pipeline with ambient and hemispherical lighting, shadow mapping, and PBR smoothness terms. Prebuilt releases target x86 Linux, and source builds use CMake, GCC, and GLFW.',
    ],
    highlights: [
      'Deferred rendering pipeline with ambient and hemispherical lighting',
      'Shadow mapping paired with PBR smoothness lighting',
      'Frustum culling, backface culling, and neighboring-face voxel culling',
      'Infinite chunk terrain generated asynchronously on std::thread workers',
      'Interactive block placement, breaking, and 0 to 9 block selection',
    ],
    build: {
      lang: 'sh',
      code: `cmake -B build
cmake --build build
./build/rendrX`,
    },
    shots: [
      {
        src: `${base}projects/shots/rendrx-debug.webp`,
        alt: 'RendrX G-buffer normal debug view showing voxel terrain slopes in red, green, and blue',
        caption: 'Deferred rendering G-buffer surface normals across generated voxel terrain.',
      },
    ],
    related: ['ballistic', 'raytracer', 'orbitalx'],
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
    liveUrl: 'https://quizzy.ahsan.foo/',
    image: `${base}projects/quizzy.webp`,
    alt: 'quizzy grammar practice showing a checked compound sentence',
    overview: [
      'Quizzy is a zero-backend static study application with no accounts required; progress is persisted locally in localStorage with both light and dark themes. It covers study sets for Farewell to Manzanar, A Christmas Carol, and Odyssey vocabulary, plus multiple-choice thematic-statement practice.',
      'Its grammar engine grades typed sentences against explicit grammar rules covering sentence combining, capitalization, and comma rules, accepting paraphrases and alternate punctuation placements while explaining the specific error on misses. Active/passive voice and fragments provide multiple-choice drills with per-option rationales.',
      'A live presence panel shows who else is currently practicing and supports 1v1 duels over WebRTC. The repo includes automated data validation, grammar checker tests, and Playwright end-to-end UI tests covering keyboard shortcuts, focus traps, themes, responsive widths, reduced motion, and axe accessibility audits.',
    ],
    highlights: [
      'Rule-based typed sentence grader accepting paraphrases and explaining specific misses',
      'Vocabulary flashcards, fill-in-the-blank completion, and thematic-statement quizzes',
      'Live "Who\'s online" presence panel and peer-to-peer 1v1 WebRTC duels',
      'Static deployment with zero backend and progress saved in localStorage',
      'Automated test suites for content data, grammar grading rules, and Playwright + axe UI audits',
    ],
    build: {
      lang: 'sh',
      code: `npm install
npm run serve   # http://127.0.0.1:4173
npm test`,
    },
    shots: [
      {
        src: `${base}projects/shots/quizzy-online.webp`,
        alt: 'Quizzy live presence panel listing active players and Challenge buttons',
        caption: 'Live presence panel for picking a study set and launching a 1v1 WebRTC challenge.',
      },
    ],
    related: ['temubot', 'basestation', 'cpu'],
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
    overview: [
      'UltraHawk is a custom autonomous drone built around a 2-layer STM32-H7 flight controller PCB designed entirely in KiCad with SMT components. Production outputs include fabrication archives ready for board houses like JLCPCB and PCBWay alongside a complete bom.csv with LCSC part numbers and pricing.',
      'The airframe uses a custom 3D-printed frame exported as .step files from parametric CAD, paired with brushless motors, ESCs, and battery hardware documented in the repository BOM. Boards can be assembled with pick-and-place or hand-soldered on a hot plate.',
      'All flight firmware was written from scratch in C++, covering SPI IMU bring-up, sensor fusion, and the stabilization control loop for autonomous waypoint flight. Development notes and bring-up history are logged in JOURNAL.md.',
    ],
    highlights: [
      'Custom 2-layer STM32-H7 flight controller PCB designed in KiCad for SMT assembly',
      'Full production export (.zip) plus bom.csv with LCSC part numbers and cost breakdown',
      'Custom 3D-printed drone frame included as .step CAD files',
      'Handwritten C++ firmware for SPI IMU bring-up, sensor fusion, and stabilization loop',
      'Designed to pair with the UltraHawk Ground Station over ESP-NOW telemetry',
    ],
    related: ['basestation', 'vectorx', 'cpu'],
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
    overview: [
      'UltraHawk Basestation connects to the UltraHawk airframe through an ESP32 Nano ground-station bridge over USB serial (115200 baud) and ESP-NOW radio links. It receives live telemetry packets and forwards control commands back to the vehicle.',
      'The repository maintains two clients: the original native C++17 / Qt 6 Widgets desktop application (primary flight display, motor outputs, telemetry fields, and attitude trend graph reading /dev/ttyACM0 on Linux) and a newer React/TypeScript web client using Web Serial.',
      'The web client includes a built-in SIMULATOR mode so the flight display, keyboard controls, charts, and stale-telemetry states can be exercised without connecting hardware.',
    ],
    highlights: [
      'Native C++17 / Qt 6 Widgets client with primary flight display and attitude trend chart',
      'React + TypeScript Web Serial client with built-in hardware-free SIMULATOR mode',
      'ESP32 Nano (arduino:esp32:nano_nora) bridge firmware forwarding telemetry over ESP-NOW',
      'USB serial link operating at 115200 baud with build and upload scripts included',
    ],
    table: {
      caption: 'Repository layout',
      headers: ['Directory', 'Contents'],
      rows: [
        ['app/', 'Native C++17 / Qt 6 Widgets desktop ground station'],
        ['web/', 'React / TypeScript Web Serial ground station + simulator'],
        ['firmware/', 'ESP32 Nano Arduino sketch and build/serial scripts'],
      ],
    },
    build: {
      lang: 'sh',
      code: `# Native Qt 6 client
cmake -S app -B app/build && cmake --build app/build
./app/build/UltraHawk

# Web client (with built-in simulator)
cd web && npm install && npm run dev`,
    },
    related: ['ultrahawk', 'vectorx', 'orbitalx'],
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
    overview: [
      'Supercomputer is an 8-bit accumulator-style CPU written in Verilog for the Digilent Cmod A7 (Artix-7 XC7A35T, xc7a35tcpg236-1). It uses a 16-bit instruction word ([15:12] opcode, [11:8] register, [7:0] immediate), an 8-bit program counter, sixteen 8-bit general-purpose registers, 128 words of instruction ROM, and 256 bytes of RAM shared with an upward-growing stack.',
      'The ALU implements add, subtract, AND, OR, XOR, and compare (setting an NE flag for conditional JNE jumps), while storing to memory-mapped address 0xFF drives led[0] on the board. The default ROM program loads 1 into R0, stores it to 0xFF, and loops.',
      'Synthesized, implemented, and converted to a working bitstream in Vivado 2025.2 using a scripted Tcl build (scripts/create_project.tcl) with a tb_cpu behavioral testbench.',
    ],
    highlights: [
      '16-bit fixed instruction word across 16 opcodes including CALL/RET and PUSH/POP',
      '16 x 8-bit general-purpose registers, 128 x 16-bit ROM, and 256 x 8-bit RAM/stack',
      'Memory-mapped I/O at address 0xFF driving board LED output',
      'Runs on Digilent Cmod A7 12 MHz board clock (sysclk L17, reset A18, led[0] A17, led[1] C16)',
      'Scripted Vivado 2025.2 project generation and behavioral simulation testbench (tb_cpu)',
    ],
    table: {
      caption: 'Instruction set overview (16-bit word)',
      headers: ['Opcode', 'Mnemonic', 'Operation'],
      rows: [
        ['0000', 'NOP', 'No operation'],
        ['0001 / 0010', 'ADD / SUB', 'Rd = Rd + imm / Rd - imm'],
        ['0011', 'MOV', 'Rd = imm'],
        ['0100 / 0101', 'LDR / STR', 'RAM[addr] load/store (0xFF sets led[0])'],
        ['0110 / 1111', 'JMP / JNE', 'Unconditional jump / jump if NE flag set'],
        ['0111 / 1000', 'PUSH / POP', '8-bit stack push/pop through RAM'],
        ['1001 / 1010', 'CALL / RET', 'Push PC + 2 and jump / pop return PC'],
        ['1011 / 1100 / 1101', 'AND / OR / XOR', 'Bitwise ALU operations with immediate'],
        ['1110', 'CMP', 'Sets NE flag when Rd != imm'],
      ],
    },
    build: {
      lang: 'sh',
      code: `vivado -mode batch -source scripts/create_project.tcl
vivado build/supercomputer.xpr`,
    },
    related: ['ultrahawk', 'vectorx', 'raytracer'],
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
    overview: [
      'VectorX is a 6DOF rocket flight simulator in Python built as a testbed for active thrust-vector control (TVC) algorithms before risking hardware. It tracks full orientation and physical forces with variable integration timesteps for simulation accuracy.',
      'Thrust curves are loaded through a custom .eng file reader so simulated flights match real rocket motor profiles. Two-axis gimbal deflection and rate limiting are modeled directly, and trajectories plus control actuations are visualized and animated using matplotlib.',
    ],
    highlights: [
      'Full 6DOF rigid-body dynamics modeling orientation, forces, and torques',
      'Custom .eng motor thrust-curve file parser',
      'Two-axis thrust-vector control with rate-limited gimbal modeling',
      'Variable integration timestep for accuracy across burn and coast phases',
      'Animated 3D trajectory and control-actuation plotting via matplotlib',
    ],
    related: ['orbitalx', 'ultrahawk', 'basestation'],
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
    overview: [
      'A standalone CPU path-tracing renderer written in plain C++ with CMake and no GPU acceleration. It loads arbitrary triangle meshes via .OBJ import and computes global illumination across multiple bounces.',
      'The featured Stanford horse render was produced at 1920x1080 resolution with 512 samples per pixel and a 5-bounce depth limit.',
    ],
    highlights: [
      'Pure C++ CPU renderer with zero GPU dependencies',
      'Multi-bounce global illumination (sample renders at 5 bounces)',
      '1920x1080 output rendered at 512 samples per pixel',
      'Wavefront .OBJ mesh loader tested on the Stanford horse model',
    ],
    related: ['rendrx', 'ballistic', 'orbitalx'],
  },
]
