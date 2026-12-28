---
title: "Automated Piping and Ducting: a Concept"
date: 2026-12-28
slug: "automated-piping-and-ducting-a-concept"
author: "Vasken Dermardiros"
draft: false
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

## What I've tried so far...

### Tests

We have a source and a bunch of sinks (pun intended). We have to feed each sink from the source. I built a bunch of progressively-harder test cases to be able to compare various approaches.

The test cases include approaches to see how pipes are placed on a Manhattan-type grid, how symmetries are handled, how strings of sinks are handled, how obstacles are avoided and if we can have simpler installations. The pictures should be self-evident.{{< sn >}}Click on the small "+" to expand the view to see the images.{{< /sn >}}

> [!note]- Basic
> ![1. straight pipe](setup_case_001.webp)
> 
> ![2. straight diagonal pipe](setup_case_002.webp)
> 
> ![3. pipe-elbow-pipe (axis-aligned)](setup_case_003.webp)
> 
> ![4. pipe-elbow-pipe-elbow-pipe (axis-aligned, 3D)](setup_case_004.webp)
> 
> ![5. 2 sinks, mirror split (yz-plane symmetry)](setup_case_005.webp)
> 
> ![6. 2 sinks along the same path](setup_case_006.webp)
> 
> ![7. 3 sinks, one per corner](setup_case_007.webp)
> 
> ![8. 3 sinks, one per corner, common riser](setup_case_008.webp)
> 
> ![9. 3 sinks, two along the way, one alone, common riser](setup_case_009.webp)
> 
> ![10. 3 sinks, all along the way](setup_case_010.webp)

> [!note]- Obstacles
> 
> ![11. 1 sink behind a wall box](setup_case_011.webp)
> 
> ![12. 2 sinks behind a wall box](setup_case_012.webp)
> 
> ![13. bathroom (3 fixtures), riser up through one floor slab](setup_case_013.webp)
 
> [!note]- Multi-Level
> ![14. bathroom over bathroom (6 fixtures), single riser through two slabs](setup_case_014.webp)
> 
> ![15. bathroom x3 stacked (9 fixtures), single riser through three slabs](setup_case_015.webp)
> 
> ![16. mirrored units sharing one riser (14 fixtures, 2 floors), extended slab](setup_case_016.webp)
> 
> ![17. one bathroom, fixtures on 3 walls, pipe routes around a partition](setup_case_017.webp)
> 
> ![18. corridor main, 4 units off both sides (12 fixtures), walls with sleeves](setup_case_018.webp)

### Approaches

1. **Full-optimization**: let the pipes be free! So routing can take any shape. Not being in a Manhattan grid is through penalizing the number of elbows used. There's no hard constraint or constraints through design. Obstacles are also a penalty. Use of jax and gradients to minimize the loss.
    - Result: although mathematically general, since constraints are soft, this doesn't find the optimal approach and doesn't handle stringed sinks well. It's impossible to force symmetries.
2. **Sequential A-star on a generalized Hanan grid**: force the problem onto a Manhattan layout with shared trunks and use of box obstacles. This is a rectilinear Steiner tree routing approach. It's discrete, there are no gradients, and it can simply be enumerated.
    - Result: much faster that previous method (even without parallelization tricks) since the feasible space is greatly reduced. Still can't force symmetries or to have a way to maintain a "draft" corridor branch.
3. **Method 2 + corridor merge**: the previous method worked alright but when we design piping, we like to do broad strokes for the corridors and do the final connections later. So this approach was to replicate that. Have a method to detect corridors, have a "lane" for that, and then branch from there.
    - Result: the corridors look good, but the final branch connections are just ok. For cases of the same arrangement on multiple floors, each floor can have a unique arrangement. Typically, engineers like to copy the design over since it simplifies construction.
4. **Bend-aware A-star**: adding in more heuristics, by including the bends in the problem, can we nudge the search to simplify the final part of the delivery?
    - Result: sort of worked better. The final delivery is simpler with more straight pipes and simple tap-offs.
5. **Hierarchical**: group sinks together and progressively split them such that the groups behave as a single aggregated sink, so piping would be basically straight and simple to feed it. Runners are designed using the Bend-aware A-star method and as we get closer to a sink, the grouping is split.
    - Result: yields a clean result and good enough for now

Shown below are the results for each method -- skipping the most basic cases. Click on the subtitles to check the specific methods. The isometric view is interactive.{{< sn >}}Click on the small "+" to expand the view to see the images.{{< /sn >}}

  

| Method | collision-free cases | total time s | total length m (valid) | total fittings (valid) | worst turns/path |
|---|---|---|---|---|---|
| Continuous (JAX, 1 manifold) | 6/14 | 10.51 | 164.00 | 11 | 3 |
| Stage 1 (A* draft) | 14/14 | 7.58 | 323.30 | 127 | 11 |
| Steiner (Stage 1+2, shipped) | 14/14 | 7.54 | 323.30 | 125 | 11 |
| Bend-aware A* (B) | 14/14 | 0.89 | 321.10 | 97 | 8 |
| Hierarchical (C) | 14/14 | 4.15 | 315.00 | 89 | 5 |

