---
title: "How I'm thinking about AI and engineering"
date: 2026-12-05
slug: "how-i-m-thinking-about-ai-and-engineering"
description: "AI to help build reusable jigs"
author: "Vasken Dermardiros"
draft: false
---

## How Often Would This Need to be Done?

"If the only tool you have is a hammer, you tend to see every problem as a nail." -- Ancient Chinese Proverb{{< sn >}}Not exactly, it's more likely by some guy named Abraham{{< /sn >}}

I'm seeing a lot of AI Agents used to do absolutely anything. As much as that's interesting, it's not as-of-today economical{{< sn >}}As of November 2026, things might change in the future{{< /sn >}}. Neither is it predictable. These chat sessions end up being *one-off* analyses, a prototype. Even if the session is converted into a `SKILL.md` file, it's never absolutely consistent.

You know what *is* consistent? A mould. A template. A jig. A program.

The way I think about it is like how products are mass-produced. It's fine to make the first example by hand, free-form, bespoke. Then, figure out how it should work and make it into a jig that can be reused consistently; still within the regime of doing something hundreds of times. And then, depending on what's the final use, it can be made into a program or compiled to run with maximum performance for millions of times.

I've always had this XKCD diagram in mind:

![XKCD: Is It Worth the Time?](https://imgs.xkcd.com/comics/is_it_worth_the_time.png)

When coding was expensive, I would show this to my team. I would write a script for things I ended up doing a few times, and then run them on a schedule.

Today, coding is quasi-free with LLMs, but this still holds.

## LLM Tooling

LLMs started as simple chatbots, then people wanted to use them to do stuff. People realized, LLMs were horrible in doing simple calculations. It basically tries to remember the answer instead of computing it. So, developers gave the LLM instructions to use tools, like a calculator, and it was good. Many developers built all kinds of tools, and a standard was needed, and so developers at Anthropic invented the model-context protocol (MCP), and it was good. As the number of tools available to the LLM increased, it got confused, and so developers at Anthropic invented the `SKILL.md` form of progressive disclosure, and it was good. And finally we didn't want to keep pressing ENTER all the time, so developers put the LLM calls in a for-loop, called it an "Agent", and it was good. Agents needed some ways of managing how their initialized, which prompt tells it whoz a good boi, whoz a good boi, and the harness was made, and it was good. Everything was very good.

Except, I've used MCP tools in a corporate setting in the past, and I don't find it to be particularly more interesting than a CLI tool. A `SKILL.md` can perfectly explain what the CLI tools are and what they're used for. This would guide the LLM well enough. The advantage of the CLI, is that it can be used directly in a program  later and doesn't require some MCP server to be running. So, let's keep to using a CLI tools.

## *De Facto* Code Mode

Next, if you've used ChatGPT, Claude, etc. these days, if you pay attention, you will notice that for analyses, it basically creates a Python file, runs it, and produces the output. Then, it throws out the program. If the analysis is useful and to be repeated, we should keep it, generalize it and transform it into a CLI tool, and then build from there. Coding LLMs are more and more *inclined* to simply use Python or other coding languages for everything they do. Even OCR, building presentations or manipulating Excel files, if you look, it's all Python code.

We've effectively gone up a level of abstraction{{< sn >}}The same way that we almost never venture down to write the C/C++/XLA code when coding in Python, we're at the point in time that we don't venture down to write the Python code when building software with an LLM. In both cases, we do at least look at the output of the lower level.{{< /sn >}}. We now write or dictate "code" as mostly human language, where the LLM *generatives* it to Python. We look at the Python code today, but who knows for how much longer. At least, the atomic functions don't matter as long as there are tests. Designing the software architecture still remains our work. We need to be extra deliberate when designing the specifications because AI coding very easily and quickly becomes unwieldy slop. It's almost like the AI wants to drown its own self in context and get hopelessly lost. We mustn't let this happen! And since code is free, we technically have more time to think and do things more deliberately.{{< sn >}}Actually, it's the opposite effect. Many startup CEOs are ending up in the hospital because of the fear that anyone can nullify your moat easily, so the solution is to go ever fasterer!{{< /sn >}}

## Process

So LLMs generate code. If parts of this code is good, let's just store it somewhere and give it a simple CLI that other agents can compose off of. Ideally, we have simple tests around them too if they're strictly computational.

Since these chunks of code is just code, it can be then used to process private data. You can manually point Python to the directory of the private files and use the script no problem. Nothing would leak out to those big AI companies.

What used to be analyses, processes, integrations, pipelines can be tailor-made for your specific need. You could use Airflow, Node-RED and mature software to pipe everything together. Or, just use these small software jigs to batch some work and once you're done, just throw out the code. There's probably a small project in here to cache these snippets and if they're not used, they get thrown out; of course, snippets that are used a lot, can be productionized.

That said, it feels like a lot of smaller SaaS companies have all lost their edge or moat. I don't think anyone is going to pay for a PDF to text file conversion service anymore.

## Where Things Might be Heading

These models are getting smarter, but, if you read the news, it looks like putting a bunch of these agents together is achieving more than a single agent by itself. Swarms of agents. Think of [Conway's Game of Life](https://playgameoflife.com/), but each pixel is an agent, and we get crazy results that no single agent could've produced. An emergence from emergence!

So if intelligence is starting to plateau, and we've pushed these agents towards honest and positive alignment, what's next? One approach would be to "burn" the agents into the hardware and use hot-loaded LoRA layers for specialists -- think of what Taalas is doing, now part of AMD. Language, grammar, *common sense* are invariant and base requirements for higher intelligence. Decision models is basically an output head that's cut short. Perhaps like we have NPUs now, we can have ASIC-type hardware with an LLM on it and it would run in the low wattages. Of course, these things would not learn anything new. The plane didn't need to be a giant bird for it to be useful. 

Most of our needs are quite basic most of the time, for the times that it's a bit more challenging, we can call a model.

That's all for now.
