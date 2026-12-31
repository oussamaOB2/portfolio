/**
 * Shared scroll-story progress read by the background WebGL object.
 * CinematicStory writes it once per frame; RelativityBackground reads it — no DOM
 * queries or allocations between the two components.
 */
export type StoryState = {
  /** 0 → 1 progress through the story track. */
  value: number;
  /** True while the story section is in the viewport. */
  active: boolean;
};

export const storyState: StoryState = { value: 0, active: false };
