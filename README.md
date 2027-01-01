# Inside the wave

Play it: https://willmoik.github.io/inside-the-wave/

A browser surf sim. Float in the lineup, paddle into a set wave, and ride inside the barrel with the sun coming through the water.

It runs on three.js (WebGL 2) with no build step.

## Play

You need two screens: a big one for the wave, and a phone, which is the board.

1. Open the page on a computer, or on a Mac or iPad sent to the TV with AirPlay, and choose **Connect a phone**.
2. Point the phone camera at the code, choose **This phone is the board**, and allow motion.
3. Hold the phone flat like a board, pointing at the screen. The board in the water copies it.

The angle has to be right, as it does on a real board:

- **After a wave:** choose **Surf again**, **Change spot** or **Menu**, on either screen. **Pause** has the same choices.
- **Look around:** each spot has its own sea life under the water when you fall. About one wave in seven, dolphins ride with you. Add `?dolphins` to the address to see them every time.
- **Paddle:** hold your thumb on the phone. The first press also sets how you are holding it as flat. **Line up** does the same at any time.
- **Pick a spot** in the line-up: Pipeline (barrels, a left), Waikiki (small and slow), Malibu (long walls to carve), Jeffreys Bay (fast, short barrels) and Nazaré (giant).
- **Follow the picture:** the solid amber board shows how to hold the phone and the white outline shows how you are holding it. They turn green when they match.
- **Take off:** point the phone at the beach, about 45 degrees left (right at Pipeline), and tip the nose down as the wave lifts you. Point along the wave or stay flat and it rolls under you.
- **Set your line:** once he is up, swing the phone back to the TV and ease the nose up. Keep going straight and the foam gets you.
- **Turn:** how far you turn the phone is how steeply you climb or drop. Straight stays at your height. It goes soft near the lip and the bottom, so turning too far costs speed and not the wave. A full twist, held, goes exactly where you point. At Pipeline left and right swap.
- **Score:** time, turns, pumps and barrels. Then **Pass the phone** and let someone beat it.
- **Barrel:** lift the nose to let the wave cover you, sit low on the face and keep steering, then pump to race out.
- **Pump:** nose down as you drop, nose up as you climb, on the open face or in the barrel. Shaking it slows you down. The bar at the bottom says whether each pump worked.

The wave also runs on one screen with a thumb or the arrow keys, but it is made for two.

## How the screens connect

The phone and the big screen connect directly to each other over WebRTC. The public [PeerJS](https://peerjs.com) server introduces them, so both need internet access. Only tilt readings and game status are sent.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Phones only share tilt over HTTPS, so test that on the hosted page.

## Files

- `index.html`, `css/style.css`: the page and its overlays
- `js/wave.js`: the shape of the wave, and how much water the light passes through
- `js/stage.js`: the three.js renderer, scene, camera, materials and passes
- `js/shaders.js`: water, sky, wake and post-processing
- `js/spray.js`: torn-water spray, layered whitewater and the ragged lip
- `js/mocap.js`: captured movement, fitted to a board
- `js/dolphin.js`: dolphins: body, swimming and leaps
- `js/surfer.js`: the surfer: body, hair and skeleton, packed
- `assets/`: his wetsuit, skin and hair pictures
- `js/body.js`: moves the skeleton, solves the limbs, ragdoll, and the board's shape
- `js/sea.js`: wind swell (FFT) and the foam map
- `js/game.js`: physics, camera, sound, controls, tilt and the TV link
- `vendor/`: three.js (only the parts used), PeerJS and qrcode-generator, all MIT licensed
- `window.awe` holds debugging hooks

Hosted with GitHub Pages from the root of `main`.

## Credits

The surfer's body, skeleton, clothing layer, skin, hair and eyes come from MakeHuman, through [MPFB](https://github.com/makehumancommunity/mpfb2), its add-on for Blender. MakeHuman releases these assets as CC0 (public domain). The wetsuit pattern was painted for this game.

The surfer's movement comes from motion capture of skateboarding, front crawl and getting up from the floor. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
