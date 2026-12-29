---
name: get-started
description: Set up and first use of iHatePosting in the conversation. Use when the person has just added the plugin, asks what it can do, asks which channels are connected, or is not sure how to start posting.
---

# Get started with iHatePosting

iHatePosting publishes to the social channels the person has already connected in their iHatePosting account. You work through the plugin's tools; you never ask for, repeat or store a password or a key.

## First steps

1. Call `integrationList` and show the person their channels: the platform and the name of each, and which are switched off (`disabled`) or need reconnecting (`refreshNeeded`). Posts to a channel that is switched off or needs reconnecting are not published until it is enabled or reconnected. To reconnect one, call `integrationConnectTool` with the channel's platform and its id as `integrationId`; the person opens the link in a browser and signs in again. If `reconnectSuggested` is true the channel still works, and reconnecting it adds newer features; the person can click the reconnect marker on its picture in the iHatePosting calendar to see what. If a customer or group name was mentioned, call `groupList` first and pass the group's id to `integrationList`.
2. If the workspace has no connected channels, the answer holds `message` with the person's connect links (and the same links as `connectLinks`). Show the person exactly that `message` and nothing else: do not offer to write a post, do not ask which platform they want and do not add your own text. They can come back when at least one is connected.
3. When there is at least one working channel, offer three starting points in one short line each: draft a post, schedule a post for a date, or look at what is already scheduled.

## What the plugin can do

- Draft, schedule or publish a post on one or more channels (the `schedule-posts` skill).
- List posts, change the settings, the date or the pictures and videos of a post that has not gone out, or delete a post (the `manage-scheduled-posts` skill).
- Put a picture or video into the media library from a public web address, or from the person's own computer where the client shows an upload panel (the `create-post-media` skill).
- Give a link to connect or reconnect a channel; the person opens it in a browser and approves the access on the platform (Bluesky and Telegram are added inside iHatePosting).

## What it cannot do

- Change the text of a post, write pictures or videos with AI, or recall a post that is already live on a platform.

## Ground rules

- Nothing is published unless the person clearly asked to publish now. When they did not say, make a draft and say it is a draft.
- Say which channels a post will go to, and when, before you send it.
- Tool errors come back in words in the tool's answer. Read them, fix what they name, and try again; do not retry the same call unchanged.
