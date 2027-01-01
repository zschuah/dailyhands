import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  route("under-construction", "routes/under-construction.tsx"),
  route("error", "routes/error.tsx"),

  // Protected routes
  layout("layouts/ProtectedRoute.tsx", [
    index("routes/home.tsx"),
    route("learn", "routes/learn.tsx"),
    route("learn/:type/:value", "routes/learn-group.tsx"),
    route("bank", "routes/bank.tsx"),
    route("hard-mode", "routes/hard-mode.tsx"),
  ]),

  // User functions
  route("api/verify-konami", "api/verify-konami.ts"),

  // Catchall redirect
  route("*", "routes/catchall.tsx"),
] satisfies RouteConfig;
