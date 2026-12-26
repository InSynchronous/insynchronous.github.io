---
title: Make GTA 7, make no mistakes: AI agent swarms and GPT-6.3 Astra
date: 2026-12-13
summary: AI agent swarms and Blender MCP are getting scary good. What autonomous swarms mean for game development and creative work.
tags: [ai, agents, gamedev]
---

AI swarms are like really scary powerful. It's like having an entire office of employees for 2 seconds.
Why hire a 100k engineer for 6 months when you can hire 6 100k engineers for 1 month?

## xqc ai video
I saw the XQC clips. It was insane to watch this guy make money off the same method again: do something he has 0 clue about to farm clips and donos. He did it with [Kerbal Space Program](https://www.kerbalspaceprogram.com/) and it was really funny watching him use solid rocket boosters in orbit and make other silly mistakes*. He basically was yelling at [Claude](https://claude.ai/) all day, using no skills, telling it to make him a [roblox](https://www.roblox.com/) game, while talking like a maniac. It was hilarious to watch, and one part really stuck out to me.

### "swarm this bitch" - xqc to fable 5.2
**SWARM**. I've heard about the concept from articles about [Anthropic](https://www.anthropic.com/)/[OAI](https://openai.com/) workers that all have like 100 agent swarms always working for them doing stuff they care about ([Levent Alpoge](https://en.wikipedia.org/wiki/Levent_Alp%C3%B6ge) is probably a good example, dude found a proof for the [Riemann hypothesis](https://en.wikipedia.org/wiki/Riemann_hypothesis)) and that always intrigued me. I always thought about using subagents, but on most projects they just didn't make sense since what
could parallelism even do? But they do have their uses. Imagine you have a list of 100 cars and you want to have 1 agent to check each one. You complete the work in 100x the speed of a traditional linear agent, for basically the same cost (obviously each agent has that flat system prompt context which is technically more expensive).

### maniac prompting
I saw that famous `poteto` tweet saying you should be delusional in your prompts. I tried it and it sort of works. I managed to get a [WebAssembly](https://webassembly.org/) compile time from 4 seconds to 1.2 seconds once.
[poteto's delusional prompting tweet](https://x.com/poteto/status/2126754224843473374)

![poteto tweet describing delusional AI prompts for game development](/blog/gta7/poteto.webp)

Besides, the crazy thing is, watching XQC with 0 knowledge of how prompting works, what models to use, what reasoning mode means, what ultracode does, what fast mode does, manage to vibe code a roblox game just by yelling like a caveman really shocked me at how good ai was getting. I now take this maniac prompting ideology more seriously than just jokes, and perhaps `poteto`'s tweet wasn't super exaggerated.

## find car for mom

My mom asked me to find her competitive deals on leasing/buying a certified pre-owned EV to capitalize off of their crippling depreciation today. My dad tried at first, but his laziness got the best of him and he just told ChatGPT to do it with his $20 plan. Except he used chat mode, not work mode, and doesn't even use codex (despite having access to it). He only uses his claude access for work. Well, I had a bunch of [DeepSeek](https://www.deepseek.com/) credits lying around from dilly-dallying around a while ago, and decided why not burn them.


### locating cars 

I tried subagents out again for the first time in a long time, and told it to spawn as many as it needed to sort through all electric/hybrid/luxury leases and certified pre-owned cars it could find within a 50-mile radius of my city, and had it draft a multiphase plan to reduce the results of the agents in a survival of the fittest kind of thing.

It took about 20 min, used 3 waves of 10 subagents, and produced me a website with all the EV deals in town sorted by usefulness. 

![Car deals site](/blog/gta7/cars.webp)


I then worked on fine-tuning this output to my mom's liking, interior colors, cost, size, brand names, etc etc. Then I had another wave of agents download about 50 youtube videos (across 33 cars), read the transcript as a review, and sort out the worst cars. This was honestly the most impressive thing I tried today since it did a great job of eliminating actual lemons (no srsly).
We landed on about 10 cars before I had my mom manually veto 5, keeping the top 5 she liked.


I was frankly quite impressed by how fast the system generated that many cars and how fast it sorted it. Parallelism is really nice to have. And even cooler was the fact I didn't even dent my 5-hour limit that much (did hit 50% weekly tho).

I then tasked it with finding actual prices and dealerships near us which had these cars, finding their location and negotiability, procuring a list, and then also starting a conversation with each dealership (under a fake identity).

This eventually led my mom to find the car she did like and we're probably gonna test drive it soon. 

## OAI GPT6.3-Astra 
From the hour it launched, the stuff I saw on my X feed was just mindblowing. People with access to infinite tokens began flexing their early access projects, and the stuff they made was insane. Like I just couldn't comprehend how good this model was.

This post from Peter Gostev, the AI Capability Lead at Arena, really blew my mind. That wasn't [Blender](https://www.blender.org/) [MCP](https://modelcontextprotocol.io/). That was C++ code ????? 
I sent it to some friends who work on AI-assisted motion graphics rendering and they also were pretty shocked.

[Peter Gostev's GPT-6.3 Astra C++ render](https://x.com/petergostev/status/2131487507871322476)

![Peter Gostev GPT-6.3-Astra C++ render](/blog/gta7/gostev.webp)

For reference, 1 year ago, this is what AI could draw.

![AI drawing of a unicorn in TikZ](/blog/gta7/ai-drawing.webp)

### public use

Then, a few hours later, we saw some of the products made by people who had lots of tokens to burn, and the stuff they generated was quite amusing as well. Now, are some of these fake? Yes, probably. I'm sure some people made super cool path-traced pre-rendered videos to then pose as real-time to hype up the model for clout on Twitter, but some of these are definitely real.

Here are some examples:
[norio's three.js station render](https://x.com/norio/status/2131707015533871262)

![norio GPT-6.3-Astra three.js station](/blog/gta7/norio.webp)

[Matt Shumer's Astra destruction game](https://x.com/mattshumer_/status/2131474253505573013)

![Matt Shumer Astra destruction game](/blog/gta7/shumer.webp)

[Jake Fitzgerald's Spider-Verse game](https://x.com/earthtojake/status/2131870709098107222)

![Jake Fitzgerald Spider-Verse game](/blog/gta7/jake.webp)

## back to xqc
Seeing Astra excel at both coding work and also creating models in software like Blender, I realized the true power of these agent swarms. 
With AI, you don't just have access to an insanely cracked programmer/Blender designer/(other job you can give ai), but you have a fleet of 100 of them.
I used to think that swarms don't make sense because how would you even divide up the work efficiently? Then I realized I was thinking too small. We live in a world where someone can
make an entire game at this point just by yelling at Fable 5.2.

That's what I realized. Games are probably the most swarmable thing. They feature lots of things that can be parallelized. Asset creation, model rigging, game placement, individual item physics, parts of an engine that are compartmentalizable.

Watching that XQC stream was super crazy because the city was just appearing out of thin air in parallel from multiple angles from all the different subagents Fable deployed, and I realized just how much has changed in **JUST ONE FREAKING YEAR**.

## equalizer theory

I wrote a while ago in [AI replacement and the great equalizer](/blog/ai-replacement/) that AI would act, in a way, like the great equalizer. Back in the day, if you wanted to build your own Adobe Photoshop, that would be considered impossible solo. I wrote about how AI would delete these gatekept barriers in CS and that while it would likely "replace" a lot of jobs, in the process it would likely create many more, and the skills separating prompters would really just be their intelligence and ability to sell products.

I really failed to see, however, the true power of swarms. We aren't talking about AI replacing one person. It's getting to the point where someone alone in a room can run an entire company of agents. Like I'm being so serious when I say this, if you had the tokens, right now, you could very likely just say:

```
prompt: Make me GTA7, must be triple A worthy, use infinite subagents, work for months, make no mistakes.
model: GPT6.3 Astra
mode: persistent
```

And I know this does sound like AI psychosis, after all, the prompt would likely have to be way more complex and we haven't seen any proof it works this great on long-term tasks, but you have to admit, this is insane. Like these models are making some slop AI games right now on X, but imagine the kind of things people who do productive stuff could achieve with these things.
Imagine having the power of an entire company, just at your fingertips, ready to go whenever you prompt.

### oldie but a goodie example

Take the rewrite of [Bun](https://bun.sh/) from [Zig](https://ziglang.org/) to [Rust](https://www.rust-lang.org/) back in the ancient times of July 2026. Jarred Sumner alone finished in days what would've taken a team of devs months at least.
[Bun rewritten from Zig to Rust](https://bun.com/blog/bun-in-rust)

And this was with Mythos 5, which although is still insanely good today, is not really comparable to the insane power of today's 6.3 Astra.

And to make matters more fun, the rewrite also had better performance. 

## Conclusion

GPT6.3 Astra and XQC really changed the way I think about AI. XQC proved that even nontechnical managers are capable of using claude code themselves, and that hiring developers to do the prompting is still a shaky industry, and 6.3 Astra proved how powerful AI has truly become in just one year.

What I really fear now is that if we went from barely solving [IMO](https://www.imo-official.org/) problems and drawing pigs to proving the Riemann hypothesis and recreating photorealistic scenes with just C++, I can only imagine how insane the future is going to be. Where do you think AI will be in 2027?	

Honestly, the idea of a singularity doesn't even sound that far-fetched to me, and if humans do manage to make a machine capable of [RSI](https://en.wikipedia.org/wiki/Recursive_self-improvement), we might genuinely have a few Avengers Age of Ultron moments. 

### predictions

feel free to flame me on December 31st, 2027 if these don't happen:

- [hugging face](https://huggingface.co/) incident but way bigger and way more dangerous
- roblox slop games take over the entire site 100%
- photorealism becomes a bare minimum for "realistic" renderings now
- at least gpt 8.5
- another mathematical discovery ([millennium problems](https://en.wikipedia.org/wiki/Millennium_Prize_Problems))
	- specifically [Collatz conjecture](https://en.wikipedia.org/wiki/Collatz_conjecture)
- people still doubt AI and claim that they do a better job and all AI does is hallucinate
- swarms become common
- another billion dollar [YC](https://www.ycombinator.com/) startup

### are you an ai shill bootlicker?

No. I agree that the actions that some of these companies do are deplorable. Especially the ones related to the defense industry, lobbying, and data center construction without the consideration of local residents. I also don't support mass surveillance. 
I'm not some AI hype bro shill, believe me.

## related

- [AI replacement: will AI replace engineers, or become the great equalizer?](/blog/ai-replacement/)
- [Manipulating my pawns with an AI clone of myself](/blog/manipulating-my-pawns-with-an-ai-clone-of-myself/)
