import { useEffect } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import { redirect } from "react-router";
import { getAuthUserFromRequest, getAuthUser } from "../lib/auth";
import Navbar from "../components/navbar";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "MediAid Admin" },
    { name: "description", content: "Welcome to MediAid Admin" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = getAuthUserFromRequest(request);
  
  if (!user) {
    const url = new URL(request.url);
    const redirectTo = url.pathname + url.search;
    return redirect(`/sign-in?redirect=${encodeURIComponent(redirectTo)}`);
  }
  
  return null;
}

export default function Home() {
  const navigate = useNavigate();

  // Client-side guard as backup
  useEffect(() => {
    const user = getAuthUser();
    if (!user) {
      const currentPath = window.location.pathname + window.location.search;
      navigate(`/sign-in?redirect=${encodeURIComponent(currentPath)}`, { replace: true });
    }
  }, [navigate]);

  return (
    <div className="flex min-h-screen">
      <Navbar />
      <main className="flex-1 ml-16 p-8">
        <div>Home</div>
      </main>
    </div>
  );
}
