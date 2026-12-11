# Satiar Seifi: personal website

My CV site for SITE 1101 (Principles of Information Systems) at ADA University. It is plain HTML, CSS and JavaScript, so there is no build step.

## Pages

- **Home** (`index.html`): a liquid name that ripples under the cursor, a portrait that turns from grey to colour, and a scroll through my story and projects.
- **About** (`about.html`): my background, in two modes. Read mode is a normal page. Robot mode is a small game where you drive a LEGO EV3 along tape and each checkpoint opens a chapter. It is based on our line follower from Project 3.
- **Projects** (`projects.html`): the three team projects from the course.

## Structure

```
index.html, about.html, projects.html
css/
  base.css          colours, fonts, resets
  components.css    nav, buttons, footer, cursor, wipe effect
  home.css, about.css, robot.css, projects.css
js/
  common.js         runs on every page: link roll, cursor, reveals, smooth scroll
  home.js           Home animations
  about.js          Read / Robot mode switch
  robot.js          the Robot mode game
  robot-sprite.js   draws the robot
  liquid.js         WebGL liquid effect
  utils.js          small shared helpers
  data/chapters.js  About page text, used in both modes and on Home
assets/img/         photos and illustrations
```

## Run it locally

The scripts are JavaScript modules, which browsers won't load from a double-clicked file. Use the Live Server extension in VS Code, or:

```
python -m http.server 5500
```

Then open <http://localhost:5500>.

## Built with

[GSAP](https://gsap.com) with ScrollTrigger for scroll animation, [Lenis](https://lenis.dev) for smooth scrolling, and the Big Shoulders Display and Geist fonts. I designed it in Figma and built it with help from Claude.
