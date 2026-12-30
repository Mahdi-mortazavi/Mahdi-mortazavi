# Dots: an animated GitHub profile README header with your name

<a href="https://mahdi-mortazavi.github.io/Mahdi-mortazavi/dots/">
<picture>
  <source media="(max-width: 699px)" srcset="https://raw.githubusercontent.com/Mahdi-mortazavi/Mahdi-mortazavi/main/assets/live/make.svg" />
  <img src="https://raw.githubusercontent.com/Mahdi-mortazavi/Mahdi-mortazavi/main/assets/live/make-w.svg" width="100%" alt="Names drawn in dots, turning from one into the next" />
</picture>
</a>

Every dot is one day of your last year on GitHub. The days spell your name, line up as your calendar, then count your contributions. It is one SVG file with no JavaScript, so it plays inside a README.

**[Try it with your name](https://mahdi-mortazavi.github.io/Mahdi-mortazavi/dots/)**, then come back for the daily version. [راهنمای فارسی](https://mahdi-mortazavi.github.io/Mahdi-mortazavi/dots/fa/)

## Set it up

**1.** In your profile repository (the public one named after your username), add `.github/workflows/dots.yml`:

```yaml
name: Dots
on:
  schedule: [{ cron: "23 5 * * *" }]
  workflow_dispatch:
permissions:
  contents: write
jobs:
  draw:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: Mahdi-mortazavi/Mahdi-mortazavi/dots@main
        with:
          name: "Your Name"
          color: tomato
      - run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add dots
          git diff --cached --quiet || (git commit -m "Draw today" && git push)
```

**2.** Open the **Actions** tab, choose **Dots** and press **Run workflow**.

**3.** Paste this at the top of your `README.md`:

```html
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="dots/dots-still.svg" />
  <source media="(max-width: 699px)" srcset="dots/dots-phone.svg" />
  <img src="dots/dots.svg" width="100%" alt="Your Name, drawn with a year of GitHub contributions" />
</picture>
```

## Options

| Input | What it does | Default |
|:--|:--|:--|
| `username` | Whose contributions to draw | the repository owner |
| `name` | Shown in the corner | your GitHub name |
| `word` | Spelled in dots, in Latin letters | the first word of the name |
| `line` | The sentence under your name | Every dot is one day of my year. |
| `color` | tomato, yellow, lime, mint, sky, lilac, pink or bone | tomato |
| `out` | Folder to write to | dots |

It needs no token of your own and calls nothing except GitHub. The lettering is Bricolage Grotesque by Mathieu Triay, under the SIL Open Font License.
