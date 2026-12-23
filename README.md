# MediaNet AV Christmas card

A Christmas card that lives on the message box of the Claude desktop app's Code tab.

A Cybertruck jumps onto empty snow, drives across and parks. Two offices come up, Stow and Rochester. Then the whole team climbs out as little Claudes, one at a time, each with their name overhead, and runs to their post. The office lights come on floor by floor. Last, the sign rises, four of the team throw the red squares of the MediaNet AV logo up onto it, and the power goes on. It takes about 25 seconds.

After that everyone does their own job, and some of it follows what Claude is doing:

| You see | It means |
| --- | --- |
| Griffin's projector flashes | Claude reads or searches |
| Dominic's stage light throws sparks of light | Claude edits a file |
| John's control screen sends a signal | Claude runs a command |
| Music and sound come off Max's speaker | Claude uses any other tool |
| Heather runs to Rochester with her clipboard, Jared brings cable to the job | Claude is at work |
| Crabs in hard hats push gear about | Subagents are at work, up to four shown |
| Sparks, a dark logo square, a red blinking frame, a wrench | A tool call failed |
| Green flag and confetti | Claude has answered |
| Red flag | The turn ended in an error |
| People doze at their desks, the rest sit in the warm truck, snow banks up | Nothing is going on |

Type `/medianet-card` to play the arrival again.

After the arrival, the offices, sign and truck drop down or out of sight wherever they would cover the conversation. With reduced motion on, the card goes straight to the finished scene. It needs the desktop app and a message box at least 60 columns wide. It reads the names of tools and whether they failed, never what is in them, and sends nothing anywhere.

## The team

`hooks/team.ts` lists everyone, with their office and what they work with, from the team page on medianetav.com. The people whose page names no office work on the job in the middle. To move or rename someone, change their line there.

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
