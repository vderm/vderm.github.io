---
title: "Automated Piping and Ducting: a Concept"
date: 2026-12-28
slug: "automated-piping-and-ducting-a-concept"
tags: ["backend", "hvac"]
author: "Vasken Dermardiros"
math: true
draft: false
---

```
+------------------------------------------------------------+
| PROJECT TAG                                                |
+------------------------------------------------------------+
| Project : auto_piping                                      |
| Started : December 28, 2026                                |
| Status  : Prototype                                        |
| Repo    : https://github.com/vderm/auto_piping             |
+------------------------------------------------------------+
```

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

> [!wide]- Basic
> These are cases that should be trivial to solve. What we're looking for is to have nice straight lines and have a common trunk as much as possible.
>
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

> [!wide]- Obstacles
> Making it a little more realistic by adding in obstacles where we shouldn't have any piping going through. We can expand the obstacles to fill up the occupied room space to force the pipes into the wall cavities.
> 
> ![11. 1 sink behind a wall box](setup_case_011.webp)
> 
> ![12. 2 sinks behind a wall box](setup_case_012.webp)
> 
> ![13. bathroom (3 fixtures), riser up through one floor slab](setup_case_013.webp)
 
> [!wide]- Multi-Level
> In these test cases, we're expanding to have sinks on multiple floors or multiple rooms emulating a more realistic piping requirement.
>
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

All the approaches start with a shared optimization function and add in other factors. We basically want to connect everything with the least amount of piping while trying to keep them on a grid:

$$
J(T) = \underbrace{\sum_{e \in T} \lVert e \rVert_1}_{L(T)} \;+\; \lambda_f \left(n_\text{elbow} + n_\text{tee}\right) \;+\; \lambda_v \, L^{xy}_\text{tap}(T)
$$

Where:

- $L(T)$: total centreline length; L1 because segments are axis-aligned
- $n_{elbow}$, $n_{tee}$: fitting counts, elbows and tees
- $L_{tap}^{xy}$: horizontal length of the last segment into each fixture, i.e. prefer fixtures fed by a vertical drop/rise instead of a sideways jog
- $λ_f$ = $λ_v$ = 0.3 (metres of pipe per fitting / per metre of horizontal tap): placeholders, not derived from K-factors or cost. Basically assuming an equivalent distance per fitting.

#### 1. Full-optimization

Let the pipes be free! So routing can take any shape. Not being in a Manhattan grid is through penalizing non-axis aligned segments. There's no hard constraint or constraints through design. Obstacles are not considered, so pipes can go right through them. Use of jax and gradients to minimize the loss.

Result: although mathematically general, since constraints are soft, this doesn't find the optimal approach and doesn't handle stringed sinks well. It's impossible to force symmetries.

#### 2. Sequential A* on a generalized Hanan grid

Force the problem onto a Manhattan layout with shared trunks and use of box obstacles. This is an obstacle-avoiding rectilinear Steiner tree routing approach.{{< sn >}}NP-hard until AI proves that NP-hard isn't actually a thing.{{< /sn >}} It's discrete, there are no gradients, and the heuristic approach can simply be enumerated. The 2D-with-obstacles approach is proven to be optimal, the 3d-with-obstacles approach may not be optimal, but I'm an engineer and "good enough" is *good enough*. It's an A* method, so we start the tree at the source and connect each sink to the nearest point already on the tree. Try every sink and keep the shortest. There's a small tie-breaker to choose a more popular lane.

Result: much faster that previous method (even without parallelization tricks) since the feasible space is greatly reduced. Still can't force symmetries or to have a way to maintain a "draft" corridor branch.

#### 3. Method 2 + corridor merge

The previous method worked alright but when we design piping, we like to do broad strokes for the corridors and do the final connections later. So this approach was to replicate that. Have a method to detect corridors, have a "lane" for that, and then branch from there.

Result: the corridors look good, but the final branch connections are just ok. For cases of the same arrangement on multiple floors, each floor can have a unique arrangement. Typically, engineers like to copy the design over since it simplifies construction.

#### 4. Bend-aware A*

