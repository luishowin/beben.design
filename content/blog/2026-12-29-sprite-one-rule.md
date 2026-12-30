---
title: Sprite, rebuilt around one rule
meta_title: "Sprite, Rebuilt Around One Rule — Beben Design"
description: Five months after I built this site's guide, he has a body, a rule about what he is for, and the honesty to say when his reasoning is limited.
date: 2026-12-29
author: Luis
tags: engineering, ai, support
lane: build
hero_image: /assets/images/blog/sprite-one-rule/hero.webp
hero_alt: Five Sprites in a row, each a different colour and mood, with the green one in the middle waving
hero_width: 1200
hero_height: 630
---

In July I wrote about [building Sprite](/journal/building-sprite/), the guide in the corner of this site. The structure from that post still holds: two files, a small proxy in front of a live AI, and a set of written answers for when the AI can't be reached. Most of what a visitor sees has changed.

## He has a body now

July's Sprite was a face. Today he is a rounded triangle with arms and legs, and he has 38 expressions. Colour and pose carry the meaning. He turns blue when he's listening, coral when he's searching and pink when he's concerned, and he holds up a signpost when he's giving directions.

He introduces himself the first time you open the chat, and falls asleep if you leave him alone. If your device asks for reduced motion, he respects that. It is still SVG, CSS and plain JavaScript, with no dependencies.

## The rule

The bigger change is a decision about what he is for: **Sprite is only used to help and to guide people.**

Calling customer support is already a nightmare for the person on the line, and it is expensive for the business that answers. A guide on a website should save someone that call. The July version kept a pool of jokes. They're gone, because nobody opens a chat to find a price and hopes for a joke.

Before Sprite goes on any page, it has to pass four checks:

1. **He helps or he points.** Every line answers a question or leads somewhere useful. No adverts and no pop-ups asking for attention.
2. **His answers come from a live source.** That means an AI connected to the site's own facts, or a script that is regularly updated. A site with neither doesn't get a Sprite.
3. **A script has an owner and a date.** Someone checks it whenever the site changes, and at least every three months.
4. **He never blocks the way to a person.** If you ask for a human, he shows you how to reach one straight away.

## Saying so when he's limited

In July I described how any failure of the live AI was passed silently to the written answers, and I counted the missing error message as a strength. I've changed my mind about the silence.

If you ask a detailed question and get a short, general answer, you deserve to know why. So now he tells you:

> My reasoning is a bit limited at the moment, so I'm answering from a short script. I can still point you to the right place.

He says it once, the dot beside his name turns amber, and he carries on helping. He tries the live AI again with each new message, so he recovers without anyone touching the site. A reply that takes longer than twenty seconds counts as a failure too, because waiting without an answer is its own kind of bad support.

## A script needs looking after

Written answers don't break. They go out of date, which is harder to notice. This site moved to a new domain, and its services and pages changed, so I had the whole script rewritten against the pages as they are today. The date of the last check now sits at the top of the answers in the code.

The voice changed as well. There are fewer answers than before, they stick to the question, and most of them link to the right page or person.

## Two copies will drift

Sprite lives in his own repository, and this site carries a copy. Over time the copy had picked up fixes that the original never got, such as keeping the chat above a phone's keyboard. Pasting the new version over it would have quietly undone them.

Those fixes are now in the original. Changes go there first, and a small script copies them here.

The same pass caught a privacy problem. The new design would have asked Google for a font on every page, just to draw his name. The font is now built into his stylesheet, cut down to the letters in "Sprite".

## What I'd keep from July

Keep the key in a proxy you control, and write the offline answers by hand. I'd add two things to that list: decide what the assistant is for before you decide what it can do, and let it admit when it's having a bad day.

You can read more on [Sprite's page](/sprite/) or look through [his code on GitHub](https://github.com/luishowin/sprite). He's also in the corner of this page. If he gets something wrong, [tell me](/contact/).
