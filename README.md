# YUXIN GONG · Portfolio

An illustrated portfolio: four quiet rooms, four tables, moving images and small stories.

Permanent website link: https://1562577099-pixel.github.io/?v=8. This fixed address always serves the current portfolio. Other homepage version parameters are normalized to it while preserving room anchors. Asset cache versions are independent of this permanent link.

The separate ToyFight-style character portfolio is published at https://1562577099-pixel.github.io/toyfight/. The homepage opens with the three characters, followed by a full-height blank CV section; `/toyfight/store/` is a searchable object cabinet and `/toyfight/work/` opens its compact index view. Category and software filters combine with search, 8-item pages and direct page entry. Each project opens its own black introduction/video overlay with fullscreen video expansion. Four transparent display objects reference the artist's existing project imagery. It retains 61 routes, 11 personal videos and the procedural character models under `dist/toyfight/`. The 93 reference videos are served from the same origin. The root portfolio remains independent.

The 2027 personal update replaces the blank CV with the owner's layered PNG design and selected CV facts. The cover-to-CV transition is driven by scroll; its windows can be expanded for reading. Navigation is Work / Connect / VIDEO, with a contactme email-copy and telephone panel. Services has been removed. The four active personal pages and project content are in English, and the retired service route leaves 60 retained HTML routes. The original edited copy worksheet is preserved in the source project.

To refresh that version from the sibling `toyfight-replica` project, run `python tools/export-toyfight.py`, then `npm run check`. The exporter adjusts asset and navigation paths for the `/toyfight/` prefix. Publish by pushing the updated `dist/toyfight/` through the existing Pages workflow.

Scroll down to travel sideways through the four rooms. The gallery uses native scrolling, a damped spring and layered parallax; the profile and contact follow naturally below. Room controls and keyboard navigation offer direct access. Reduced-motion preferences use a vertical layout.

Room transitions follow scroll input directly with a short, nearly critically damped finish. Idle alignment waits 90 ms, then lands in about 170–255 ms instead of adding a second browser-controlled smooth scroll. Desktop visitors can drag a blank area sideways and release with momentum; new input interrupts the landing immediately. Crossing into another room no longer restarts a staggered entrance.

Each of the twelve objects has an interaction effect, including a camera flash, a turning globe, a rotating record, sound waves, paper motion and a projector beam. Original table illustrations are preserved; small SVG animation layers add motion on hover, focus or touch. The profile photograph keeps its complete original aspect ratio. Supplied paper/plaster textures are multiplied into room colours, with attribution in Credits.

The website lives in `dist/`. The `Publish portfolio` GitHub Actions workflow deploys this directory to GitHub Pages on pushes to `main`.

To preview locally: `python -m http.server 4173 --directory dist`.

Run `npm run check` to validate media and asset references, all twelve animated entries, and spring convergence. Browser checks covered 320×568, 390×844, 768×1024, 844×390 and 1440×960, including room navigation, video previews and the uncropped portrait.

Works, portrait, and portfolio content © Yuxin Gong. Third-party font and texture notices are in the website's Credits page and accompanying license files. No general reuse license is granted for portfolio works.

