---
title: Simulating 6DOF thrust-vector control in Python
date: 2026-09-14
summary: VectorX is a from-scratch rocket sim with gimballed thrust. It crashed a thousand times so the hardware doesn't have to.
tags: [aerospace, gnc, python, simulation]
---

Before putting thrust-vector hardware on a real airframe, I wanted to understand the control problem somewhere crashes are free. So I wrote [VectorX](https://github.com/InSynchronous/VectorX): full 6DOF rigid-body dynamics, two-axis gimbal with rate limits, quaternion attitude, in Python with matplotlib for visualization.

```
state = [x, y, z, vx, vy, vz, qw, qx, qy, qz, wx, wy, wz]
control = [gimbal_pitch, gimbal_yaw, throttle]
```

The gimbal rate limits are the whole game. Unlimited gimbal makes every controller look brilliant and teaches you nothing. The moment I capped it at 20°/s my PD gains fell apart and I had to actually think. If your sim doesn't include the actuator limits, your sim is a cartoon.

Then there was the wobble. Slow, growing oscillation during the pitch-over maneuver that ate a week. I blamed the gains, the timestep, the aero model, everything except the actual cause: integrator windup. The TVC saturates during pitch-over, the integral term piles up while saturated, then unwinds all over the sky. Classic. The only reason I found it fast is the sim dumps full state history, and one plot showed the integrator climbing while the gimbal sat pegged. A week of confusion, one plot, ten minutes to fix.

The aero model is deliberately rough: drag proportional to dynamic pressure, nothing fancier. A perfect aero model I never finish is worth less than a rough one I can test against today. The sim will never match the pad. It moved a whole class of bugs from "explains the crater" to "fixed on a Tuesday evening," and that's all it ever had to do.