Adding in more heuristics, by including the bends in the problem while it's being solved, not just in $J$, can we nudge the search to simplify the final part of the delivery?

Result: sort of worked better. The final delivery is simpler with more straight pipes and simple tap-offs.

#### 5. Hierarchical

Group sinks together and progressively split them such that the groups behave as a single aggregated sink, so piping would be basically straight and simple to feed it. Runners are designed using the Bend-aware A-star method and as we get closer to a sink, the grouping is split. This is mirroring how a designer would do it, start with the corridor and go down the hierarchy until everything's connected.

Result: yields a clean result and good enough for now

### Comparison

Shown below are the results for each method -- skipping the most basic cases. Click on the subtitles to check the specific methods. The isometric view is interactive.{{< sn >}}Click on the small "+" to expand the view to see the images.{{< /sn >}}

You can replicate the results by running my code available on [my github here](https://github.com/vderm/auto_piping).

  

| Method | collision-free cases | total time s | total length m (valid) | total fittings (valid) | worst turns/path |
|---|---|---|---|---|---|
| Continuous (JAX, 1 manifold) | 6/14 | 10.51 | 164.00 | 11 | 3 |
| Stage 1 (A* draft) | 14/14 | 7.58 | 323.30 | 127 | 11 |
| Steiner (Stage 1+2, shipped) | 14/14 | 7.54 | 323.30 | 125 | 11 |
| Bend-aware A* (B) | 14/14 | 0.89 | 321.10 | 97 | 8 |
| Hierarchical (C) | 14/14 | 4.15 | 315.00 | 89 | 5 |

> [!wide]- Case 5: 2 sinks, mirror split (yz-plane symmetry)
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.62 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | 2 | **20.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **32.00** | **1** | **1** | **38.60** | **2.00** | **2** | **1** | **20.00** | **0.0** | yes |
>
> {{< plot src="results_case_005.plot" title="Case 5: routed layouts per method" >}}

> [!wide]- Case 6: 2 sinks along the same path
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.51 | **23.00** | **2** | **1** | **24.20** | 2.50 | 3 | 2 | **1.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **23.00** | **2** | **1** | 27.20 | **2.00** | **2** | **1** | 11.00 | **0.0** | yes |
>
> {{< plot src="results_case_006.plot" title="Case 6: routed layouts per method" >}}

> [!wide]- Case 7: 3 sinks, one per corner
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.55 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **30.00** | **0** | **1** | **39.30** | **0.00** | **0** | **1** | **30.00** | **0.0** | yes |
>
> {{< plot src="results_case_007.plot" title="Case 7: routed layouts per method" >}}

> [!wide]- Case 8: 3 sinks, one per corner, common riser
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.60 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Stage 1 (A* draft) | 0.00 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **33.00** | **0** | **1** | **42.30** | **1.00** | **1** | **1** | **30.00** | **0.0** | yes |
>
> {{< plot src="results_case_008.plot" title="Case 8: routed layouts per method" >}}

> [!wide]- Case 9: 3 sinks, two along the way, one alone, common riser
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.54 | 32.00 | 1 | **1** | 38.90 | 1.67 | 2 | 2 | **21.00** | 45.5 | yes |
> | Stage 1 (A* draft) | 0.00 | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **22.00** | **0** | 2 | **28.90** | **1.00** | **1** | **1** | **21.00** | **0.0** | yes |
>
> {{< plot src="results_case_009.plot" title="Case 9: routed layouts per method" >}}

> [!wide]- Case 10: 3 sinks, all along the way
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.58 | 14.00 | **1** | **1** | **15.20** | 1.67 | 2 | 2 | **2.00** | 7.7 | yes |
> | Stage 1 (A* draft) | 0.00 | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
> | Bend-aware A* (B) | 0.00 | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
> | Hierarchical (C) | **0.00** | **13.00** | **1** | 2 | 17.50 | **1.00** | **1** | **1** | 12.00 | **0.0** | yes |
>
> {{< plot src="results_case_010.plot" title="Case 10: routed layouts per method" >}}

> [!wide]- Case 11: 1 sink behind a wall box
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.33 | 10.00 | 0 | 1 | 11.60 | 0.00 | 0 | 1 | 4.32 | 0.0 | **HITS** |
> | Stage 1 (A* draft) | **0.00** | **14.00** | 3 | **0** | 16.10 | 3.00 | 3 | **1** | 4.00 | **40.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | **14.00** | 3 | **0** | 16.10 | 3.00 | 3 | **1** | 4.00 | **40.0** | yes |
> | Bend-aware A* (B) | 0.00 | **14.00** | **2** | **0** | **15.20** | **2.00** | **2** | **1** | **2.00** | **40.0** | yes |
> | Hierarchical (C) | 0.00 | **14.00** | **2** | **0** | **15.20** | **2.00** | **2** | **1** | **2.00** | **40.0** | yes |
>
> {{< plot src="results_case_011.plot" title="Case 11: routed layouts per method" >}}

> [!wide]- Case 12: 2 sinks behind a wall box
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.52 | 14.00 | 0 | 1 | 15.50 | 0.50 | 1 | 1 | 4.00 | 0.0 | **HITS** |
> | Stage 1 (A* draft) | 0.00 | 18.00 | 3 | **1** | 21.60 | 3.50 | 4 | **1** | 8.00 | 28.6 | yes |
> | Steiner (Stage 1+2, shipped) | 0.00 | 18.00 | 3 | **1** | 21.60 | 3.50 | 4 | **1** | 8.00 | 28.6 | yes |
> | Bend-aware A* (B) | 0.00 | 18.00 | 2 | **1** | 20.70 | **2.00** | **2** | **1** | 6.00 | 28.6 | yes |
> | Hierarchical (C) | **0.00** | **16.00** | **1** | **1** | **17.80** | **2.00** | **2** | **1** | **4.00** | **14.3** | yes |
>
> {{< plot src="results_case_012.plot" title="Case 12: routed layouts per method" >}}

> [!wide]- Case 13: bathroom (3 fixtures), riser up through one floor slab
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.57 | 11.39 | 4 | 1 | 12.89 | 3.67 | 4 | 2 | 0.02 | 12.8 | **HITS** |
> | Stage 1 (A* draft) | 0.02 | **10.40** | **4** | **2** | 12.80 | 4.00 | 5 | 3 | 2.00 | **3.0** | yes |
> | Steiner (Stage 1+2, shipped) | 0.02 | **10.40** | **4** | **2** | 12.80 | 4.00 | 5 | 3 | 2.00 | **3.0** | yes |
> | Bend-aware A* (B) | 0.01 | **10.40** | **4** | **2** | **12.50** | **3.67** | **4** | **2** | **1.00** | **3.0** | yes |
> | Hierarchical (C) | **0.01** | **10.40** | **4** | **2** | **12.50** | **3.67** | **4** | **2** | **1.00** | **3.0** | yes |
>
> {{< plot src="results_case_013.plot" title="Case 13: routed layouts per method" >}}

> [!wide]- Case 14: bathroom over bathroom (6 fixtures), single riser through two slabs
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.68 | 22.10 | 5 | 1 | 24.20 | 3.33 | 4 | 2 | 1.00 | 68.7 | **HITS** |
> | Stage 1 (A* draft) | 7.17 | 17.15 | 8 | **5** | 22.13 | 6.17 | 9 | 7 | 3.60 | 30.9 | yes |
> | Steiner (Stage 1+2, shipped) | 7.10 | 17.15 | 7 | **5** | 21.83 | 5.17 | 7 | 7 | 3.60 | 30.9 | yes |
> | Bend-aware A* (B) | **0.05** | 18.00 | **4** | **5** | 21.96 | **3.67** | 5 | 5 | 4.20 | 37.4 | yes |
> | Hierarchical (C) | 0.06 | **16.85** | 5 | **5** | **20.63** | **3.67** | **4** | **3** | **2.60** | **28.6** | yes |
>
> {{< plot src="results_case_014.plot" title="Case 14: routed layouts per method" >}}

> [!wide]- Case 15: bathroom x3 stacked (9 fixtures), single riser through three slabs
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.99 | 36.40 | 8 | 1 | 39.10 | 3.56 | 4 | 2 | 0.00 | 126.1 | **HITS** |
> | Stage 1 (A* draft) | **0.02** | 24.15 | 10 | **8** | 30.93 | 6.56 | 9 | 10 | **4.60** | 50.0 | yes |
> | Steiner (Stage 1+2, shipped) | 0.02 | 24.15 | 9 | **8** | 30.63 | 5.22 | 7 | 10 | **4.60** | 50.0 | yes |
> | Bend-aware A* (B) | 0.06 | 24.80 | 7 | **8** | 31.10 | 3.78 | 6 | 7 | 6.00 | 54.0 | yes |
> | Hierarchical (C) | 0.11 | **23.30** | **6** | **8** | **28.94** | **3.67** | **4** | **4** | 4.80 | **44.7** | yes |
>
> {{< plot src="results_case_015.plot" title="Case 15: routed layouts per method" >}}

> [!wide]- Case 16: mirrored units sharing one riser (14 fixtures, 2 floors), extended slab
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 1.89 | 56.10 | 11 | 1 | 61.50 | 2.64 | 3 | 2 | 6.00 | 259.6 | **HITS** |
> | Stage 1 (A* draft) | **0.02** | 28.10 | 13 | 13 | 38.33 | 6.50 | 10 | 8 | **8.10** | 80.1 | yes |
> | Steiner (Stage 1+2, shipped) | 0.02 | 28.10 | 13 | 13 | 38.33 | 6.50 | 10 | 8 | **8.10** | 80.1 | yes |
> | Bend-aware A* (B) | 0.07 | 26.75 | 5 | 13 | 35.27 | 4.71 | 6 | 5 | 10.40 | 71.5 | yes |
> | Hierarchical (C) | 0.04 | **25.55** | **4** | **12** | **33.05** | **3.57** | **4** | **3** | 9.00 | **63.8** | yes |
>
> {{< plot src="results_case_016.plot" title="Case 16: routed layouts per method" >}}

> [!wide]- Case 17: one bathroom, fixtures on 3 walls, pipe routes around a partition
> | Method | time s | length m | elbows | tees | score | turns/path (mean) | turns/path (max) | z levels | horiz. tap m | % over LB | clear |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | Continuous (JAX, 1 manifold) | 0.58 | 10.48 | 6 | 1 | 12.59 | 4.33 | 5 | 2 | 0.03 | 26.3 | **HITS** |
> | Stage 1 (A* draft) | 0.01 | **9.80** | 6 | **2** | 13.16 | 4.67 | 7 | 4 | 3.20 | **18.1** | yes |
> | Steiner (Stage 1+2, shipped) | 0.01 | **9.80** | 6 | **2** | 13.16 | 4.67 | 7 | 4 | 3.20 | **18.1** | yes |
> | Bend-aware A* (B) | **0.01** | **9.80** | **5** | **2** | **12.26** | **3.67** | **5** | **3** | **1.20** | **18.1** | yes |
> | Hierarchical (C) | 0.01 | **9.80** | **5** | **2** | **12.26** | **3.67** | **5** | **3** | **1.20** | **18.1** | yes |
>
> {{< plot src="results_case_017.plot" title="Case 17: routed layouts per method" >}}

> [!wide]- Case 18: corridor main, 4 units off both sides (12 fixtures), walls with sleeves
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

The examples in here are toy examples. I didn't include the diversity factors or any complex sizing or pressure loss calculations. That would come next. Sizing would feed back into routing by weighing each segment by its flow. Drains would add a monotonicity constraint since waste water flows due to gravity, so this piping can only slope downwards. Recirculated hot water turns the tree into a loop. And ducts would need a correction to obstacles to inflate them to match the duct size, and so on and so forth.

## Further reading

### The two papers this work leans on

- Müller-Hannemann, M. (2015). Generalized Hanan grids for geometric Steiner trees in uniform orientation metrics. In A. S. Schulz et al. (Eds.), *Gems of Combinatorial Optimization and Graph Algorithms* (pp. 37–47). Springer. https://doi.org/10.1007/978-3-319-24971-1_4
  A short survey of why many geometric network problems reduce to a Steiner tree on a finite grid. Its theorems are why a coarse grid of terminal and obstacle-face coordinates is enough, with no voxels.
- Li, L., & Young, E. F. Y. (2008). Obstacle-avoiding rectilinear Steiner tree construction. *Proc. IEEE/ACM International Conference on Computer-Aided Design (ICCAD)*.
  A maze router on the Hanan grid that keeps every tied shortest path and only picks among them at the end (MST + pruning), then removes U-shaped detours. It addresses the "first connection decides everything" problem that greedy growth has.

### Hanan grids: why a coarse grid is enough

- Hanan, M. (1966). On Steiner's problem with rectilinear distance. *SIAM J. Appl. Math.* 14, 255–265.
  The original result: some shortest rectilinear Steiner tree has all its branch points on the grid through the terminals.
- Snyder, T. L. (1992). On the exact location of Steiner points in general dimension. *SIAM J. Comput.* 21(1), 163–180.
  Extends Hanan's result to *d* dimensions, which covers 3-D piping.
- Du, D.-Z., & Hwang, F. (1992). Reducing the Steiner problem in a normed space. *SIAM J. Comput.* 21(6), 1001–1007.
  A much shorter proof of the *d*-dimensional result.
- Zachariasen, M. (2001). A catalog of Hanan grid problems. *Networks* 38, 76–83.
  Variants where a Hanan-type grid still applies: weighted regions, group Steiner trees, Manhattan networks, facility location.

### Complexity: why heuristics

- Garey, M., & Johnson, D. (1977). The rectilinear Steiner tree problem is NP-complete. *SIAM J. Appl. Math.* 32, 826–834.
- Karp, R. M. (1972). Reducibility among combinatorial problems. In R. E. Miller & J. W. Thatcher (Eds.), *Complexity of Computer Computations* (pp. 85–103). Plenum Press.
- Bern, M. W., & Plassmann, P. E. (1989). The Steiner problem with edge lengths 1 and 2. *Inf. Process. Lett.* 32(4), 171–176.
- Borradaile, G., Klein, P. N., & Mathieu, C. (2009). An O(n log n) approximation scheme for Steiner tree in planar graphs. *ACM Trans. Algorithms* 5(3).
- Müller-Hannemann, M., & Schulze, A. (2007). Hardness and approximation of octilinear Steiner trees. *Int. J. Comput. Geom. Appl.* 17(3), 231–260.
- Brazil, M., & Zachariasen, M. (2014). The uniform orientation Steiner tree problem is NP-hard. *Int. J. Comput. Geom. Appl.* 24(2), 87–106.

### Obstacles, hard and soft

- Müller-Hannemann, M., & Peyer, S. (2003). Approximation of rectilinear Steiner trees with length restrictions on obstacles. In *Algorithms and Data Structures (WADS 2003)*, LNCS 2748, 207–218. Springer.
- Müller-Hannemann, M., & Schulze, A. (2006). Approximation of octilinear Steiner trees constrained by hard and soft obstacles. In *Algorithm Theory (SWAT 2006)*, LNCS 4059, 242–254. Springer.
  These two show that *soft* obstacles (ones you may cross at a cost) break the Hanan-grid guarantee. That matters for ducts and clearance zones.

### Books and history

- Hwang, F. K., Richards, D. S., & Winter, P. (1992). *The Steiner Tree Problem.* Annals of Discrete Mathematics 53. North-Holland.
- Prömel, H., & Steger, A. (2002). *The Steiner Tree Problem: A Tour through Graphs, Algorithms, and Complexity.* Vieweg.
- Lengauer, T. (1990). *Combinatorial Algorithms for Integrated Circuit Layout.* Wiley.
- Brazil, M., Graham, R. L., Thomas, D. A., & Zachariasen, M. (2014). On the history of the Euclidean Steiner tree problem. *Arch. Hist. Exact Sci.* 68, 327–354.

### Beyond right angles (only if 45° runs are ever allowed)

- Brazil, M., Thomas, D. A., & Winter, P. (2000). Minimum networks in uniform orientation metrics. *SIAM J. Comput.* 30(5), 1579–1593.
- Lee, D. T., & Shen, C. F. (1996). The Steiner minimal tree problem in the λ-geometry plane. In *Algorithms and Computation (ISAAC 1996)*, LNCS 1178, 247–255. Springer.
- Lin, G. H., & Xue, G. (2000). Reducing the Steiner problem in four uniform orientations. *Networks* 35(4), 287–301.
- Yan, G. Y., Albrecht, A. A., Young, G. H. F., & Wong, C. K. (1997). The Steiner tree problem in orientation metrics. *J. Comput. Syst. Sci.* 55, 529–546.

### Obstacle-avoiding routing in chip design

Chip designers solve the same problem for wires: right-angle routing around blockages.

- Clarkson, K. L., Kapoor, S., & Vaidya, P. M. (1987). Rectilinear shortest paths through polygonal obstacles in O(n log² n). *Proc. ACM Symposium on Computational Geometry*, 251–257.
- Wu, Y. F., Widmayer, P., Schlag, M. D. F., & Wong, C. K. (1987). Rectilinear shortest paths and minimum spanning trees in the presence of rectilinear obstacles. *IEEE Trans. Computer-Aided Design* 36(3), 321–331.
- Ganley, J., & Cohoon, J. P. (1994). Routing a multi-terminal critical net: Steiner tree construction in the presence of obstacles. *Proc. International Symposium on Circuits and Systems*, 113–116.
- Zheng, S. Q., Lim, J. S., & Iyengar, S. S. (1996). Finding obstacle-avoiding shortest paths using implicit connection graphs. *IEEE Trans. Computer-Aided Design* 15(1), 103–110.
- Yang, Y., Zhu, Q., Jing, T., Hong, X., & Wang, Y. (2003). Rectilinear Steiner minimal tree among obstacles. *Proc. IEEE ASICON*, 348–351.
- Wu, H., Feng, Z., Jing, T., Hong, X., Yang, Y., Yu, G., Hu, X., & Yan, G. (2004). FORst: A 3-step heuristic for obstacle-avoiding rectilinear Steiner minimal tree construction. *Journal of Information and Computational Science*, 107–116.
- Zhou, H. (2004). Efficient Steiner tree construction based on spanning graphs. *IEEE Trans. Computer-Aided Design* 23(5), 704–710.
- Wu, H., Jing, T., Hong, X., Feng, Z., Hu, X., & Yan, G. (2005). An-OARSMan: Obstacle-avoiding routing tree construction with good length performance. *Proc. ASP-DAC*, 7–12.
- Shen, Z., Chu, C., & Li, Y. (2005). Efficient rectilinear Steiner tree construction with rectilinear blockages. *Proc. ICCD*, 38–44.
- Shi, Y., Jing, T., He, L., Feng, Z., & Hong, X. (2006). CDCTree: Novel obstacle-avoiding routing tree construction based on current driven circuit model. *Proc. ASP-DAC*.
- Feng, Z., Hu, Y., Jing, T., Hong, X., Hu, X., & Yan, G. (2006). An O(n log n) algorithm for obstacle-avoiding routing tree construction in the λ-geometry plane. *Proc. ISPD*, 48–55.
- Wu, P. C., Gao, J. R., & Wang, T. C. (2007). A fast and stable algorithm for obstacle-avoiding rectilinear Steiner minimal tree construction. *Proc. ASP-DAC*, 262–267.
- Hentschke, R., Narasimham, J., Johann, M., & Reis, R. (2007). Maze routing Steiner trees with effective critical sink optimization. *Proc. ISPD*.
- Lin, C. W., Chen, S. Y., Li, C. F., Chang, Y. W., & Yang, C. L. (2007). Efficient obstacle-avoiding rectilinear Steiner tree construction. *Proc. ISPD*.
  The previous best result that Li & Young (2008) compare against. Its "U-shape" refinement is close to the corridor merge idea.
