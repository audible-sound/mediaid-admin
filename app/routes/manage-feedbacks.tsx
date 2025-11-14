import { useState, useEffect, useCallback } from "react";
import type { Route } from "./+types/manage-feedbacks";
import Navbar from "../components/navbar";
import { redirect } from "react-router";
import { getAuthUserFromRequest } from "../lib/auth";
import { apiClient } from "../lib/api";

interface Feedback {
    id: number;
    name: string;
    email: string;
    userRole: string;
    status: string;
    dateSubmitted: string;
    message: string;
}

interface FeedbackResponse {
    feedbacks: Feedback[];
    totalFeedbacks: number;
}

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Manage Feedbacks - MediAid Admin" },
        { name: "description", content: "Manage Feedbacks of the MediAid Admin" },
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

export default function ManageFeedbacks() {
    const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [filter, setFilter] = useState<string>("");
    const [sort, setSort] = useState<string>("newest");
    const [appliedFilter, setAppliedFilter] = useState<string>("");
    const [appliedSort, setAppliedSort] = useState<string>("newest");
    const [totalFeedbacks, setTotalFeedbacks] = useState(0);
    const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
    const [showMessageModal, setShowMessageModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState(false);

    const fetchFeedbacks = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.append("page", currentPage.toString());
            
            if (appliedFilter) {
                params.append("status", appliedFilter);
            }
            
            if (appliedSort === "newest") {
                params.append("sortOrder", "desc");
            } else if (appliedSort === "oldest") {
                params.append("sortOrder", "asc");
            }

            const response = await apiClient.get<FeedbackResponse>(`/feedback?${params.toString()}`);
            setFeedbacks(response.data.feedbacks || []);
            setTotalFeedbacks(response.data.totalFeedbacks || 0);
        } catch (error) {
            console.error("Error loading feedbacks:", error);
        } finally {
            setLoading(false);
        }
    }, [currentPage, appliedFilter, appliedSort]);

    useEffect(() => {
        fetchFeedbacks();
    }, [fetchFeedbacks]);

    const handleApplyFilters = () => {
        setAppliedFilter(filter);
        setAppliedSort(sort);
        setCurrentPage(1);
    };

    const handleViewMessage = (feedback: Feedback) => {
        setSelectedFeedback(feedback);
        setShowMessageModal(true);
    };

    const handleUpdateStatus = (feedback: Feedback) => {
        // Prevent updating status if already resolved
        if (feedback.status.toLowerCase() === "resolved") {
            return;
        }
        setSelectedFeedback(feedback);
        setShowStatusModal(true);
    };

    const handleStatusUpdate = async () => {
        if (!selectedFeedback) return;

        try {
            await apiClient.put(`/feedback/${selectedFeedback.id}/status`, {});
            await fetchFeedbacks();
            setShowStatusModal(false);
            setSelectedFeedback(null);
        } catch (error) {
            console.error("Failed to update status:", error);
            alert("Failed to update status. Please try again.");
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

    const totalPages = Math.ceil(totalFeedbacks / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, feedbacks.length);
    const paginatedFeedbacks = feedbacks;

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
                {/* Header */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6">
                    <h1 className="text-2xl font-semibold">Manage Feedbacks</h1>
                </div>

                {/* Filter and sort */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 w-fit">
                    <div className="flex items-center gap-4">
                        <select
                            id="filter"
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            className="w-48 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent"
                        >
                            <option value="">All Feedbacks</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                        </select>
                        <select
                            id="sort"
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                            className="w-48 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent"
                        >
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                        </select>
                        <div className="flex items-end">
                            <button
                                onClick={handleApplyFilters}
                                className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors"
                            >
                                Apply
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-2xs overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center text-gray-500">Loading feedbacks...</div>
                    ) : paginatedFeedbacks.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No feedbacks found.</div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-primary-purple text-white border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium  uppercase tracking-wider">
                                                Full Name
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Email
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Role
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium  uppercase tracking-wider">
                                                Date Submitted
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {paginatedFeedbacks.map((feedback) => (
                                            <tr key={feedback.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    {feedback.name}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {feedback.email}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {feedback.userRole || "-"}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                                            feedback.status.toLowerCase() === "resolved"
                                                                ? "bg-green-100 text-green-800"
                                                                : feedback.status.toLowerCase() === "in progress"
                                                                ? "bg-yellow-100 text-yellow-800"
                                                                : "bg-red-100 text-red-800"
                                                            }`}
                                                    >
                                                        {feedback.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {formatDate(feedback.dateSubmitted)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                    <div className="flex items-center gap-3">
                                                        <button
                                                            onClick={() => handleViewMessage(feedback)}
                                                            className="px-4 py-1.5 text-sm font-medium text-primary-purple bg-white border border-primary-purple rounded-lg hover:bg-purple-50 transition-colors cursor-pointer"
                                                        >
                                                            View Message
                                                        </button>
                                                        <button
                                                            onClick={() => handleUpdateStatus(feedback)}
                                                            disabled={feedback.status.toLowerCase() === "resolved"}
                                                            className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${
                                                                feedback.status.toLowerCase() === "resolved"
                                                                    ? "text-gray-400 bg-gray-100 border border-gray-300 cursor-not-allowed"
                                                                    : "text-white bg-primary-purple hover:bg-secondary-purple cursor-pointer"
                                                            }`}
                                                        >
                                                            Update Status
                                                        </button>
                                                    </div>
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
                                        Showing {startIndex + 1} to {Math.min(endIndex, feedbacks.length)} of {totalFeedbacks} feedbacks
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
                                                    className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentPage === page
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

            {/* View Message Modal */}
            {showMessageModal && selectedFeedback && (
                <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4">
                        <div className="p-6 border-b border-gray-200">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-semibold">Feedback Message</h2>
                                <button
                                    onClick={() => {
                                        setShowMessageModal(false);
                                        setSelectedFeedback(null);
                                    }}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm font-medium text-gray-500 mb-2">From:</p>
                                    <p className="text-base font-semibold text-gray-900 mb-3">{selectedFeedback.name}</p>
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium text-gray-500 min-w-[60px]">Email:</span>
                                            <span className="text-sm text-gray-900">{selectedFeedback.email}</span>
                                        </div>
                                        {selectedFeedback.userRole && (
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium text-gray-500 min-w-[60px]">Role:</span>
                                                <span className="text-sm text-gray-900">{selectedFeedback.userRole}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-500 mb-2">Message:</p>
                                    <p className="text-base text-gray-900 whitespace-pre-wrap">{selectedFeedback.message}</p>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-200 flex justify-end">
                            <button
                                onClick={() => {
                                    setShowMessageModal(false);
                                    setSelectedFeedback(null);
                                }}
                                className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Update Status Modal */}
            {showStatusModal && selectedFeedback && (
                <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
                        <div className="p-6 border-b border-gray-200">
                            <h2 className="text-xl font-semibold">Update Status</h2>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm font-medium text-gray-500 mb-2">Feedback from:</p>
                                    <p className="text-base text-gray-900">{selectedFeedback.name}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-500 mb-2">Current Status:</p>
                                    <span
                                        className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                                            selectedFeedback.status.toLowerCase() === "resolved"
                                                ? "bg-green-100 text-green-800"
                                                : selectedFeedback.status.toLowerCase() === "in progress"
                                                ? "bg-yellow-100 text-yellow-800"
                                                : "bg-red-100 text-red-800"
                                            }`}
                                    >
                                        {selectedFeedback.status}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setShowStatusModal(false);
                                    setSelectedFeedback(null);
                                }}
                                className="px-6 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleStatusUpdate}
                                className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors"
                            >
                                {selectedFeedback.status.toLowerCase() === "pending"
                                    ? "Mark as In Progress"
                                    : "Mark as Resolved"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}