# Finding where exception routes disappear

A generator turns procedure manuals into process diagrams. For about a year,
successive rounds reworded prompts and judged the finished diagrams. Missing
exception routes kept turning up, and that review gave little evidence about
where they had disappeared.

The next round saved the rules the generator found, its coverage judgments,
the selected branch locations, the planned changes, and the drawing. Each
missing route was traced back to the step that first lost it. Most losses
began in planning. Very few began in drawing.

The team tested a combined redesign in one spike to see whether it could keep
more routes in the plan. The spike measured the redesign as a whole. Estimating
the contribution of each individual change would require a separate round.

| Step or result | Before | Change in the combined spike | After |
| --- | --- | --- | --- |
| Find the exception rules | Nearly always right | Kept the same input and rule-finding step | No measured score reported |
| Decide whether each rule is already covered | Right about one time in seven | Code groups related rules and checks recorded coverage | No measured score reported |
| Choose where to branch | Right about half the time | The model picks from valid locations listed by code | No measured score reported |
| Choose the shape of the change | Right about half the time | The model picks from a short list of shapes. Code builds and repairs the changes. | No measured score reported |
| Draw the supplied plan | Nearly always drew what it was given | The spike focused on planning | Largest source of remaining losses. No measured rate reported. |
| Keep exception routes in the plan | About three out of six | Combined result of the planning changes | About five out of six |

For the next round, hold the revised plan fixed and check which of its routes
make it into the diagram. Replay that same plan to test one drawing change at
a time.
