# Finding where exception routes disappear

A generator turns procedure manuals into process diagrams. For about a year,
successive rounds reworded prompts and judged the finished diagrams. Missing
exception routes kept turning up, and that review gave little evidence about
where they had disappeared.

The next round saved the rules the generator found, its coverage judgments,
the selected branch locations, the planned changes, and the drawing. Each
missing route was traced back to the step that first lost it. Most losses
began in planning. Very few began in drawing.

| Step | Before | After |
| --- | --- | --- |
| Find the exception rules | Nearly always right | Kept the same input and rule-finding step |
| Decide whether each rule is already covered | Right about one time in seven | Code groups related rules and checks recorded coverage |
| Choose where to branch | Right about half the time | The model picks from valid locations listed by code |
| Choose the shape of the change | Right about half the time | The model picks from a short list of shapes. Code builds and repairs the changes. |
| Draw the supplied plan | Nearly always drew what it was given | The drawing step became the largest source of remaining losses |

At roughly the scale of six routes, the revised plan kept about five where
the earlier plan kept about three. The next round therefore needed to look at
the gap between the improved plan and what made it into the diagram. Keep the
plan and drawing scores separate so a loss at either point stays visible.
