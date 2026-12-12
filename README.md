<div align="center">

# Satiar Seifi

**My personal website for SITE 1101 (Principles of Information Systems) at ADA University.**

[**Visit the site →**](https://satiars.github.io) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/satiar-seifi) &nbsp;·&nbsp; [GitHub](https://github.com/Satiars)

![HTML](https://img.shields.io/badge/HTML-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-222222?style=flat-square&logo=githubpages&logoColor=white)

</div>

---

## About this project

This is my CV website, built for Project 4 of SITE 1101. It is plain HTML, CSS and JavaScript with no build step, and it is hosted on GitHub Pages.

I designed it in Figma first: dark ink-blue wave layers in the background, my name in 3D on the Home page, and a glass nav bar. Then I built it with help from Claude.

## Pages

| Page | File | What's on it |
| --- | --- | --- |
| **Home** | `index.html` | My name in 3D over moving waves. It shrinks into the nav as you scroll, then you get a short intro with my photo, a few facts about me, my projects sliding sideways and a teaser for the robot game. |
| **About** | `about.html` | My background in seven chapters, from school to ADA University. You can read it as a timeline (Read mode) or drive a robot to unlock each chapter (Robot mode). |
| **Projects** | `projects.html` | Six projects, each with a description, photos and, for the course projects, a video. |

### Projects on the site

| # | Project | Type |
| --- | --- | --- |
| 01 | **Logic gates from transistors** (SITE 1101 Project 1) | Hardware, team leader |
| 02 | **Hour of AI at School No. 29** (SITE 1101 Project 2, Hour of Code) | Teaching, team leader |
| 03 | **EV3 line follower** (SITE 1101 Project 3, Robotics) | Robotics, team leader |
| 04 | Internship at Saya Group | Three RTU control panels for substations |
| 05 | Lab Tracker | Flask web app for a school science lab |
| 06 | 3-blade vs 4-blade wind turbines | Physics experiment and simulation |

## 🤖 Robot mode (the gamified About page)

Robot mode turns my About page into a small game based on our line follower from Project 3. You drive a LEGO EV3 along a strip of tape, and every coloured checkpoint it reads opens a chapter of my story. The run ends at ADA University.

- **Desktop:** `←` `→` or `A` `D` to drive
- **Phone:** hold the arrow buttons
- The HUD shows speed, distance, gyro angle and the colour sensor reading, like the real robot
- If the robot loses the tape, it sweeps side to side until it finds it again, the same way ours did

Prefer to just read? Press **Read mode** at the top of the page.

## Folder structure

```
.
├── index.html            Home
├── about.html            About (Read mode + Robot mode)
├── projects.html         Projects
├── favicon.ico
├── css/
│   ├── base.css          colours, fonts, resets
│   ├── components.css    waves, glass nav, buttons, reveals, footer
│   ├── home.css          Home page
│   ├── about.css         About page, Read mode
│   ├── robot.css         About page, Robot mode
│   └── projects.css      Projects page
├── js/
│   ├── common.js         runs on every page: reveals, smooth scroll, footer
│   ├── utils.js          small shared helpers
│   ├── loader.js         loading ring, only shown on a slow connection
│   ├── layers.js         the WebGL wave background
│   ├── sweep.js          the grey-to-colour sweep on my portrait
│   ├── home.js           Home: 3D name, project strip, robot teaser
│   ├── about.js          About: chapters, timeline, Read / Robot switch
│   ├── robot.js          the Robot mode game
│   ├── robot-sprite.js   draws the EV3 robot
│   ├── projects.js       Projects: header waves, counting stats
│   └── data/
│       └── chapters.js   the About text, shared by both modes
└── assets/img/           photos, project images and icons
```

Each page loads only its own CSS and JS, and the About text lives in one data file, so I only edit it in one place.

## Run it locally

The scripts are JavaScript modules, so the browser won't load them from a double-clicked file. Use one of these:

1. **VS Code:** open the folder and click **Go Live** (Live Server extension).
2. **Terminal:**
   ```bash
   python -m http.server 5500
   ```
   then open <http://localhost:5500>.

## Built with

- [GSAP](https://gsap.com) + ScrollTrigger for the scroll animations
- [Lenis](https://lenis.dev) for smooth scrolling
- WebGL for the wave background
- [DM Serif Display](https://fonts.google.com/specimen/DM+Serif+Display) and [Geist](https://vercel.com/font) fonts
- Figma for the design, Claude as my AI coding partner

---

<div align="center">

Made by Satiar Seifi · ADA University · 2026

</div>
