# One GitHub README, two themes: swapping SVG cards with `<picture>`

A dark label on a transparent SVG can look fine on a white README and disappear on a dark one. On my profile I keep the layout the same and change the artwork instead. GitHub can display the right asset without a script running on the page.

## Try it with one card

Put two versions of a card in the same directory. Give them the same canvas size and content, but choose text, background and accent colors for each theme. In `README.md` at the root of the repository, use this HTML instead of a Markdown image:

```html
<picture>
  <source media="(prefers-color-scheme: dark)"
          srcset="profile/cards/header-dark.svg">
  <img src="profile/cards/header-light.svg"
       width="100%"
       alt="Kenan Gain — computer engineer and full-stack developer">
</picture>
```

The `<source>` is the dark option. If its media query doesn't match, the browser uses the `<img>` fallback. Keep the description on the `<img>`: it describes the content in both versions. The paths above are relative to the root README; adjust them if you copy the example to a nested document.

## See the two assets

| Light artwork | Dark artwork |
| --- | --- |
| ![Light version of the pixel portrait and name](../profile/cards/header-light.svg) | ![Dark version of the same portrait and name](../profile/cards/header-dark.svg) |

To test the switch, open the [rendered README](../README.md), change the browser's preferred color scheme, and check that the text stays legible and the layout doesn't jump. If you see alt text instead, open each SVG from the repository and check the path and filename case first.

## Generate the pair instead of maintaining two READMEs

In [my renderer](../profile/render.mjs), each card is drawn once per theme. A helper named `pic()` then writes the `<picture>` markup using those two filenames. I edit [one config](../profile/config.json); the [scheduled GitHub Actions workflow](../.github/workflows/profile-cards.yml) refreshes the assets. You don't need that build system for a single card: start with the two files and the snippet above.
