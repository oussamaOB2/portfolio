/**
 * Shared scroll-story progress written by CinematicStory (kept for consumers that
 * read the story track; the Event Horizon scene measures the #story element directly).
 * No DOM queries or allocations between components.
 */
export type StoryState = {
  /** 0 → 1 progress through the story track. */
  value: number;
  /** True while the story section is in the viewport. */
  active: boolean;
};

export const storyState: StoryState = { value: 0, active: false };
