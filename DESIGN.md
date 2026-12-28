# Design

**Mood:** a workshop index. Plain, exact, quick to scan. It should read as a
sibling of [the portfolio site](https://lens-thinkering.github.io), not as a
product page.

Tokens are the custom properties at the top of
[`global.css`](src/styles/global.css). Use them; don't add one-off values.

## Rules

- **Color:** black on white, or near-white on near-black in dark mode. Grey is
  for secondary text. Blue means link, and nothing else. No tints, gradients or
  shadows.
- **Light and dark:** the site follows the device until the reader picks Light or
  Dark under the title. Each color token holds both values.
- **Type:** Inter in three weights: 400 for text, 700 for labels, 900 for
  headings. Monospace is only for the bordered note, counts and field names.
- **Structure:** 1px black rules divide the page. Hairlines divide rows. No
  rounded corners, cards, pills, badges or icons.
- **Frame:** subfields on the left, content in the middle, title and page facts
  on the right. The arrow marks where you are. Below 1080px the facts move under
  the content; below 760px the subfields fold into a menu.
- **Lists over grids:** entries are rows, so summaries can be read in one pass.
  Never show a placeholder for a missing image.
- **Pictures:** full column width with a 1px black border, caption
  below, then credit in grey. Pictures appear on entry pages, not in lists.
- **Videos:** a bordered line with the title, and the length when known. Pressing it swaps in the
  player; nothing loads from YouTube before that.
- **Diagrams:** 640 wide on white. Black 2px lines, two greys for secondary
  parts, 19px labels so they survive a phone. Few words, no decoration. Say so if
  it isn't to scale. Dark mode flips
  them, so keep them to black, white and grey. Photos and other people's figures
  are never recolored.
- **Words:** say what a thing is. No slogans, no "not just X", no tooltips
  hiding information a reader needs. Be plain about what is unreviewed.

## Where this comes from

The look follows the portfolio. The approach follows Every: decide the feeling
first and hold every choice to it
([Build Places, Not Products](https://every.to/source-code/build-places-not-products)),
write the taste down so people and agents can repeat it
([Compound Engineering](https://every.to/guides/compound-engineering)), and
avoid the look generators default to, such as cream backgrounds with large serifs
([Codex for Everything and Everyone](https://every.to/context-window/codex-for-everything-and-everyone)).
Every doesn't prescribe colors or fonts; those rules are ours.