> [!note]- Case 5: 2 sinks, mirror split (yz-plane symmetry)
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.62 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | 2 | **20.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
>
> {{< plot src="results_case_005.plot" title="Case 5: routed layouts per method" >}}

> [!note]- Case 6: 2 sinks along the same path
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.51 | **23.00** | **2** | **1** | **24.20** | 2.50 | 3 | 2 | **1.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
>
> {{< plot src="results_case_006.plot" title="Case 6: routed layouts per method" >}}

> [!note]- Case 7: 3 sinks, one per corner
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.55 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
>
> {{< plot src="results_case_007.plot" title="Case 7: routed layouts per method" >}}

> [!note]- Case 8: 3 sinks, one per corner, common riser
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.60 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
>
> {{< plot src="results_case_008.plot" title="Case 8: routed layouts per method" >}}

> [!note]- Case 9: 3 sinks, two along the way, one alone, common riser
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.54 | 32.00 | 1 | **1** | 38.90 | 1.67 | 2 | 2 | **21.00** | 45.5 | yes |
> | Stage 1 (A* draft) | 0.00 | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
>
> {{< plot src="results_case_009.plot" title="Case 9: routed layouts per method" >}}

> [!note]- Case 10: 3 sinks, all along the way
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.58 | 14.00 | **1** | **1** | **15.20** | 1.67 | 2 | 2 | **2.00** | 7.7 | yes |
> | Stage 1 (A* draft) | 0.00 | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
>
> {{< plot src="results_case_010.plot" title="Case 10: routed layouts per method" >}}

> [!note]- Case 11: 1 sink behind a wall box
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.33 | 10.00 | 0 | 1 | 11.60 | 0.00 | 0 | 1 | 4.32 | 0.0 | **HITS** |
> | Stage 1 (A* draft) | **0.00** | **14.00** | 3 | **0** | 16.10 | 3.00 | 3 | **1** | 4.00 | **40.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **14.00** | 3 | **0** | 16.10 | 3.00 | 3 | **1** | 4.00 | **40.0** | yes |
> | Bend-aware A* (B) | 0.00 | **14.00** | **2** | **0** | **15.20** | **2.00** | **2** | **1** | **2.00** | **40.0** | yes |
> | Hierarchical (C) | 0.00 | **14.00** | **2** | **0** | **15.20** | **2.00** | **2** | **1** | **2.00** | **40.0** | yes |
>
> {{< plot src="results_case_011.plot" title="Case 11: routed layouts per method" >}}

> [!note]- Case 12: 2 sinks behind a wall box
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.52 | 14.00 | 0 | 1 | 15.50 | 0.50 | 1 | 1 | 4.00 | 0.0 | **HITS** |
> | Stage 1 (A* draft) | 0.00 | 18.00 | 3 | **1** | 21.60 | 3.50 | 4 | **1** | 8.00 | 28.6 | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | 18.00 | 3 | **1** | 21.60 | 3.50 | 4 | **1** | 8.00 | 28.6 | yes |
> | Bend-aware A* (B) | 0.00 | 18.00 | 2 | **1** | 20.70 | **2.00** | **2** | **1** | 6.00 | 28.6 | yes |
> | Hierarchical (C) | **0.00** | **16.00** | **1** | **1** | **17.80** | **2.00** | **2** | **1** | **4.00** | **14.3** | yes |
>
> {{< plot src="results_case_012.plot" title="Case 12: routed layouts per method" >}}

> [!note]- Case 13: bathroom (3 fixtures), riser up through one floor slab
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.57 | 11.39 | 4 | 1 | 12.89 | 3.67 | 4 | 2 | 0.02 | 12.8 | **HITS** |
> | Stage 1 (A* draft) | 0.02 | **10.40** | **4** | **2** | 12.80 | 4.00 | 5 | 3 | 2.00 | **3.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.02 | **10.40** | **4** | **2** | 12.80 | 4.00 | 5 | 3 | 2.00 | **3.0** | yes |
> | Bend-aware A* (B) | 0.01 | **10.40** | **4** | **2** | **12.50** | **3.67** | **4** | **2** | **1.00** | **3.0** | yes |
> | Hierarchical (C) | **0.01** | **10.40** | **4** | **2** | **12.50** | **3.67** | **4** | **2** | **1.00** | **3.0** | yes |
>
> {{< plot src="results_case_013.plot" title="Case 13: routed layouts per method" >}}

> [!note]- Case 14: bathroom over bathroom (6 fixtures), single riser through two slabs
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.68 | 22.10 | 5 | 1 | 24.20 | 3.33 | 4 | 2 | 1.00 | 68.7 | **HITS** |
> | Stage 1 (A* draft) | 7.17 | 17.15 | 8 | **5** | 22.13 | 6.17 | 9 | 7 | 3.60 | 30.9 | yes |
> | Steiner (Stage 1+2, shipped) | 7.10 | 17.15 | 7 | **5** | 21.83 | 5.17 | 7 | 7 | 3.60 | 30.9 | yes |
> | Bend-aware A* (B) | **0.05** | 18.00 | **4** | **5** | 21.96 | **3.67** | 5 | 5 | 4.20 | 37.4 | yes |
> | Hierarchical (C) | 0.06 | **16.85** | 5 | **5** | **20.63** | **3.67** | **4** | **3** | **2.60** | **28.6** | yes |
>
> {{< plot src="results_case_014.plot" title="Case 14: routed layouts per method" >}}

