import { useState } from "react";
import { useSearchParams } from "react-router";
import type { Route } from "./+types/sign-in";
import { useAuth } from "../contexts/auth-context";
import { apiClient } from "../lib/api";
import { getAuthUserFromRequest } from "../lib/auth";
import { redirect } from "react-router";
import loginBg from "../assets/images/login_bg.jpg";
import logoVector from "../assets/vectors/logo_vector.svg";

export function meta({ }: Route.MetaArgs) {
  return [
    { title: "Sign In - MediAid Admin" },
    { name: "description", content: "Sign in to MediAid Admin" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = getAuthUserFromRequest(request);
  
  // If user is already authenticated, redirect to home
  if (user) {
    return redirect("/");
  }
  
  return null;
}

export default function SignIn() {
  const { login } = useAuth();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      console.log(password, email);
      const response = await apiClient.post("/Auth/admin/login", {
        email,
        password,
      });

      const { accessToken, email: userEmail, name, lastActivityAt } = response.data;
      const redirectTo = searchParams.get("redirect") || "/";
      login({ accessToken, email: userEmail, name, lastActivityAt }, redirectTo);
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Failed to sign in. Please check your credentials.";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen font-sans md:grid md:grid-cols-[60%_40%]">
            {/* Mobile Layout */}
            <div
        className="md:hidden min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat relative"
        style={{
          backgroundImage: `url(${loginBg})`,
        }}
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-black/40"></div>

        <div className="relative z-10 w-full max-w-md px-6 sm:px-8">
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 sm:p-10">
            {/* Logo */}
            <div className="flex justify-center mb-4">
              <img
                src={logoVector}
                alt="MediaID Logo"
                className="h-12 w-auto"
              />
            </div>

            {/* Title */}
            <p className="text-black text-center mb-8">
              Sign in to your account
            </p>

            {/* Sign In Form */}
            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Email Field */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-black mb-2"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Enter your email"
                />
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-black mb-2"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Enter your password"
                />
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-primary-purple text-white py-3 px-4 rounded-lg font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary-purple focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Desktop Layout */}
      <div
        className="hidden md:block bg-cover bg-center bg-no-repeat relative"
        style={{
          backgroundImage: `url(${loginBg})`,
        }}
      >
        <div className="absolute inset-0 bg-black/40"></div>
      </div>

      <div className="hidden md:flex items-center justify-center bg-white px-6 lg:px-12">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="flex justify-center mb-4">
            <img
              src={logoVector}
              alt="MediaID Logo"
              className="h-12 w-auto"
            />
          </div>

          {/* Title */}
          <p className="text-black text-center mb-8">
            Sign in to your account
          </p>

          {/* Sign In Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Email Field */}
            <div>
              <label
                htmlFor="email-desktop"
                className="block text-sm font-medium text-black mb-2"
              >
                Email
              </label>
              <input
                id="email-desktop"
                type="email"
                name="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Enter your email"
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password-desktop"
                className="block text-sm font-medium text-black mb-2"
              >
                Password
              </label>
              <input
                id="password-desktop"
                type="password"
                name="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder="Enter your password"
              />
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-purple text-white py-3 px-4 rounded-lg font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary-purple focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}