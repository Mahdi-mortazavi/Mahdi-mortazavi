# Kashi: your GitHub year as an Isfahan tile wall

<picture>
  <source media="(max-width: 699px)" srcset="https://raw.githubusercontent.com/Mahdi-mortazavi/Mahdi-mortazavi/main/assets/live/kashi.svg" />
  <img src="https://raw.githubusercontent.com/Mahdi-mortazavi/Mahdi-mortazavi/main/assets/live/kashi-w.svg" width="100%" alt="A year of Mahdi Mortazavi's GitHub contributions drawn as an Isfahan star-and-cross tile wall" />
</picture>

*Kashi* (کاشی) is Persian for tile. This action turns your contribution graph into a star-and-cross wall like the ones in Isfahan, where I live. Every day is an eight-pointed star. The more you did, the brighter its glaze, and saffron is kept for your best days.

It is one JavaScript file with no dependencies. It runs in your own repository and calls nothing but the GitHub API, so there is no card server that can go down.

## Put it on your profile

**1.** In your profile repository (the one named after your username), add `.github/workflows/kashi.yml`:

```yaml
name: Kashi
on:
  schedule: [{ cron: "23 3 * * *" }]
  workflow_dispatch:
permissions:
  contents: write
jobs:
  wall:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: Mahdi-mortazavi/Mahdi-mortazavi/kashi@main
      - run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add kashi
          git diff --cached --quiet || (git commit -m "Lay today's tile" && git push)
```

**2.** Run it once from the Actions tab.

**3.** Add this to your `README.md`:

```html
<picture>
  <source media="(max-width: 699px)" srcset="./kashi/kashi-tall.svg" />
  <img src="./kashi/kashi-wide.svg" width="100%" alt="My year on GitHub, one tile a day" />
</picture>
```

## How the glaze is chosen

Days with no contributions stay unglazed. The rest are ranked against your own active days: the lowest 30% get the first glaze, then up to 60%, then up to 88%, and the top days are saffron. One record day therefore cannot make the rest of the year look empty.

## Run it on your machine

```sh
GITHUB_TOKEN=your_token node kashi.mjs your-username out
```

Made by [Mahdi Mortazavi](https://github.com/Mahdi-mortazavi). If you put it on your profile, I would love to [see it](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/issues/new?template=question.yml).
