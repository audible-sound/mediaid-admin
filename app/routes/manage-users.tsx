import { redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/manage-users";
import { getAuthUserFromRequest } from "../lib/auth";
import PlusIcon from "../assets/vectors/plus.svg?react";
import Navbar from "../components/navbar";
import { useState, useEffect, useCallback } from "react";
import RegistrationModal, { type RegistrationData } from "../components/registration-modal";
import SendMessageModal from "../components/send-message-modal";
import { apiClient } from "../lib/api";

interface UserTotalResponse {
    totalUsers: number;
    breakdown: {
        admins: number;
        instructors: number;
        learners: number;
    };
}

interface ActiveUserResponse {
    totalActiveUsers: number;
    breakdown: {
        admins: number;
        instructors: number;
        learners: number;
    };
}

interface User {
    id: number;
    email: string;
    name: string;
    role: "Admin" | "Instructor" | "Learner";
    registrationDate: string;
}

interface PaginatedUserResponse {
    users: User[];
    totalUsers: number;
}

type SortByField = "name" | "registrationDate" | "email";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Manage Users - MediAid Admin" },
        { name: "description", content: "Manage Users of the MediAid Admin" },
    ];
}


export async function loader({ request }: Route.LoaderArgs) {
    const user = getAuthUserFromRequest(request);

    if (!user) {
        const url = new URL(request.url);
        const redirectTo = url.pathname + url.search;
        return redirect(`/sign-in?redirect=${encodeURIComponent(redirectTo)}`);
    }

    const response = await apiClient.get<UserTotalResponse>("/user/total");
    const activeUsersResponse = await apiClient.get<ActiveUserResponse>("/user/active");
    return { userTotals: response.data, activeUsers: activeUsersResponse.data };
}

