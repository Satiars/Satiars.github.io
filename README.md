# Satiar Seifi: personal website

My CV site for SITE 1101 (Principles of Information Systems) at ADA University. It is plain HTML, CSS and JavaScript, so there is no build step.

## Pages

- **Home** (`index.html`): my name in 3D over slow blue wave layers. It shrinks into the nav as you scroll, then come a short intro, a few facts, my projects sliding sideways and a robot teaser.
- **About** (`about.html`): my background, in two modes. Read mode is seven chapters on a timeline. Robot mode is a small game where you drive a LEGO EV3 along tape and each checkpoint opens a chapter. It is based on our line follower from Project 3.
- **Projects** (`projects.html`): the three team projects from the course.

## Structure

```
index.html, about.html, projects.html
css/
  base.css          colours, fonts, resets
  components.css    wave canvas, glass nav, buttons, reveals, footer, page-change cover
  home.css, about.css, robot.css, projects.css
js/
  loader.js         loading ring, shown only on a slow connection
  common.js         runs on every page: reveals, smooth scroll, footer, page change
  layers.js         the WebGL wave background
  home.js           Home: 3D name, project strip, robot teaser
  projects.js       Projects: header waves, counting stats
  about.js          chapters, timeline rail, Read / Robot mode switch
  robot.js          the Robot mode game
  robot-sprite.js   draws the robot
  utils.js          small shared helpers
  data/chapters.js  About page text and tape colours, used in both modes
assets/img/         photos and illustrations
```

## Run it locally

The scripts are JavaScript modules, which browsers won't load from a double-clicked file. Use the Live Server extension in VS Code, or:

```
python -m http.server 5500
```

Then open <http://localhost:5500>.

## Built with

[GSAP](https://gsap.com) with ScrollTrigger for scroll animation, [Lenis](https://lenis.dev) for smooth scrolling, and the DM Serif Display and Geist fonts. I designed it in Figma and built it with help from Claude.
