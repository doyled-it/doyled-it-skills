<!-- diataxis: how-to -->

# Draw a branch map

Draw a branch map when the lead cannot follow how branches and merge requests
relate, for example when several drafts target one integration branch, one
branch replaces others, or work exists only locally. A picture settles this
faster than prose. Start from [the template](../templates/branch-map.html) and
replace its example lanes.

## Measure before drawing

Every line and label must come from a command, never from memory.

```sh
git fetch --prune origin
git rev-list --count origin/main..<branch>        # commits ahead
git rev-list --count <branch>..origin/main        # commits behind
git merge-base --is-ancestor <a> <b> && echo "a is in b"
git log -1 --format='%h %ad %an' --date=short <branch>
git branch --list --format='%(refname:short) %(upstream)'  # local-only work
```

From the forge, take each merge request's number, source, target, draft flag,
and latest pipeline status (`glab mr view`, `gh pr view`, or the API). Check
ancestry between every pair of branches that appear together: whether one
branch contains another decides where its lane forks.

## Lay it out

- Split the page into two zones separated by a thin rule. The forward path
  goes on top: the main line, the integration branch, the branch that will
  land, and any proposal. Older or superseded branches go below.
- Give each branch one horizontal lane. The left column holds the branch name
  in its lane colour and one plain line of role: owner, commit count, and
  relation, such as "builds on the search branch, plus 32 commits".
- Encode state in line style as well as colour: solid for a branch on the
  forge, grey dashed for local work that is not pushed, and accent dotted for a
  proposal that does not exist yet. Put a legend with small line samples at the
  top.
- Draw each merge request as a dashed arrow into its target lane, labelled with
  its number (`!12` on GitLab, `#12` on GitHub and Forgejo) and one status word
  such as "CI green", "CI running", or "never ran CI".
- Use few commit dots. Give each branch head a larger dot with a short commit
  identifier or date. Mark a future landing point with a hollow dashed ring.
- Show where a proposal's content comes from with a thin dotted arrow labelled
  "re-applied from here" or similar.
- Left to right is rough time order, not scale. Say so in the subtitle.

Under the diagram, add only two small boxes, "What exists today" (three
bullets) and "Proposed order" (numbered steps), and one footnote naming the
branches deliberately left out. Use readable names, never codes, and the
roadmap's words: merge request, never milestone.

## Check and show it

Save it next to the rendered roadmap page, for example `branches.html`, so it
stays out of the project repository. Open it beside the conversation; in Orca,
`orca tab create --url file://<path> --split right`. Take a screenshot and fix
every label that touches a line: anchor labels beside vertical arrows to the
far side (`text-anchor="end"`) and move labels off crossing lanes. Check both
light and dark themes. Update the "as of" date whenever you redraw it.