export default function ManageUsers() {
    const { userTotals, activeUsers } = useLoaderData<typeof loader>();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalUsers, setTotalUsers] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [appliedRoleFilter, setAppliedRoleFilter] = useState("");
    const [sortBy, setSortBy] = useState<SortByField>("registrationDate");
    const [appliedSortBy, setAppliedSortBy] = useState<SortByField>("registrationDate");
    const [sortOrder, setSortOrder] = useState("desc");
    const [appliedSortOrder, setAppliedSortOrder] = useState("desc");
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]); // Using composite key: "id-role"
    const [isSelectAll, setIsSelectAll] = useState(false);
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
    const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);

    const itemsPerPage = 10;

    // Helper function to create composite key from id and role
    const getUserKey = (id: number, role: string) => `${id}-${role}`;

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.append("page", currentPage.toString());
            
            if (appliedSearchQuery) {
                params.append("search", appliedSearchQuery);
            }
            
            if (appliedRoleFilter) {
                params.append("role", appliedRoleFilter);
            }
            
            // Validate sortBy value - must be one of the allowed values
            const validSortByValues: SortByField[] = ["name", "registrationDate", "email"];
            const validSortBy: SortByField = validSortByValues.includes(appliedSortBy)
                ? appliedSortBy 
                : "registrationDate";
            params.append("sortBy", validSortBy);
            params.append("sortOrder", appliedSortOrder);

            const response = await apiClient.get<PaginatedUserResponse>(`/user?${params.toString()}`);
            setUsers(response.data.users || []);
            setTotalUsers(response.data.totalUsers || 0);
        } catch (error) {
            console.error("Error loading users:", error);
        } finally {
            setLoading(false);
        }
    }, [currentPage, appliedSearchQuery, appliedRoleFilter, appliedSortBy, appliedSortOrder]);

    useEffect(() => {
        fetchUsers();
        setSelectedUsers([]); // Clear selection when page or filters change
        setIsSelectAll(false);
    }, [fetchUsers]);

    const handleApply = () => {
        setAppliedSearchQuery(searchQuery);
        setAppliedRoleFilter(roleFilter);
        setAppliedSortBy(sortBy);
        setAppliedSortOrder(sortOrder);
        setCurrentPage(1);
        setSelectedUsers([]); // Clear selection when filters change
        setIsSelectAll(false);
    };

    const handleRegister = async (data: RegistrationData) => {
        setIsSubmitting(true);
        try {
            if (data.role === "admin") {
                await apiClient.post("/admin/register", {
                    email: data.email,
                    name: data.name,
                    password: data.password,
                });
            } else {
                await apiClient.post("/instructor/register", {
                    email: data.email,
                    name: data.name,
                    password: data.password,
                });
            }
            setIsModalOpen(false);
            fetchUsers(); // Refresh the users list
        } catch (error) {
            console.error("Failed to register user:", error);
            throw error;
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSelectAll = () => {
        if (isSelectAll) {
            setSelectedUsers([]);
            setIsSelectAll(false);
        } else {
            setSelectedUsers(users.map(user => getUserKey(user.id, user.role)));
            setIsSelectAll(true);
        }
    };

    const handleSelectUser = (userId: number, userRole: string) => {
        setIsSelectAll(false);
        const userKey = getUserKey(userId, userRole);
        setSelectedUsers(prev => 
            prev.includes(userKey) 
                ? prev.filter(key => key !== userKey)
                : [...prev, userKey]
        );
    };

    const handleSendMessage = () => {
        if (selectedUsers.length === 0 && !isSelectAll) {
            alert("Please select at least one user to send a message.");
            return;
        }
        setIsMessageModalOpen(true);
    };

    const handleSubmitMessage = async (templateId: number, subject: string) => {
        setIsSubmittingMessage(true);
        try {
            const usersToSend = (isSelectAll
                ? users
                : users.filter(user => selectedUsers.includes(getUserKey(user.id, user.role)))
            ).map(user => ({
                id: user.id,
                role: user.role
            }));
            
            if (usersToSend.length === 0) {
                throw new Error("No users selected to send message to");
            }
            
            await apiClient.post("/email/send-template", {
                templateId,
                subject,
                selectAll: isSelectAll,
                users: usersToSend
            });
            
            setIsMessageModalOpen(false);
            // Clear selection after successful send
            setSelectedUsers([]);
            setIsSelectAll(false);
        } catch (error) {
            console.error("Failed to send message:", error);
            throw error;
        } finally {
            setIsSubmittingMessage(false);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const totalPages = Math.ceil(totalUsers / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + users.length;

    // Reset to page 1 if current page is out of bounds
    useEffect(() => {
        if (totalPages > 0 && currentPage > totalPages) {
            setCurrentPage(1);
        }
    }, [totalPages, currentPage]);

    return (
        <div className="flex min-h-screen overflow-x-hidden">
            <Navbar />
            <main className="flex-1 ml-16 p-8 bg-background">
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center justify-between">
                    <h1 className="text-2xl font-semibold">Manage Users</h1>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-4 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer"
                    >
                        <PlusIcon className="w-5 h-5" />
                        Add User
                    </button>
                </div>

                <div className="flex items-center gap-6 mb-6">
                    <div className="bg-white p-8 rounded-lg border border-gray-200 shadow-2xs flex-1">
                        <div className="text-sm text-gray-600 mb-4">Total Users</div>
                        <p className="text-4xl font-bold">
                            {userTotals?.totalUsers?.toLocaleString() ?? "0"}
                        </p>
                    </div>
                    <div className="bg-white p-8 rounded-lg border border-gray-200 shadow-2xs flex-1">
                        <div className="text-sm text-gray-600 mb-4">Active Users (24 hours)</div>
                        <p className="text-4xl font-bold">
                            {activeUsers?.totalActiveUsers?.toLocaleString() ?? "0"}
                        </p>
                    </div>
                    <div className="bg-blue-400 p-8 rounded-lg border border-gray-200 shadow-2xs flex-1 ml-6">
                        <div className="text-sm text-gray-600 mb-4">Total Admin</div>
                        <p className="text-4xl font-bold">
                            {userTotals?.breakdown?.admins?.toLocaleString() ?? "0"}
                        </p>
                    </div>
                    <div className="bg-orange-400 p-8 rounded-lg border border-gray-200 shadow-2xs flex-1">
                        <div className="text-sm text-gray-600 mb-4">Total Instructors</div>
                        <p className="text-4xl font-bold">
                            {userTotals?.breakdown?.instructors?.toLocaleString() ?? "0"}
                        </p>
                    </div>
                    <div className="bg-green-400 p-8 rounded-lg border border-gray-200 shadow-2xs flex-1">
                        <div className="text-sm text-gray-600 mb-4">Total Learners</div>
                        <p className="text-4xl font-bold">
                            {userTotals?.breakdown?.learners?.toLocaleString() ?? "0"}
                        </p>
                    </div>
                </div>

                {/* Search and Filter Controls */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6">
                    <div className="flex flex-wrap items-end gap-6">
                        <div className="flex flex-col gap-2 min-w-[280px]">
                            <label htmlFor="search-email" className="text-sm font-medium text-gray-700">
                                Search by Email
                            </label>
                            <input
                                id="search-email"
                                type="text"
                                placeholder="Enter email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent"
                            />
                        </div>
                        <div className="flex flex-col gap-2 min-w-[220px]">
                            <label htmlFor="role-filter" className="text-sm font-medium text-gray-700">
                                Filter by Role
                            </label>
                            <select
                                id="role-filter"
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent bg-white"
                            >
                                <option value="">All Roles</option>
                                <option value="admin">Admin</option>
                                <option value="instructor">Instructor</option>
                                <option value="learner">Learner</option>
                            </select>
                        </div>
                        <div className="flex flex-col gap-2 min-w-[220px]">
                            <label htmlFor="sort-by" className="text-sm font-medium text-gray-700">
                                Sort By
                            </label>
                            <select
                                id="sort-by"
                                value={sortBy}
                                onChange={(e) => {
                                    const value = e.target.value as SortByField;
                                    if (["name", "registrationDate", "email"].includes(value)) {
                                        setSortBy(value);
                                    }
                                }}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent bg-white"
                            >
                                <option value="name">Name</option>
                                <option value="registrationDate">Registration Date</option>
                                <option value="email">Email</option>
                            </select>
                        </div>
                        <div className="flex flex-col gap-2 min-w-[200px]">
                            <label htmlFor="sort-order" className="text-sm font-medium text-gray-700">
                                Sort Order
                            </label>
                            <select
                                id="sort-order"
                                value={sortOrder}
                                onChange={(e) => setSortOrder(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent bg-white"
                            >
                                <option value="asc">Ascending</option>
                                <option value="desc">Descending</option>
                            </select>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-medium text-gray-700 opacity-0 pointer-events-none">
                                Apply
                            </label>
                            <button
                                onClick={handleApply}
                                className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                            >
                                Apply
                            </button>
                        </div>
                    </div>
                </div>
                
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center justify-between">
                    <button
                        onClick={handleSelectAll}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                        {isSelectAll ? "Deselect All" : "Select All"}
                    </button>
                    <button
                        onClick={handleSendMessage}
                        disabled={selectedUsers.length === 0 && !isSelectAll}
                        className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Send Message {isSelectAll ? `(${totalUsers})` : selectedUsers.length > 0 && `(${selectedUsers.length})`}
                    </button>
                </div>

                {/* Users Table */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-2xs overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center text-gray-500">Loading users...</div>
                    ) : users.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No users found.</div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-primary-purple text-white border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider w-12">
                                                <input
                                                    type="checkbox"
                                                    checked={isSelectAll}
                                                    onChange={handleSelectAll}
                                                    className="w-4 h-4 text-primary-purple bg-gray-100 border-gray-300 rounded focus:ring-primary-purple focus:ring-2 cursor-pointer"
                                                />
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Name
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Email
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Role
                                            </th>
                                            <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider">
                                                Registration Date
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {users.map((user, index) => (
                                            <tr key={`${getUserKey(user.id, user.role)}-${index}`} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelectAll || selectedUsers.includes(getUserKey(user.id, user.role))}
                                                        onChange={() => handleSelectUser(user.id, user.role)}
                                                        className="w-4 h-4 text-primary-purple bg-gray-100 border-gray-300 rounded focus:ring-primary-purple focus:ring-2 cursor-pointer"
                                                    />
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {user.name}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {user.email}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                                                        user.role === "Admin" 
                                                            ? "bg-blue-400 text-blue-800"
                                                            : user.role === "Instructor"
                                                            ? "bg-orange-400 text-orange-800"
                                                            : "bg-green-400 text-green-800"
                                                    }`}>
                                                        {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    {formatDate(user.registrationDate)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                                    <div className="text-sm text-gray-700">
                                        Showing {startIndex + 1} to {endIndex} of {totalUsers} users
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                            disabled={currentPage === 1}
                                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Previous
                                        </button>
                                        <div className="flex items-center gap-1">
                                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                                <button
                                                    key={page}
                                                    onClick={() => setCurrentPage(page)}
                                                    className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                                                        currentPage === page
                                                            ? "bg-primary-purple text-white"
                                                            : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                                                    }`}
                                                >
                                                    {page}
                                                </button>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                            disabled={currentPage === totalPages}
                                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Next
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>
            <RegistrationModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleRegister}
                isSubmitting={isSubmitting}
            />
            <SendMessageModal
                isOpen={isMessageModalOpen}
                onClose={() => setIsMessageModalOpen(false)}
                onSubmit={handleSubmitMessage}
                isSubmitting={isSubmittingMessage}
                selectedUsersCount={isSelectAll ? totalUsers : selectedUsers.length}
            />
        </div>
    );
}