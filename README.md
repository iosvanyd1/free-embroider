# Free Embroider

Turns PNG, JPG, WebP and SVG artwork into Tajima `.dst` files for embroidery machines such as the Poolin EOC05, EOC06 and EOC07. It runs in a browser. There is nothing to install and pictures never leave the computer. Text fonts are loaded from Google Fonts, so they need an internet connection.

## Use

1. Download this repository and open `index.html`.
2. Drop in a picture. Flat-colour logos and clip art work best; photos do not.
3. Pick the machine's hoop and the fabric.
4. Check the preview, change stitch types if needed, and press **Download DST** (a ZIP when the design has appliqué).
5. Copy the file to the machine's USB drive. DST files hold no colours, so follow the thread order shown in the app.

Sew a test on scrap fabric first.

## Features

- **Presets:** balanced, fast, best quality, small lettering, full coverage, soft and light, patch or badge, outline only. Each one adapts to the chosen fabric, and shows a sewn sample, what it is good for and which fabrics suit it.
- **Stitch types:** automatic, tatami fill (five patterns), satin column, contour fill, fill with satin edge, satin outline, running outline, triple outline, centre line. Set per colour, or click one shape to change only that shape.
- **Appliqué:** sew a cut piece of fabric on instead of filling with stitches. Each appliqué colour is sewn as three blocks with a machine stop before each, even when the thread stays the same: the outline, the tack-down and the border (satin, zigzag, blanket or raw edge). An outlined drawing gets one placement line around the outside and fabric across the middle; rings and letters keep their holes, and a setting changes either. Lay the fabric at the first stop and trim it at the second, or use pieces cut beforehand. Includes a real-size cutting pattern (PDF, with a mirrored copy) and the steps in plain words. The machine must stop at every colour change.
- **Lines and coverage:** line thickness, line weight (one, three or five passes), standard, full or double coverage, and an edge line that keeps lettering sharp.
- **Text:** add as many text layers as you like, in 20 fonts, with letter height, spacing, curve, turn and thread colour. Move and resize them in the hoop.
- **Drawing:** draw by hand, or add lines, rectangles, circles, triangles, stars and hearts, and sew each with any suitable stitch type. A drawn line is sewn along itself. Layers can be sewn before or after the picture's colours, and the picture can be left out.
- **Real size:** shows the hoop at its true size on the screen, with a ruler and a full-screen view. Common MacBooks are recognised by their usual display setting; any screen can be set by its size in inches or by matching a bank card.
- **Settings:** angle, row spacing, stitch length, edge width, pull compensation, underlay, with starting values for six fabrics and for 30, 40 and 60 wt thread.
- **Preview:** realistic thread, plain stitches, needle density, original artwork, jumps, needle points, and a stitch-out simulator.
- **Checks:** hoop size, needle density, details too thin to sew, thread changes.

## Limits

- PDF, AI and EPS are not read. Export them as SVG or PNG.
- SVG files are drawn at high resolution and then traced, so overlapping paths are flattened.
- The EOC07 hoop sizes come from Poolin's site; the EOC05 and EOC06 sizes come from retailer listings. The files have been checked with software, not on a machine.

## Code

| File | Job |
| --- | --- |
| `js/trace.js` | picture to flat colour shapes |
| `js/stitch.js` | shapes to stitches |
| `js/dst.js` | DST and ZIP writing |
| `js/pattern.js` | cutting pattern PDF for appliqué |
| `js/preview.js` | drawing stitches |
| `js/items.js` | added text, lines and shapes |
| `js/screen.js` | real size on the screen |
| `js/app.js` | the interface |

Run the tests with `npm test` (Node 20 or later).

The stitch engine is original code. It uses well-known digitizing techniques, also found in [Ink/Stitch](https://inkstitch.org) (GPL-3.0), but contains none of its source. The DST record layout was checked against [pyembroidery](https://github.com/EmbroidePy/pyembroidery) (MIT).

## License

[MIT](LICENSE). Free to use, change and share.
