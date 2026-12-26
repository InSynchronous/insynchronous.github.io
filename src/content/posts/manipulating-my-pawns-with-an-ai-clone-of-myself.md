---
title: Manipulating my pawns with an AI clone of myself
date: 2026-12-11
summary: Friends thought they were talking to me, but an AI clone was answering. A satire about building a DM harness trained on manipulation.
tags: [ai, satire]
---

TLDR: I made a custom AI harness that camps my Discord, detects when people DM me, analyzes their message, and creates a response that sounds just like the real me. They didn't notice a thing. Then I trained the AI on manipulation and psychology tactics and gave it goals to achieve to manipulate everyone like they're my pawns.

> this post is satire. I do like having friends, and I don't view them as pawns, but the AI manipulation was real.

## inspiration
There's a pretty famous show called Silicon Valley, which ran from 2014 to 2019, and the stuff they cover is really funny and really cool. They also, like, predicted the rise of LLMs, agents, and a lot more.

The show is really good, but that's a different topic for another day.

In one of the episodes, two programmers who always argue with each other are slacking off and arguing on Slack. One of them, Gilfoyle, decides to use his newfound AI tool to ragebait the other all day while he does work. It was pretty funny to watch, and I honestly thought this would never happen in real life. Then the LLM boom happened, and the omniscient superintelligent AI in that season wasn't a joke anymore. They even predicted that one of their AIs breaks encryption. Ironic, isn't it?

![Silicon Valley AI bot scene](/blog/pawns/silicon-valley.webp)

