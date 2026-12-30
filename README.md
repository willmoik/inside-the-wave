# Inside the wave

Play it: https://willmoik.github.io/inside-the-wave/

A browser surf sim. Float in the lineup, paddle into a set wave, and ride inside the barrel with the sun coming through the water.

It runs on WebGL 2 with no build step and no framework.

## Play

Open the page and tap **Paddle out**.

| | Touch | Keyboard | Phone tilt |
|---|---|---|---|
| Paddle | Hold anywhere | Space | Hold the screen |
| Turn | Slide left or right | Left, Right | Roll the phone |
| Go faster | Slide up | Up | Nose down |
| Slow down, turn tighter | Slide down | Down | Nose up |

- **Barrel:** weight back to let it cover you, weight forward to race out before it shuts.
- **Pumping:** nose down as you drop, up as you climb. Only a rhythm that matches the wave adds speed.
- `V` switches to the surfer's view, `M` mutes, `P` pauses.

## Play on a TV

1. Open the page on a Mac or iPad and AirPlay it to the TV (any computer connected to the TV works too).
2. Tap **Play on a TV**, then **This is the big screen**.
3. Point your phone camera at the code and tap **This phone is the board**.

With only a phone, mirror it to the TV and choose **Tilt with this phone**.

The phone and the big screen connect directly to each other over WebRTC. The public [PeerJS](https://peerjs.com) server introduces them, so both need internet access. Only tilt readings and game status are sent.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Phones only share tilt over HTTPS, so test that on the hosted page.

## Files

- `index.html`, `css/style.css`: the page and its overlays
- `js/wave.js`: the shape of the wave, and how much water the light passes through
- `js/shaders.js`: water, sky, surfer, spray and post-processing
- `js/game.js`: physics, camera, sound, controls, tilt and the TV link
- `vendor/`: PeerJS and qrcode-generator, both MIT licensed
- `window.awe` holds debugging hooks

Hosted with GitHub Pages from the root of `main`.
