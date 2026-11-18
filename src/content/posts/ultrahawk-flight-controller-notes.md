---
title: UltraHawk flight computer notes
date: 2026-10-24
summary: A 2-layer STM32-H7 board, firmware from scratch, and the brownout that turned out to be a connector.
tags: [embedded, stm32, pcb, drones]
---

The UltraHawk flight computer is a 2-layer board around an STM32-H7, and I wrote every line of the firmware: IMU bring-up over SPI, sensor fusion, the stabilization loop. No HAL in the hot path, just registers. Not because HAL is bad, but because when the loop jitters I want exactly one person to blame, and I want that person to be me, staring at code I actually understand.

Two layers was the right call for the wrong reasons. Everyone told me to go 4-layer. But a 4-layer respin costs real money and I knew I was going to get the board wrong twice, so cheap 2-layer spins with careful ground pours won. The noise floor is fine. Sometimes the correct engineering decision is just the one you can afford to be wrong about.

The ground station got built before the airframe ever flew, which sounds backwards and saved the project. Having [telemetry and tuning](https://github.com/InSynchronous/UltraHawk-Basestation) from day one meant every test flight produced answers instead of arguments. If you're building a drone, build the boring software first.

Now the failures, since that's the part worth reading:

The brownout. Mid-hover testing, the whole thing sagged out of the sky. I spent two days suspecting the battery, the ESCs, my power math. It was a connector. One connector that couldn't carry the current, and the scope showed it immediately once I stopped theorizing and probed the rail. Measure first, theorize later. I keep having to relearn this one.

Single IMU. One sensor, no voting, one bad solder joint away from a flyaway. Next rev gets two and a voter. I knew this before I built it and did it anyway because the board was already routed. Past me is an idiot. Present me is writing this down so future me doesn't get to be one again.

No current sensing on the battery rail. The shunt I'm adding next rev costs almost nothing and would have caught the brownout in telemetry instead of in the dirt.

Numbers, hover, measured on the scope: motors plus ESCs around 18 A total, flight computer sipping 180 mA at 5 V. The power budget was never the problem. See above.

Full source: [UltraHawk](https://github.com/InSynchronous/UltraHawk) and the [ground station](https://github.com/InSynchronous/UltraHawk-Basestation).
