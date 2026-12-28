# Films

Short films of the real components, for a post, the README or a release: 1920 by 1080, 60 pictures a second, no sound.

```sh
npm run build -w anwyn
node tools/films/film.mjs <folder for the films>          # all of them, about five minutes
node tools/films/film.mjs <folder for the films> combobox # one
```

It needs ffmpeg and Microsoft Edge. What is in the picture is in `stage.tsx`; what the hand does is in `film.mjs`, in seconds of the finished film. To add one, give it the same name in both.

The page plays at a quarter of its speed while it is filmed, and the film is put back to full speed, so it stays smooth on a slow computer.

## The launch film

One shot of 28 seconds over a wall of live components. The scene, camera and words are in
`apps/docs/app/frames/launch`; `launch.mjs` presses the buttons and films it; `sound.py` makes the sound (needs numpy).
All three share the same times, so a change to one means a change to the others.

```sh
npm run build -w docs
npx -w docs next start -p 3200 # leave it running, and use a second terminal for the rest
FILM_URL=http://localhost:3200/frames/launch node tools/films/launch.mjs film.mp4
python tools/films/sound.py sound.wav
ffmpeg -i film.mp4 -i sound.wav -c:v copy -c:a aac -b:a 256k -movflags +faststart launch.mp4
```

Filming takes about sixteen minutes. It is filmed at 2880 by 1620 and scaled down, which keeps small text sharp. For a quick look, give a speed after the file name: `film.mp4 0.25`.
