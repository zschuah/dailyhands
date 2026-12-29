import { Outlet, redirect } from "react-router";
import { apiRequest } from "~/utils/apiRequest";
import { STORAGE_URL, SUPABASE_URL } from "~/utils/constants";
import { safeJsonParse, safeJsonStringify } from "~/utils/helpers";
import type { Route } from "./+types/ProtectedRoute";
import { RAW_LIST } from "~/utils/signList";

export async function clientLoader({}: Route.ClientLoaderArgs) {
  // Start ImageKit canary in parallel with anything below
  const canaryPromise = apiRequest({
    url: `${STORAGE_URL}/aa_small.jpg`,
    method: "HEAD",
  });

  // ===== Konami check — comment out this block to temporarily open the site =====
  // const konamiString = localStorage.getItem("konami");
  // if (!konamiString) return redirect("/under-construction");
  //
  // const userKonami = safeJsonParse(konamiString);
  //
  // const authResult = await apiRequest<{ isKonamiValid: boolean }>({
  //   url: "/api/verify-konami",
  //   method: "POST",
  //   data: { userKonami },
  // });
  //
  // if (!authResult.data?.isKonamiValid || authResult.error) {
  //   return redirect("/under-construction");
  // }
  // ===== End konami check =====

  // ===== Client-side gate — comment out to re-enable konami check =====
  const PASS = "learnsgsl";
  if (localStorage.getItem("konami2") !== PASS) {
    const input = window.prompt("Enter passphrase");
    if (input !== PASS) return redirect("/under-construction");
    localStorage.setItem("konami2", PASS);
  }
  // ===== End client-side gate =====

  // ===== Keep SUPABASE free tier alive (7 days) =====
  const SUPABASE_IMG_NAME = RAW_LIST[
    Math.floor(Math.random() * 50)
  ].images.imageStatic
    .split("/")
    .pop();

  apiRequest({
    url: `${SUPABASE_URL}/storage/v1/object/public/sign-images/${SUPABASE_IMG_NAME}`,
    method: "GET",
  }).catch((err) => console.error(err));
  // ===== Keep SUPABASE free tier alive (7 days) =====

  // Checks for bandwidth limit in ImageKit (20 GB)
  const canaryResult = await canaryPromise;
  localStorage.removeItem("last_error_debug");
  if (canaryResult.error) {
    const errorMessage = safeJsonStringify(canaryResult.error);
    localStorage.setItem("last_error_debug", errorMessage);
    return redirect("/error");
  }

  return null;
}

export default function ProtectedRoute() {
  return <Outlet />;
}
