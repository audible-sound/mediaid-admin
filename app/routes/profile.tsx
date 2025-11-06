import Navbar from "../components/navbar";
import type { Route } from "./+types/profile";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Profile - MediAid Admin" },
    { name: "description", content: "Profile of the MediAid Admin" },
  ];
}

export default function Profile() {
  return (
    <div className="flex min-h-screen">
      <Navbar />
      <main className="flex-1 ml-16 p-8">
        <div>Profile</div>
      </main>
    </div>
  );
}