import { existsSync, readFileSync } from "node:fs";
import { IHatePostingAPI } from "../api.mjs";
import { getConfig } from "../config.mjs";
import { PROGRAM } from "../constants.mjs";

// The posts commands, behaving as the reference's do (owner, 2026-11-13): each prints a header line and the answer as JSON, or says
// "❌ Failed to <what>: <why>" and ends with 1.

export async function getMissingContent(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  if (!args.id) {
    console.error("❌ Post ID is required");
    process.exit(1);
  }

  try {
    const result = await api.getMissingContent(args.id);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to get missing content:", error.message);
    process.exit(1);
  }
}

export async function connectPost(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  if (!args.id) {
    console.error("❌ Post ID is required");
    process.exit(1);
  }

  if (!args.releaseId) {
    console.error("❌ --release-id is required");
    process.exit(1);
  }

  try {
    const result = await api.updateReleaseId(args.id, args.releaseId);
    console.log(`✅ Post ${args.id} connected to release ${args.releaseId}`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to connect post:", error.message);
    process.exit(1);
  }
}

export async function createPost(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  // Support both simple and complex post creation
  let postData;

  if (args.json) {
    // Load from JSON file for complex posts with comments and media
    try {
      const jsonPath = args.json;
      if (!existsSync(jsonPath)) {
        console.error(`❌ JSON file not found: ${jsonPath}`);
        process.exit(1);
      }
      const jsonContent = readFileSync(jsonPath, "utf-8");
      postData = JSON.parse(jsonContent);
    } catch (error) {
      console.error("❌ Failed to parse JSON file:", error.message);
      process.exit(1);
    }
  } else {
    const integrations = args.integrations ? args.integrations.split(",").map((id) => id.trim()) : [];

    if (integrations.length === 0) {
      console.error("❌ At least one integration ID is required");
      console.error("Use -i or --integrations to specify integration IDs");
      console.error(`Run "${PROGRAM} integrations:list" to see available integrations`);
      process.exit(1);
    }

    // Support multiple -c and -m flags
    // Normalize to arrays
    const contents = Array.isArray(args.content) ? args.content : [args.content];
    const medias = Array.isArray(args.media) ? args.media : args.media ? [args.media] : [];
    const alts = Array.isArray(args.alt) ? args.alt : args.alt ? [args.alt] : [];

    if (!contents[0]) {
      console.error("❌ At least one -c/--content is required");
      process.exit(1);
    }

    // Build value array by pairing contents with their media
    const values = contents.map((content, index) => {
      const mediaForThisContent = medias[index];
      const altsForThisContent = alts[index] ? alts[index].split(",") : [];
      const images = mediaForThisContent
        ? mediaForThisContent.split(",").map((img, i) => ({
            id: Math.random().toString(36).substring(7),
            path: img.trim(),
            ...(altsForThisContent[i]?.trim() ? { alt: altsForThisContent[i].trim() } : {}),
          }))
        : [];

      return {
        content: content,
        image: images,
        delay: args?.delay || 0,
      };
    });

    // Parse provider-specific settings if provided
    // Note: __type is automatically added by the backend based on integration ID
    let settings = undefined;

    if (args.settings) {
      try {
        settings = typeof args.settings === "string" ? JSON.parse(args.settings) : args.settings;
      } catch (error) {
        console.error("❌ Failed to parse settings JSON:", error.message);
        process.exit(1);
      }
    }

    // Build the proper post structure
    postData = {
      type: args.type || "schedule", // 'schedule' or 'draft'
      creationMethod: "CLI",
      date: args.date, // Required date field
      shortLink: args.shortLink !== false,
      tags: [],
      posts: integrations.map((integrationId) => ({
        integration: { id: integrationId },
        value: values,
        settings: settings,
      })),
    };
  }

  try {
    const result = await api.createPost(postData);
    console.log("✅ Post created successfully!");
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to create post:", error.message);
    process.exit(1);
  }
}

export async function listPosts(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  // Set default date range: last 30 days to 30 days in the future
  const defaultStartDate = new Date();
  defaultStartDate.setDate(defaultStartDate.getDate() - 30);

  const defaultEndDate = new Date();
  defaultEndDate.setDate(defaultEndDate.getDate() + 30);

  // Only send fields that are in GetPostsDto
  const filters = {
    startDate: args.startDate || defaultStartDate.toISOString(),
    endDate: args.endDate || defaultEndDate.toISOString(),
  };

  // customer is optional in the DTO
  if (args.customer) {
    filters.customer = args.customer;
  }

  // Each post's files are sent only when asked for.
  if (args.includeAttachments) {
    filters.includeAttachments = true;
  }

  try {
    const result = await api.listPosts(filters);
    console.log("📋 Posts:");
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to list posts:", error.message);
    process.exit(1);
  }
}

export async function changePostStatus(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  if (!args.id) {
    console.error("❌ Post ID is required");
    process.exit(1);
  }

  if (args.status !== "draft" && args.status !== "schedule") {
    console.error('❌ --status must be either "draft" or "schedule"');
    process.exit(1);
  }

  try {
    const result = await api.changePostStatus(args.id, args.status);
    console.log(`✅ Post ${args.id} status changed to ${args.status}`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to change post status:", error.message);
    process.exit(1);
  }
}

export async function updatePostSettings(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  if (!args.id) {
    console.error("❌ Post ID is required");
    process.exit(1);
  }

  if (!args.settings) {
    console.error("❌ --settings is required");
    process.exit(1);
  }

  let settings;
  try {
    settings = JSON.parse(args.settings);
  } catch (error) {
    console.error("❌ Failed to parse settings JSON:", error.message);
    process.exit(1);
  }

  try {
    const result = await api.updatePostSettings(args.id, settings);
    console.log(`✅ Post ${args.id} settings updated`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to update post settings:", error.message);
    process.exit(1);
  }
}

/** posts:attachments (the reference's, its v2.0.29): replaces the attachments of the main post of an unpublished post. -m is one comma-separated
 *  list that REPLACES them all; only an explicit empty -m removes them all, so a bare -m, an empty entry in the list and a repeated -m or --alt
 *  (which yargs hands over as lists) are refused before the request: a typo or an unset shell variable cannot clear a post's attachments or shift
 *  alt texts. */
export async function updatePostAttachments(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  if (!args.id) {
    console.error("❌ Post ID is required");
    process.exit(1);
  }

  if (typeof args.media !== "string") {
    console.error("❌ Pass --media once, as a comma-separated list (an empty string removes all attachments)");
    process.exit(1);
  }

  if (args.alt !== undefined && typeof args.alt !== "string") {
    console.error("❌ Pass --alt once, as a comma-separated list in the same order as --media");
    process.exit(1);
  }

  const medias = args.media === "" ? [] : args.media.split(",").map((url) => url.trim());

  if (medias.some((url) => !url)) {
    console.error('❌ --media has an empty entry. Pass -m "" to remove all attachments');
    process.exit(1);
  }

  const alts = args.alt ? args.alt.split(",") : [];
  const attachments = medias.map((path, i) => ({
    id: Math.random().toString(36).substring(7),
    path,
    ...(alts[i]?.trim() ? { alt: alts[i].trim() } : {}),
  }));

  try {
    const result = await api.updatePostAttachments(args.id, attachments);
    console.log(`✅ Post ${args.id} attachments updated`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    console.error("❌ Failed to update post attachments:", error.message);
    process.exit(1);
  }
}

export async function deletePost(args) {
  const config = getConfig();
  const api = new IHatePostingAPI(config);

  if (!args.id) {
    console.error("❌ Post ID is required");
    process.exit(1);
  }

  try {
    await api.deletePost(args.id);
    console.log(`✅ Post ${args.id} deleted successfully!`);
  } catch (error) {
    console.error("❌ Failed to delete post:", error.message);
    process.exit(1);
  }
}
