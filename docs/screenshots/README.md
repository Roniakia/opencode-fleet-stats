# Screenshot provenance

`light.png` and `dark.png` are captured from the actual SolidJS component in
`preview/`, using only the synthetic records produced by `makeFleet("normal")`.
The preview does not load the real OpenCode store or connect to any server.
Server names and addresses are placeholders; the two images use the same
simulated dataset.

To reproduce:

1. Run `npm ci` and `npm run preview:dashboard`.
2. Open `http://127.0.0.1:4179/?screenshot=light` and capture the full page as PNG.
3. Repeat with `?screenshot=dark`.
4. Review both captures for unintended browser chrome, personal information
   or image metadata before committing.

The committed PNGs contain only image-critical IHDR/IDAT/IEND chunks; color
profiles and textual/EXIF metadata are removed. `npm run check:publication`
checks this invariant and scans the screenshot documentation with other public
source files.

Screenshot mode hides the preview controls and uses a consistent 1040px page
width. The mock host approximates native Settings primitives; screenshots are
illustrative, not a guarantee of exact colors in every installed theme.

The images are repository documentation only. They are not bundled into the
plugin or included in the distributable package.
