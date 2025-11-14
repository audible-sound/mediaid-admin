import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("sign-in", "routes/sign-in.tsx"),
  route("profile", "routes/profile.tsx"),
  route("manage-users", "routes/manage-users.tsx"),
  route("manage-feedbacks", "routes/manage-feedbacks.tsx"),
  route("manage-news", "routes/manage-news.tsx"),
  route("write-article", "routes/write-article.tsx"),
  route("write-template", "routes/write-template.tsx"),
  route("manage-templates", "routes/manage-templates.tsx"),
  route("article-preview/:id", "routes/article-preview.$id.tsx"),
] satisfies RouteConfig;
