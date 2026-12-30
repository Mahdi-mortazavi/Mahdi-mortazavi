/**
 * The one file to edit.
 * Everything the profile says about me that is NOT read live from the GitHub
 * API lives here: positioning, availability, links, the curated project list
 * and the career timeline. Change a line, push, and the workflow redraws every
 * card and rewrites the README.
 */
export default {
  user: 'Mahdi-mortazavi',
  name: 'Mahdi Mortazavi',
  nameFa: 'مهدی مرتضوی',

  // One sentence a recruiter should remember.
  tagline: 'CTO and product engineer. I ship software people actually install.',

  // Availability. Set `open: false` to switch the green light off everywhere.
  status: {
    open: true,
    long: 'Open to remote roles, contract work and co-founding',
    short: 'Open to remote work',
  },
  zone: 'UTC+3:30, Iran',

  links: {
    email: 'mahdi.mortazavi.135@gmail.com',
    telegram: 'https://t.me/Mahdi_mortazavi1',
    linkedin: 'https://www.linkedin.com/in/mahdimortazavidev',
    hub: 'https://mahdi-mortazavi.github.io',
    community: 'https://t.me/Startup_legend',
  },

  // Curated, in this order. `line` is drawn on the band; the rest is text inside it.
  // `shot` is a real screenshot in assets/screens.
  projects: [
    {
      repo: 'relay', name: 'relay', sky: 'dawn', shot: 'relay.jpg',
      line: "Your phone's internet, on your PC. Encrypted, no root, no account.",
      seo: 'reverse tethering from Android to Windows over WireGuard',
      tagline: "Share your phone's internet with your PC over an encrypted WireGuard tunnel. No root, no server, no account.",
      points: [
        'One WireGuard tunnel carries the whole PC, TCP and UDP, so games, calls and installers all work.',
        'No server and no account: keys are created at pairing and destroyed when sharing stops.',
        'Kotlin and Compose on Android, .NET 8 and WinUI 3 on Windows, Go for the tunnel.',
      ],
    },
    {
      repo: 'angaros', name: 'Angaros', sky: 'morning', shot: 'angaros.jpg',
      line: 'Your phone, for your AI agents: SMS, codes and contacts, sealed end to end.',
      seo: "an MCP server that gives AI agents your phone's SMS, OTP codes and contacts",
      tagline: 'Your phone, for your AI agents: SMS, OTP codes, contacts and call log for any MCP client. End-to-end encrypted, self-hosted.',
      points: [
        'The relay only ever stores ciphertext (AES-256-GCM); the key travels by QR code and never touches it.',
        '22 typed MCP tools, a CLI, a Python SDK and a local REST API.',
        'SMS text is treated as untrusted input, and every send lands in a hash-chained audit log.',
      ],
    },
    {
      repo: 'flow', name: 'Flow', sky: 'noon', shot: 'flow.jpg',
      line: 'One decision a day. A focus and habit app that works fully offline.',
      seo: 'an offline focus timer and habit tracker for Android',
      tagline: 'One decision a day. An offline-first focus and habit app grounded in behavioural science.',
      points: [
        'Built around one decision a day, with a focus timer and habit tracking grounded in behavioural science.',
        'Fully offline: no account, no sync, no telemetry.',
        'Flutter and Riverpod, with a Persian-first right-to-left interface.',
      ],
    },
    {
      repo: 'overrun', name: 'Overrun', sky: 'gold', verb: 'Play it now',
      line: 'An arena shooter in a browser tab. Eight players online, zero asset files.',
      seo: 'a real-time multiplayer browser game on Cloudflare Durable Objects',
      tagline: 'A browser arena shooter that installs like an app, plays offline and takes eight players online. Zero asset files.',
      points: [
        'Client and server run the same simulation file: 60 Hz prediction in the browser, 20 Hz authority in a Durable Object.',
        'Client-side prediction with input replay, entity interpolation and a quantised binary protocol.',
        'Every mesh, texture and sound is generated in code. There are no asset files.',
      ],
    },
    {
      repo: 'sooda', name: 'Sooda', sky: 'dusk', shot: 'sooda.jpg',
      line: 'Know your profit before you sell. A price calculator for small shops.',
      seo: 'a profit, price and discount calculator that works offline',
      tagline: 'Profit, price and discount calculator for small shops. Offline-first, bilingual, no backend.',
      points: [
        'Profit, selling price and discount in both directions, for people who run a small shop.',
        'Offline-first PWA with no backend: install once and it keeps working.',
        'TypeScript and Vite, bilingual with full right-to-left support.',
      ],
    },
    {
      repo: 'purify', name: 'purify', sky: 'late',
      line: 'Clean a Windows disk without fear. Every clean can be undone.',
      seo: 'a private disk cleaner for Windows, in Rust and Tauri',
      tagline: 'Clean a Windows disk with confidence: fast, private and reversible. Built with Rust and Tauri.',
      points: [
        'Shows exactly what it found before it deletes anything, and every clean is reversible.',
        'Nothing is uploaded: the scan and the cleanup stay on the machine.',
        'Rust core with a Tauri interface, so it starts instantly.',
      ],
    },
    {
      repo: 'app', name: 'Nava', sky: 'night', shot: 'nava.jpg',
      line: 'A task manager reduced to what matters, with motion that breathes.',
      seo: 'a minimalist Flutter task manager',
      tagline: 'The art of reduction: a minimal productivity app with squircle design, haptics and breathing motion.',
      points: [
        'A task manager reduced to the essentials: squircle shapes, haptic feedback and breathing motion.',
        'Flutter and Dart, for Android and iOS.',
        'Bilingual, with a Persian right-to-left interface.',
      ],
    },
  ],

  // The questions visitors arrive with. Each strip opens to a short answer.
  visitors: [
    { id: 'hire', label: 'I want to hire you', sky: 'morning', md: `I work remotely at UTC+3:30, with a full working day of overlap with Europe, as a senior full-stack or product engineer or as a technical lead.

- **In one minute:** the [CV](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/blob/main/assets/Mahdi-Mortazavi-CV.pdf).
- **In ten minutes:** the [hiring page](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/tree/main/hire#readme), built to help you evaluate me quickly.
- **In depth:** three [case studies](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/tree/main/work#readme) with the decisions and what is still not done.` },
    { id: 'build', label: 'I have a product to build', sky: 'gold', md: `I take contract builds: AI agents, mobile apps, desktop tools, web apps, and the design that goes with them. If you need a technical co-founder, I'm already CTO of two products, so I know what the job takes.

- [How an engagement runs](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/tree/main/build#readme), step by step.
- [Start a project](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/issues/new?template=project.yml) in a short public form, or write on [Telegram](https://t.me/Mahdi_mortazavi1) if it is confidential.` },
    { id: 'code', label: 'I write code too', sky: 'dusk', md: `Everything above is open source, with its history in public.

- [Radar](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/tree/main/radar#readme): what is trending, breaking out and rising on GitHub, rebuilt all day.
- [Ship log](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/tree/main/log#readme): every release I have published.
- This page is code as well: the film is real 3D, projected to SVG by [one script](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/blob/main/.github/scripts/lib-film.mjs), with no libraries.
- [Ask me anything](https://github.com/Mahdi-mortazavi/Mahdi-mortazavi/issues/new?template=question.yml). I answer in public.` },
  ],

  // The tab bar. Each tab is a page in this repository, so GitHub becomes a
  // small site: overview, case studies, hiring, building, Persian.
  tabs: [
    { id: 'home', label: 'Overview', href: 'https://github.com/Mahdi-mortazavi' },
    { id: 'today', label: 'Today', dir: 'today' },
    { id: 'work', label: 'Case studies', dir: 'work' },
    { id: 'log', label: 'Ship log', dir: 'log' },
    { id: 'radar', label: 'Radar', dir: 'radar' },
    { id: 'hire', label: 'Hire me', dir: 'hire' },
    { id: 'build', label: 'Build with me', dir: 'build' },
    { id: 'fa', label: 'فارسی', dir: 'fa', rtl: true },
  ],

  // Radar: what the page watches for on my behalf. Everything here is a
  // filter, so tightening a line makes the page quieter, never noisier.
  radar: {
    window: 45,          // days: how new a repository must be to count as rising
    minStars: 200,       // floor for "rising in my fields"
    // A topic alone is not enough (people tag anything): the name or the
    // description must also match.
    topics: [
      { topic: 'mcp', match: 'mcp|model context protocol' },
      { topic: 'ai-agents', match: 'agent' },
      { topic: 'wireguard', match: 'wireguard' },
      { topic: 'flutter', match: 'flutter' },
      { topic: 'tauri', match: 'tauri' },
      { topic: 'cloudflare-workers', match: 'cloudflare|worker' },
    ],
    // Best of GitHub: the breakout repositories of the last `breakoutDays`
    // days, and the most-starred active projects in my own stack.
    breakoutDays: 30,
    breakoutStars: 1500,
    essentials: ['flutter', 'kotlin', 'rust', 'tauri', 'mcp', 'wireguard', 'cloudflare-workers'],
    // Never shown, wherever they come from.
    block: 'crypto|usdc|airdrop|token sale|casino|betting|nsfw|porn|cheat|crack|jailbreak',
    // Stars I gave: only established projects in the languages I work in.
    starred: {
      minStars: 100,
      langs: ['Kotlin', 'Dart', 'Rust', 'TypeScript', 'JavaScript', 'Python', 'Go', 'C#', 'Swift'],
      days: 180,           // "recently" has to mean recently
      hide: ['thecynetx/CyDrive', 'caamer20/Telegram-Drive'],
    },
    // Hacker News is used only as a source of repositories: stories from the
    // last `hnDays` days that link straight to a GitHub repo and got traction.
    hnPoints: 80,
    hnDays: 7,
  },

  // Architecture diagrams for the case studies in work/README.md.
  studies: [
    {
      id: 'relay', title: 'How relay moves a packet', both: true,
      alt: 'How relay works: the phone runs a WireGuard endpoint, the PC runs a WireGuard client, and every app on the PC goes through the encrypted tunnel',
      nodes: [
        { title: 'Android phone', lines: ['WireGuard endpoint', 'Kotlin, Compose, Go'] },
        { title: 'Windows PC', lines: ['WireGuard client', '.NET 8, WinUI 3, Go'] },
        { title: 'Every app', lines: ['The whole system', 'TCP and UDP, no leaks'] },
      ],
      links: ['encrypted tunnel', 'system route'],
      note: 'No server in the middle. Keys are made at pairing and destroyed when sharing stops.',
    },
    {
      id: 'angaros', title: 'What the Angaros relay can see', both: true,
      alt: 'How Angaros works: the phone seals messages with AES-256-GCM, a self-hosted Cloudflare relay stores only ciphertext, and the computer exposes them to AI agents as MCP tools',
      nodes: [
        { title: 'Android phone', lines: ['SMS and calls', 'seals everything'] },
        { title: 'Your relay', lines: ['Worker and D1', 'ciphertext only'] },
        { title: 'Your computer', lines: ['SQLite search', 'MCP, CLI, SDK'] },
        { title: 'AI agents', lines: ['22 MCP tools', 'any MCP client'] },
      ],
      links: ['AES-GCM', 'long-poll', 'MCP'],
      note: 'Both ends poll out over HTTPS, so there are no inbound connections and nothing to open.',
    },
    {
      id: 'overrun', title: 'One simulation, two clocks', both: true,
      alt: 'How Overrun works: the browser predicts the local player at 60 Hz while a Cloudflare Durable Object runs the same simulation at 20 Hz as the authority',
      nodes: [
        { title: 'Browser, PWA, APK', lines: ['Simulates at 60 Hz', 'predicts you instantly'] },
        { title: 'Durable Object', lines: ['Same code at 20 Hz', 'sole authority per match'] },
      ],
      links: ['quantised binary WebSocket'],
      note: 'Client and server run the same file, so prediction cannot drift from the authority.',
    },
  ],
};
