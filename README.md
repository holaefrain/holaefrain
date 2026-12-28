<picture>
  <source media="(min-width: 700px) and (prefers-color-scheme: dark)" srcset="assets/hero-wide-dark.svg">
  <source media="(min-width: 700px)" srcset="assets/hero-wide-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-phone-dark.svg">
  <img src="assets/hero-phone-light.svg" width="100%" alt="Efrain Cuessy, full-stack developer, C++ first. I build software for music. Below, squares from the contribution graph twinkle as they drift past.">
</picture>

I'm a full-stack developer who works in C++ first. Most of what I build is for music: making it, collecting it, and getting people in a room to dance to it.

### [DOOF](https://github.com/holaefrain/DOOF)

A kick drum synth plugin (VST3 and standalone) built in C++ with JUCE. You draw the pitch and volume curves instead of picking samples. Edits reach the audio thread through a single atomic pointer swap, so it never waits on a lock.

### [CR8](https://github.com/holaefrain/CR8)

A desktop vinyl manager for DJs and collectors, built with Electron and Node. It searches Discogs, finds each track's BPM and key, and prints crate labels. When a track isn't listed on Beatport, it works out tempo and key from the audio itself.

### [CLUBCUESSY](https://github.com/holaefrain/CLUBCUESSY-Website)

<a href="https://www.clubcuessy.com"><img src="assets/clubcuessy.jpg" width="560" alt="CLUBCUESSY's upcoming events page, showing a collage poster for a lucha libre Halloween party"></a>

The site for my dance music collective in Provo, Utah. Hand-written HTML, CSS and JavaScript on a Node and Express server, with event pages, a poster archive, articles, and ticket sales through Stripe. See it live at [clubcuessy.com](https://www.clubcuessy.com).

**Also:** [Debrief](https://github.com/holaefrain/CS-260---Debrief), a dating app in React, Node and MongoDB, and [Chess](https://github.com/holaefrain/chess), a multiplayer game in Java with WebSockets and MySQL.

**Get in touch:** [efraincuessy@gmail.com](mailto:efraincuessy@gmail.com) or [LinkedIn](https://www.linkedin.com/in/holaefrain/)
