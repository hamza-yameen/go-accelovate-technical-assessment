import { revalidatePath, updateTag } from "next/cache";

// The home page caches its resource queries under this tag (cacheTag). Every change to a
// resource calls invalidateResources(), so an inactivated or deleted resource disappears
// from the home page on the very next request.
export const RESOURCES_TAG = "resources";

// Only callable from server actions (updateTag's rule).
export function invalidateResources() {
  updateTag(RESOURCES_TAG);
  revalidatePath("/");
  revalidatePath("/admin/resources", "layout");
}
