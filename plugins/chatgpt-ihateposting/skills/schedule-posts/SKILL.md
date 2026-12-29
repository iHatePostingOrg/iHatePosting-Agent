---
name: schedule-posts
description: Draft, schedule or publish a social media post with iHatePosting. Use when the person wants to post, write a post for a channel, schedule something for a date and time, save a draft, or publish now.
---

# Draft, schedule or publish a post

## Steps

1. **Find the channels.** Call `integrationList` (and `groupList` first if a customer was named). Use a channel's `id` as `integrationId`. If the person named a platform and more than one channel matches, ask which one. If the workspace has no connected channels, show the person exactly the message the tool gives (it holds their connect links) and nothing else.
2. **Read the platform's rules.** Call `integrationSchema` for each channel before every scheduling. Follow its rules exactly: the longest post, what attachments are allowed, and the settings the platform needs. When a setting needs an id, get it from that platform's tool instead of asking the person to look it up: `pinterestBoardsTool` for a Pinterest board, `slackChannelsTool` or `discordChannelsTool` for the channel a Slack or Discord post goes to. To tag a LinkedIn company, use `linkedinMentionTool`.
3. **Prepare any pictures or videos.** Use the `create-post-media` skill, then attach the file's `path`.
4. **Choose the type.**
   - `draft`: saved, not published. Use this whenever the person did not clearly ask to publish.
   - `schedule`: published at the given time.
   - `now`: published at once. Only when the person clearly asked for it.
5. **Write the post.** `content` is HTML with every line in a `<p>` tag. The only other tags allowed are `h1`, `h2`, `h3`, `u`, `strong`, `ul` and `li`, and `u` and `strong` must not be used together; a `span` is only for a LinkedIn mention, written exactly as `linkedinMentionTool` describes it. No code blocks. The first entry of `postsAndComments` is the post; every later entry is a reply or the next part of a thread.
6. **Set the date.** `date` is in UTC like `2026-12-01T09:30:00`. When the person gives a local time, convert it and say the time you used. For type `now`, pass the current time.
7. **Call `integrationSchedulePostTool`.** Pass one item per channel. Pass the settings the platform needs as `{ key, value }` pairs; send an empty list when it needs none.
8. **Report back.** On success each item answers a post id and a preview link; give the person the link and say whether it is a draft, scheduled for a time, or published. If the answer holds `errors` about what is wrong with a post (its text, settings or channel), nothing was saved: read the words, fix the post and call again. If the answer says a plan or daily limit stopped a later item, it also names the items already saved: they will still be published, so do not send them again, and tell the person which were saved and which were not.

## Rules

- The tool checks every item first (its text, settings and channel); a post with something wrong saves nothing, so a retry after that kind of error does not make duplicates. A plan or daily limit is only met while saving, so items before the one it stops are already saved and will be published: never send those again.
- Do not invent a channel id, a date or settings. If something needed is missing, ask for it in one short question.
- Never promise a result the tool did not return. If a channel is switched off or needs reconnecting in iHatePosting, posts to it are not published until it is enabled or reconnected; say so.
