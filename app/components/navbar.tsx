import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../contexts/auth-context";
import logoVector from "../assets/vectors/logo_vector.svg";
import DashboardIcon from "../assets/vectors/navbar/dashboard.svg?react";
import ManageUsersIcon from "../assets/vectors/navbar/manage-users.svg?react";
import ManageNewsIcon from "../assets/vectors/navbar/manage-news.svg?react";
import ManageFeedbacksIcon from "../assets/vectors/navbar/manage-feedbacks.svg?react";
import LogOutIcon from "../assets/vectors/navbar/log-out.svg?react";

interface NavItem {
  label: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  path: string;
}

const Navbar = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const location = useLocation();
  const { logout } = useAuth();

  const navItems: NavItem[] = [
    { label: "Dashboard", icon: DashboardIcon, path: "/" },
    { label: "Manage Users", icon: ManageUsersIcon, path: "/manage-users" },
    { label: "Manage News", icon: ManageNewsIcon, path: "/manage-news" },
    { label: "Manage Feedbacks", icon: ManageFeedbacksIcon, path: "/manage-feedbacks" },
  ];

  const handleLogout = () => {
    logout();
  };

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div
      className={`fixed left-0 top-0 h-full bg-white border-r border-gray-200 flex flex-col shadow-sm z-50 transition-all duration-300 ${
        isExpanded ? "w-64" : "w-16"
      }`}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      {/* Logo */}
      <div className={`transition-all duration-300 ${
        isExpanded ? "p-6" : "p-4"
      }`}>
        <Link to="/" className="flex items-center justify-center">
          <img
            src={logoVector}
            alt="MediAid Logo"
            className={`transition-all duration-300 ${
              isExpanded ? "h-10 w-auto" : "h-8 w-8"
            }`}
          />
        </Link>
      </div>

      {/* Navigation Items */}
      <nav className={`flex-1 pt-6 transition-all duration-300 ${
        isExpanded ? "px-4" : "px-2"
      }`}>
        <ul className="space-y-2">
          {navItems.map((item) => {
            const active = isActive(item.path);
            const IconComponent = item.icon;
            return (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`
                    group flex items-center gap-3 py-3 rounded-lg transition-all duration-200
                    ${
                      isExpanded ? "px-4" : "px-2 justify-center"
                    }
                    ${
                      active
                        ? "bg-primary-purple text-white"
                        : "text-gray-700 hover:bg-secondary-purple hover:text-primary-purple"
                    }
                  `}
                >
                  <IconComponent
                    className="w-5 h-5 shrink-0 transition-all duration-200"
                  />
                  <span
                    className={`font-medium transition-all duration-300 whitespace-nowrap ${
                      isExpanded
                        ? "opacity-100 max-w-full"
                        : "hidden"
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout Button */}
      <div className={`transition-all duration-300 ${
        isExpanded ? "p-4" : "p-2"
      }`}>
        <button
          onClick={handleLogout}
          className={`group w-full flex items-center gap-3 py-3 rounded-lg text-gray-700 hover:bg-red-50 hover:text-red-600 transition-all duration-200 ${
            isExpanded ? "px-4" : "px-2 justify-center"
          }`}
        >
          <LogOutIcon
            className="w-5 h-5 shrink-0 transition-all duration-200"
          />
          <span
            className={`font-medium transition-all duration-300 whitespace-nowrap ${
              isExpanded
                ? "opacity-100 max-w-full"
                : "hidden"
            }`}
          >
            Log Out
          </span>
        </button>
      </div>
    </div>
  );
};

export default Navbar;