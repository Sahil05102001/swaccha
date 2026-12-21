export interface HelpTopic {
  id: string;
  title: string;
  category: string;
  /** One or two sentences. */
  summary: string;
  /** Optional numbered steps. */
  steps?: string[];
  /** Unlisted YouTube link. Leave empty until the video is ready. */
  videoUrl?: string;
  /** Optional admin page this topic is about, e.g. "/admin/orders". */
  adminPath?: string;
}

/**
 * To add a topic, copy one block, change the id and text, and paste the
 * unlisted YouTube link into videoUrl. Newest topics can go at the top.
 */
export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "creating-directory",
    title: "Creating and Organizing the SWACHHA Directory Structure",
    category: "Store",
    summary:
      "Learn how to create and organize the SWACHHA folder structure on your computer while maintaining consistency with the Cloudinary directory structure.",
    videoUrl: "https://youtu.be/j5Wvhg3l0IM",
  },
  {
    id: "admin-dashboard",
    title: "Admin Dashboard Overview",
    category: "Store",
    summary:
      "Learn how to navigate the SWACHHA admin dashboard and understand your store's performance, orders, customers, sales, and inventory at a glance.",
    videoUrl: "https://youtu.be/d2qmzTAGCxs",
    adminPath: "/admin",
  },
  {
    id: "generate-skus",
    title: "How to Generate Product SKUs Using GooKit",
    category: "Products",
    summary:
      "Learn how to create product SKUs manually or generate them automatically in bulk using GooKit by uploading a properly prepared product spreadsheet.",
    videoUrl: "https://youtu.be/l67l8BbvhZI",
  },
  {
    id: "edit-images",
    title: "How to Edit and Optimize Website Images",
    category: "Content",
    summary:
      "Learn how to resize, crop, and optimize SWACHHA website images using Windows Photos, Canva, and Squoosh according to the required dimensions, formats, and file-size limits.",
    videoUrl: "https://youtu.be/5o0K2ULKlJE",
  },
];