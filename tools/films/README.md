# Films

Short films of the real components, for a post, the README or a release: 1920 by 1080, 60 pictures a second, no sound.

```sh
npm run build -w anwyn
node tools/films/film.mjs <folder for the films>          # all of them, about five minutes
node tools/films/film.mjs <folder for the films> combobox # one
```

It needs ffmpeg and Microsoft Edge. What is in the picture is in `stage.tsx`; what the hand does is in `film.mjs`, in seconds of the finished film. To add one, give it the same name in both.

The page plays at a quarter of its speed while it is filmed, and the film is put back to full speed, so it stays smooth on a slow computer.
