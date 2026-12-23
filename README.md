# MediaNet AV Christmas card

A Christmas card that lives on the message box of the Claude desktop app's Code tab.

A Cybertruck jumps onto the box and brakes. Four little Claudes in elf hats hop out, each with one red square of the MediaNet AV logo. The sign pops up out of the snow, they throw the squares into place, the gear comes up, and the power goes on.

After that the crew follows what Claude is doing:

| You see | It means |
| --- | --- |
| The camera flashes | Claude reads or searches |
| The stage light throws sparks of light | Claude edits a file |
| The control rack sends a signal | Claude runs a command |
| Sound comes off the speaker | Claude uses any other tool |
| Crabs in hard hats carry gear about | Subagents are at work, up to four shown |
| Sparks, a dark logo square, a red blinking frame, a wrench | A tool call failed |
| Green flag and confetti | Claude has answered |
| Red flag | The turn ended in an error |
| The crew sit in the warm truck while snow banks up | Nothing is going on |

Type `/medianet-card` to play the arrival again.

After the arrival, the sign, gear and truck drop out of sight wherever they would cover the conversation. With reduced motion on, the card goes straight to the finished scene. It needs the desktop app and a message box at least 50 columns wide. It reads the names of tools and whether they failed, never what is in them, and sends nothing anywhere.

## Install

In the Claude desktop app: click + next to the prompt box, then Plugins, Add marketplace with `auditios/medianet-card`, then Add plugin.

At the prompt of a terminal session:

```
/plugin install medianet-card --marketplace auditios/medianet-card
```

From a shell:

```
claude plugin install medianet-card --marketplace auditios/medianet-card
```

This repository is private. You need to be invited to it on GitHub, and your computer needs to be signed in to GitHub (`gh auth login`, then `gh auth setup-git`).

## Art

The truck is sampled from an orthographic render of a full 3D model, the logo from the SVG on medianetav.com. After changing any large drawing, remake `hooks/packed.ts` as `tools/pack.mjs` says.
