import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("prompt/:id", "routes/prompter.tsx"),
] satisfies RouteConfig;
