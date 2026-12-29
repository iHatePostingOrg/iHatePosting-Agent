---
name: manage-scheduled-posts
description: Look at, change or delete posts that are already in iHatePosting. Use when the person asks what is scheduled, wants to see drafts or failed posts, change a post's platform settings, date or pictures and videos, or remove a post.
---

# Review and manage existing posts

## See the posts

Call `postsListTool` with a start and an end date, both in UTC. To see what is coming up, pass now and the end of the period the person asked about; prefer a window of days or weeks over a long one. Each post comes back with its id, time, state (`QUEUE` waiting, `DRAFT`, `PUBLISHED`, `ERROR`), the reason a failed post failed, its text, its current platform settings and its channel. Pass `includeAttachments: true` to also get each post's pictures and videos.

The posts come in pages of 50. The answer holds `total` (all the posts in the window) and `hasMore`. When `hasMore` is true, call again with the same dates and `page` one higher (the first page is 0) until it is false, and never say a page shows all the posts when there are more.

Show the person a short list: time, channel, state and the first words of the text. When a post failed, give the reason in plain words.

## Change a post

Only a post that has not gone out (waiting or a draft) can change, and its text stays. Find the post with `postsListTool` and take its id, then use the tool that fits. If the answer holds `errors`, read the words, fix the call and call again.

- **Platform settings:** call `integrationSchema` for its channel to see which settings the platform has, then call `postSettingsTool` with the post id and only the keys that change. They are merged into the settings it already has.
- **Date:** call `postDateTool` with the post id and the new `date`. The date is in UTC; when the person gives a local time, pass it without an offset together with `timezone`, an IANA name like `America/New_York`. The new date must be in the future. A waiting post goes out at the new date and a draft stays a draft. A repeating post is moved from its start, and all its repeats follow.
- **Pictures and videos:** call `postAttachmentsTool` with the post id and the full new list of files. The list replaces all the existing files: anything left out is removed, and an empty list removes them all. Only the files of the main post change, not those of its comments. Use files already in the media library (the `create-post-media` skill), or the files `postsListTool` returns with `includeAttachments`.

A post made for several channels has a separate id on each channel, so change each one with its own call.

To change the text of a post, tell the person that this plugin cannot do it: make a new post and delete the old one only if they agree.

## Delete a post

Deleting cannot be undone. Before you call `deletePostTool`:

1. Show the person the post: its channel, time and text.
2. Ask them to confirm.
3. Only then call `deletePostTool` with the post's id.

A post made for several channels has a separate id on each channel; a repeating post is one id for all its repeats. A deleted waiting post is never published. A published post only disappears from iHatePosting and stays live on the platform; say so.

If no post matches what the person described, say that and delete nothing.