Video: [Gilfoyle Made A Bot (HBO)](https://www.youtube.com/watch?v=Y1gFSENorEY).

## infinite deepseek
I was really bored today at school and didn't feel like attending the school rally, so I camped in the library to be productive. Except I got bored of that fast and realized I wasn't using my AI subscription enough. I have an OpenCode Go ($10) plan and noticed that I only used 24% of it. So I did what I normally do: looked at every side project I had and started delegating agents to each, using DeepSeek V4.1 Flash 1017, which OpenCode advertises a lot. Except, no matter how many agents I deployed, it wouldn't even TOUCH my usage limits. It's insane.
OpenCode Go, for most people, means INFINITE DeepSeek. Not even exaggerating. Like, it's insane. And don't be fooled by the low Artificial Analysis ranking of DeepSeek; it's way better than it looks on paper. 

I was working on a project for my robotics team when I realized the writing sounded like total AI slop, so I tried finding prompts and skills to get around it. Along the way, I realized I have a blog with a bunch of very down-to-earth writing that you should totally read. I decided to point an agent at it with the sole goal of trying to write exactly as I would. It was fairly mid, only getting some details right, but there was still just *something off*. Something that gave it away that it wasn't *me writing it*, something that told me it was *complete AI slop*.

## flashback
About a month ago, I remember scrolling on X and noticing that Clavicular (yes, the one with 50 allegations who promotes drugs and looksmaxxing culture to his youth audience) was posting about really technical stuff out of seemingly nowhere. It only took me a couple of seconds to realize he was hired by a casino, which probably took over his social media.

![Screenshot of Clavicular post about AI-moderated Discord conversations](/blog/pawns/clavicular.webp)


P.S. My guess was super correct, because when the whole "Bitcoin is hacked by Anthropic" scare was pushed by Matthew Prince (CEO of Cloudflare), Clavicular started talking about elliptic curve encryption out of nowhere. And then, out of nowhere, the rapper Lil Pump started talking about it too.

Well, I saw this tweet a month ago, found it pretty funny, and moved on with my life. But now, with infinite DeepSeek and infinite boredom in hand, I remembered the tweet and the Silicon Valley show.

## idea formulation and testing
If the AI sucks at long-form writing, what if I just get my DMs with my friends itemized? Just for fun, I sent two agents to grab my Discord and Instagram DMs with selected people, then had them analyze as much as they could about my writing style before creating a skill about it. Well... let's just say the results were subpar for the continued existence of the Turing test.

![Screenshot of an AI-controlled DM conversation with Clavicular](/blog/pawns/clavicular-dm.webp)


I had an agent build me an A/B website where I would see a random conversation thread and have to guess if AI or I wrote the response. Except it kinda sucked, since I had a good memory of the messages I sent and therefore knew which one was AI. 

Besides, something just *felt off* about the messages...

### other people
I realized I'm probably biased. So I went to my friends (IRL) and had them take the A/B test. Except they couldn't even tell which responses were AI at all. Genuinely.

That was a really scary moment for me, because I realized an AI clone of me generated text convincing enough for them to assume it was real. Learning this, I went all in and built a full harness for managing my pawns.

## a/b testing but better
To solve the issue of me remembering exactly what I wrote, I flipped the script entirely. I had a website show me a random thread from a conversation I had with someone else, and I would add one more message to that thread, pretending to be my pawn. Then the AI would generate a response in my image, and I would write whether I thought it looked believable or not.

Somehow, it worked. I was genuinely confident in the responses it was outputting and realized how crazy accurate it was to my writing style.

![Screenshot of an A/B testing practice page built to test persuasive copy](/blog/pawns/ab-test.webp)


### reel engine
I realized I have a bunch of friends who send me Instagram Reels, but since I'm trying to quit scrolling, I don't really watch them, which leads them to think I'm ghosting them.
Worse, I have some friends who don't catch the hint and, instead of choosing to stop sending me Reels, just continue on and clutter my inbox.

However, Reels are a whole different game. The captions are almost never related to the video (usually some copypasta or SEO slop), the videos are hard to parse, and they often use niche jokes that are recent and difficult to explain to a humble AI agent.

Getting the system to work with Reels is quite interesting. Basically, I pull all the metadata I can (username, bio, caption), then take 5 still images equidistant in the Reel. I feed all of this into an LLM along with a ton of hand-labelled, in-depth analysis, and it crafts a reply based on my texting pattern.

The cool thing about Reels is that you can literally just reply with an emoji sometimes.

## Le Harness
Finally, I put this all together and used a Discord bot as the front door. The bot watches DMs, queues messages, builds a context window, and calls the model with my style skill, a short profile of the person, and the goal for that thread. Then it waits a few seconds and sends the reply, so my pawns don't realize the operation.

![Architecture diagram of the automated DM dispatch and AI reply harness](/blog/pawns/architecture.svg)


### the loop

The operation is quite simple: a message comes in, the bot checks if it's a Reel or text, builds context, asks the model for a reply, and schedules it. The model gets the last chunk of the conversation, the style skill, and a little memory file: name, what they're into, what we last talked about, and running bits.

I also added rules that had nothing to do with the model. Don't reply to every message. Don't reply in the same number of seconds every time. Don't send three paragraphs when one line will do. Don't use "LMAO" twice in a row.

![Dispatch dashboard](/blog/pawns/harness.webp)

Image: the dashboard, paused. **Names changed to anonymize them.**

The Reels pipeline is the same loop, just with a different context builder. Most of the time the reply is an emoji, which is honestly the most reliable part of the entire system. A human **COULD** write a paragraph about a Reel. A friend sends "💀" and moves on.

## the results

It worked. That's the uncomfortable part. Like, my pawns didn't even realize they were being played. I felt like Ayanokoji.
My techniques were too advanced for them to see. For those 5 minutes, I was on top of the world.

Short threads were clean. Reels got replies. Group chats stayed alive. I had more free time and less desire to check my phone. For a week, I felt like I had beaten the system.
I had successfully managed to stop scrolling Reels while maintaining all my connections with my mutuals, and not a single one of them thought I was ghosting. The power felt insane.

But I also felt like I was running customer support for my own life. The bot handled the small talk, and I handled the exceptions. The exceptions were the only parts that felt like friendship.

The A/B test stopped being fun when I couldn't tell which one was me. Not because the AI was perfect, but because I'd started writing like the AI. 
That's the actual scary part: you train it on your voice, then you start optimizing your voice for the thing that gets approved. I don't even know how I could prove this. I just know it's true.
Looking at my writing right now, I feel like I'm using that AI slop rule-of-twos thing. Or using punctuation too much. 

I realized I didn't become Ayanokoji; I was just watching a bot do a better job at maintaining a social life than me.

![AI lane thread](/blog/pawns/thread.webp)

Image: an AI lane thread from the dashboard. **Names and text were ran through ai to anonymize them.**

## manipulating the pawns

However, it took me a while to truly grasp how much power I had obtained. I realized an AI is probably more capable of staying consistent when following psychological goals than I am, so I decided to paste the 48 Laws of Power into the prompts. I then fed it goals for each one of my DMs and told it to practically attempt to achieve those goals without getting caught. It's basically the same concept as using a /goal prompt in any other harness, except it relies on when people reply. The cool thing is, because it had access to all the information, it was doing things I would've never done, like calculating average reply time by day of the week to optimize when manipulating would work. It could even predict my friends' answers.

### get invited to a **not so close** friend's house

The task I gave it was simple. I told it to become close enough to this friend over text that I could ask to come over, and they'd say yes. The fun thing is I don't even talk to this guy in real life that much. 

I was pretty scared because, for the first time, the system wasn't replying to people; it was proactively trying to initiate conversations with them to build bonds. 
Without going into too much detail, since the person didn't know my texting style that well, there was absolutely 0 risk. It did what a normal friend would do: scroll Instagram, send funny posts, ask about interests, ask about school life, ask about childhood, etc. And it was just insane to me that throughout this entire process, across multiple threads, this guy didn't even have a clue.

The operation ran for about 3 days before I decided to go for it. I gave the agent one task: convince bro to let me visit his place today.

And **IT WORKED??????**

![Recreated invite thread](/blog/pawns/invite.webp)


### ai summarization

Obviously, I wasn't talking to this guy much; 9/10 threads were AI. So I developed another feature: it would analyze previous threads, figure out where interests and current life events lay on the map, and what I needed to know. Since this was the first time, I also compared the summary to the real text threads, which took me about 20 minutes to read.

## Conclusion

Am I shocked and scared: yes.

Should you do this: probably not. It risks a lot, and I don't know how ethical this is.

Am I thinking about selling this as a product: yes. I'm being real: I talked to 5 people about this and they were dying to buy it.

I think the biggest concern I have is just how easy it was to clone my texting style. There's a scene in Silo where a character doesn't believe his sister actually wrote a text message, thinks something has happened, and that someone else has her phone, **just by the way she texts**. That's insane to think about when you realize nobody could tell it was AI. [Watch the scene](https://youtube.com/watch?v=xJrnnUsHrZ8).

I want to clarify: I don't write like AI. I managed to make AI write like me. 

For the reasons above, I chose not to open-source this project. It's sketchy and janky right now (literally using headless browsers to send automated messages), and to be honest, this sounds like something I can improve significantly if I figure out the missing piece. Perhaps it's better AI models. DeepSeek V4.1 Flash is like not that smart.

## related

- [AI replacement: will AI replace engineers, or become the great equalizer?](/blog/ai-replacement/)
- [Make GTA 7, make no mistakes: AI agent swarms and GPT-6.3 Astra](/blog/make-gta7-make-no-mistakes/)
