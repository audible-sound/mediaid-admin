import { useState } from "react";
import { redirect } from "react-router";
import Navbar from "../components/navbar";
import NameForm from "../components/name-form";
import PasswordForm from "../components/password-form";
import type { Route } from "./+types/profile";
import { getAuthUserFromRequest } from "../lib/auth";
import { useAuth } from "../contexts/auth-context";
import { apiClient } from "../lib/api";
import { useAppDispatch } from "../store/hooks";
import { login } from "../store/slices/authSlice";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Profile - MediAid Admin" },
    { name: "description", content: "Profile of the MediAid Admin" },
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

export default function Profile() {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingPassword, setIsEditingPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) {
    return null;
  }

  const handleNameSubmit = async (name: string) => {
    setIsSubmitting(true);
    try {
      await apiClient.put("/admin/update-name", { name });
      
      // Update the user state with the new name
      const updatedUser = {
        ...user,
        name,
      };
      dispatch(login(updatedUser));
      
      setIsEditingName(false);
    } catch (error) {
      console.error("Failed to update name:", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (password: string) => {
    setIsSubmitting(true);
    try {
      await apiClient.put("/admin/update-password", { password });
      setIsEditingPassword(false);
    } catch (error) {
      console.error("Failed to update password:", error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <Navbar />
      <main className="flex-1 ml-16 p-8 bg-background">
        {/* Header */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6">
          <h1 className="text-2xl font-semibold">Manage Profile</h1>
        </div>

        {/* Content */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs">
          <div className="space-y-6">
            {/* Email */}
            <div className="flex items-center justify-between py-4 border-b border-gray-200">
              <div className="flex-1">
                <p className="text-base font-medium text-gray-900">Email: <span className="font-normal">{user.email}</span></p>
              </div>
            </div>

            {/* Name */}
            <div className="flex items-center justify-between py-4 border-b border-gray-200">
              <div className="flex-1">
                <p className="text-base font-medium text-gray-900">Name: <span className="font-normal">{user.name}</span></p>
              </div>
              <button
                onClick={() => setIsEditingName(true)}
                className="px-4 py-2 text-sm font-medium text-primary-purple hover:bg-secondary-purple rounded-lg transition-colors"
              >
                Edit
              </button>
            </div>

            {/* Password */}
            <div className="flex items-center justify-between py-4">
              <div className="flex-1">
                <p className="text-base font-medium text-gray-900">Password: <span className="font-normal">************</span></p>
              </div>
              <button
                onClick={() => setIsEditingPassword(true)}
                className="px-4 py-2 text-sm font-medium text-primary-purple hover:bg-secondary-purple rounded-lg transition-colors"
              >
                Edit
              </button>
            </div>
          </div>
        </div>

        {/* Edit Modals */}
        <NameForm
          isOpen={isEditingName}
          onClose={() => setIsEditingName(false)}
          onSubmit={handleNameSubmit}
          isSubmitting={isSubmitting}
          initialName={user.name}
        />
        <PasswordForm
          isOpen={isEditingPassword}
          onClose={() => setIsEditingPassword(false)}
          onSubmit={handlePasswordSubmit}
          isSubmitting={isSubmitting}
        />
      </main>
    </div>
  );
}