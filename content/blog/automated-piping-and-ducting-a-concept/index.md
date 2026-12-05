---
title: "Automated Piping and Ducting: a Concept"
date: 2026-11-18
slug: "automated-piping-and-ducting-a-concept"
author: "Vasken Dermardiros"
draft: true
---

## MEP Consultancy Tooling

When I was working at my first real job at an engineering consulting firm as an MEP engineer about 15 years ago now, I was building tooling to make my work more efficient, repeatable and quicker in Excel.

I made tools to help predict the heating and cooling load in a space, then to estimate the amount of air required to condition each zone and automatically select equipment, then I built tools to count the plumbing fittings to then size various pipes and their associated equipment (pumps, expansion tanks, chillers, boilers, cooling towers). These tools were made in Excel, Autodesk Revit and Python. Many of these sort of approaches are now integrated into Revit, Grasshopper + Ladybug and other BIM/BEM tools.

A part that I always wanted to do was to lay out the piping and ducting. Piping would be easier since they can be assumed to be lines, so we can start with that.

## The ~~Dummy~~ Naive Way

Having swallowed the AI/ML pill, one might think of training a machine learning model to place the pipes and ducts. Given a set of BIM models, we can train a model to learn where pipes should go.

Well. Let's think about it. Most of a building is just space with nothing in it (at least when you design to size and place building services, you ignore the furniture). So, what would an ML model predict? No pipe here! No pipe there! No pipe anywhere! And it would be right 99% of the time.

Not great. The whole process needs to be constrained a bit more.

## The Smarter Way

Listen. Let's be clear, pipes don't go *anywhere* even if they can. They go inside the walls, they're mostly aligned in a perpendicular *Manhattan* grid, and they're placed so that they can be maintained, i.e., in corridors, at a decent height, consistently aligned. For drains, well, they can only go down from the fixture; it's gravity operated (there are also some small nuances for floor drains to avoid soap bubbles surfacing, but KISS). Vents need to be above the fixtures.

Sizing pipes is also quite simple. Each fixture has a particular flow requirement, and there's a diversity factor since not everything runs at the same time. You would also want the system to be balanced such that your longest run or highest friction loss isn't a freak outlet (so that you're not left with a giant pump or a bunch of boosters followed by pressure reducing valves). So, ideally, we would need to calculate the pressure losses of multiple designs and pick the lowest.

Thing is, it's actually usually quite simple to do the piping. It's quite more difficult in retrofitting projects since we would have to reuse what's already there, or there would be architectural constraints.

Instead of solving the Riemann hypothesis, I spent some time with Claude to figure out this piping problem solution.

## Pipe Laying Approach

Pipes are laid against walls, ceilings, in straight lines, and they go perpendicular if they need to change direction. Another field that has similar constraints is in designing printed circuit boards (PCBs). PCB traces also are mostly perpendicular to each other and in straight lines. That industry has spent a lot more effort in auto-tracing.

## What I tried so far...