> [!note]- Case 15: bathroom x3 stacked (9 fixtures), single riser through three slabs
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.99 | 36.40 | 8 | 1 | 39.10 | 3.56 | 4 | 2 | 0.00 | 126.1 | **HITS** |
> | Stage 1 (A* draft) | **0.02** | 24.15 | 10 | **8** | 30.93 | 6.56 | 9 | 10 | **4.60** | 50.0 | yes |
> | Steiner (Stage 1+2, shipped) | 0.02 | 24.15 | 9 | **8** | 30.63 | 5.22 | 7 | 10 | **4.60** | 50.0 | yes |
> | Bend-aware A* (B) | 0.06 | 24.80 | 7 | **8** | 31.10 | 3.78 | 6 | 7 | 6.00 | 54.0 | yes |
> | Hierarchical (C) | 0.11 | **23.30** | **6** | **8** | **28.94** | **3.67** | **4** | **4** | 4.80 | **44.7** | yes |
>
> {{< plot src="results_case_015.plot" title="Case 15: routed layouts per method" >}}

> [!note]- Case 16: mirrored units sharing one riser (14 fixtures, 2 floors), extended slab
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 1.89 | 56.10 | 11 | 1 | 61.50 | 2.64 | 3 | 2 | 6.00 | 259.6 | **HITS** |
> | Stage 1 (A* draft) | **0.02** | 28.10 | 13 | 13 | 38.33 | 6.50 | 10 | 8 | **8.10** | 80.1 | yes |
> | Steiner (Stage 1+2, shipped) | 0.02 | 28.10 | 13 | 13 | 38.33 | 6.50 | 10 | 8 | **8.10** | 80.1 | yes |
> | Bend-aware A* (B) | 0.07 | 26.75 | 5 | 13 | 35.27 | 4.71 | 6 | 5 | 10.40 | 71.5 | yes |
> | Hierarchical (C) | 0.04 | **25.55** | **4** | **12** | **33.05** | **3.57** | **4** | **3** | 9.00 | **63.8** | yes |
>
> {{< plot src="results_case_016.plot" title="Case 16: routed layouts per method" >}}

> [!note]- Case 17: one bathroom, fixtures on 3 walls, pipe routes around a partition
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.58 | 10.48 | 6 | 1 | 12.59 | 4.33 | 5 | 2 | 0.03 | 26.3 | **HITS** |
> | Stage 1 (A* draft) | 0.01 | **9.80** | 6 | **2** | 13.16 | 4.67 | 7 | 4 | 3.20 | **18.1** | yes |
> | Steiner (Stage 1+2, shipped) | 0.01 | **9.80** | 6 | **2** | 13.16 | 4.67 | 7 | 4 | 3.20 | **18.1** | yes |
> | Bend-aware A* (B) | **0.01** | **9.80** | **5** | **2** | **12.26** | **3.67** | **5** | **3** | **1.20** | **18.1** | yes |
> | Hierarchical (C) | 0.01 | **9.80** | **5** | **2** | **12.26** | **3.67** | **5** | **3** | **1.20** | **18.1** | yes |
>
> {{< plot src="results_case_017.plot" title="Case 17: routed layouts per method" >}}

> [!note]- Case 18: corridor main, 4 units off both sides (12 fixtures), walls with sleeves
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 1.53 | 82.95 | 20 | 1 | 94.05 | 3.58 | 4 | 2 | 16.00 | 371.3 | **HITS** |
> | Stage 1 (A* draft) | **0.34** | 48.70 | 26 | 11 | 62.32 | 9.33 | 11 | 4 | 8.40 | 176.7 | yes |
> | Steiner (Stage 1+2, shipped) | 0.35 | 48.70 | 26 | 11 | 62.32 | 9.33 | 11 | 4 | 8.40 | 176.7 | yes |
> | Bend-aware A* (B) | 0.68 | 46.35 | 14 | 11 | 55.74 | 5.08 | 8 | 4 | 6.30 | 163.4 | yes |
> | Hierarchical (C) | 3.93 | **46.10** | **10** | **10** | **53.09** | **4.50** | **5** | **3** | **3.30** | **161.9** | yes |
>
> {{< plot src="results_case_018.plot" title="Case 18: routed layouts per method" >}}

## Future Direction

The Hierarchical approach is quite good, the only thing left to do is to have a way to pin down rooms as following a template (typical rooms) -- can also be mirrored. This way, we force the layout inside these rooms to be all the same; this also reduces the search space since we have fewer loose parameters. This property can be read from the BIM or IDF file or we can have an interactive way of setting this up quickly.

The examples in here are toy examples. I didn't include the diversity factors or any complex sizing or pressure loss calculations. That would come next.
