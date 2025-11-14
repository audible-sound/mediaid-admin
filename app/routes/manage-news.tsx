import Navbar from "../components/navbar";
import { redirect, useNavigate } from "react-router";
import { getAuthUserFromRequest } from "../lib/auth";
import type { Route } from "./+types/manage-news";
import PlusIcon from "../assets/vectors/plus.svg?react";
import { useState, useEffect, useCallback } from "react";
import { apiClient } from "../lib/api";

interface ArticleResponse {
    id: number;
    thumbnailUrl?: string;
    authorName: string;
    title: string;
    writtenOn: string;
    editedOn?: string;
}

interface PaginatedArticleResponse {
    articles: ArticleResponse[];
    totalArticles: number;
}

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Manage News - MediAid Admin" },
        { name: "description", content: "Manage News of the MediAid Admin" },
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

export default function ManageNews() {
    const navigate = useNavigate();
    const [articles, setArticles] = useState<ArticleResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalArticles, setTotalArticles] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("newest");
    const [appliedSortBy, setAppliedSortBy] = useState("newest");
    const [isManageNews, setIsManageNews] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [articleToDelete, setArticleToDelete] = useState<ArticleResponse | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const itemsPerPage = 10;

    const fetchArticles = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.append("page", currentPage.toString());
            
            if (appliedSearchQuery) {
                params.append("searchQuery", appliedSearchQuery);
            }
            
            // Map UI sort options to API sortOrder values
            let sortOrder = "newest";
            if (appliedSortBy === "newest") {
                sortOrder = "newest";
            } else if (appliedSortBy === "oldest") {
                sortOrder = "oldest";
            } else if (appliedSortBy === "title-asc") {
                sortOrder = "ascending";
            } else if (appliedSortBy === "title-desc") {
                sortOrder = "descending";
            }
            
            params.append("sortOrder", sortOrder);

            const response = await apiClient.get<PaginatedArticleResponse>(`/article?${params.toString()}`);
            setArticles(response.data.articles || []);
            setTotalArticles(response.data.totalArticles || 0);
        } catch (error) {
            console.error("Error loading articles:", error);
        } finally {
            setLoading(false);
        }
    }, [currentPage, appliedSearchQuery, appliedSortBy]);

    useEffect(() => {
        fetchArticles();
    }, [fetchArticles]);

    const handleApply = () => {
        setAppliedSearchQuery(searchQuery);
        setAppliedSortBy(sortBy);
        setCurrentPage(1);
    };

    const handleDeleteClick = (article: ArticleResponse) => {
        setArticleToDelete(article);
        setShowDeleteModal(true);
    };

    const handleDeleteConfirm = async () => {
        if (!articleToDelete) return;

        setIsDeleting(true);
        try {
            await apiClient.delete(`/article/${articleToDelete.id}`);
            // Refresh the articles list after successful deletion
            fetchArticles();
            setShowDeleteModal(false);
            setArticleToDelete(null);
        } catch (error) {
            console.error("Error deleting article:", error);
            alert("Failed to delete article. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setArticleToDelete(null);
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

    const totalPages = Math.ceil(totalArticles / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + articles.length;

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
                    <h1 className="text-2xl font-semibold">Manage News Articles</h1>
                    <button 
                        onClick={() => navigate("/write-article")}
                        className="flex items-center gap-2 px-4 py-4 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer"
                    >
                        <PlusIcon className="w-5 h-5" />
                        Add News
                    </button>
                </div>
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <input
                            type="text"
                            placeholder="Search articles..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-64 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent"
                        />
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="w-64 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent bg-white"
                        >
                            <option value="newest">Newest First</option>
                            <option value="oldest">Oldest First</option>
                            <option value="title-asc">Title (A-Z)</option>
                            <option value="title-desc">Title (Z-A)</option>
                        </select>
                        <button
                            onClick={handleApply}
                            className="px-6 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer"
                        >
                            Apply
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg bg-gray-100 p-1">
                            <button
                                onClick={() => {
                                    if (!isManageNews) {
                                        setIsManageNews(true);
                                        navigate("/manage-news");
                                    }
                                }}
                                className={`px-4 py-2 text-sm hover:cursor-pointer font-medium rounded-md transition-colors ${
                                    isManageNews 
                                        ? 'bg-primary-purple text-white' 
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                News
                            </button>
                            <button
                                onClick={() => {
                                    if (isManageNews) {
                                        setIsManageNews(false);
                                        navigate("/manage-templates");
                                    }
                                }}
                                className={`px-4 py-2 text-sm hover:cursor-pointer font-medium rounded-md transition-colors ${
                                    !isManageNews 
                                        ? 'bg-primary-purple text-white' 
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Templates
                            </button>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-2xs overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center text-gray-500">Loading articles...</div>
                    ) : articles.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No articles found.</div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-primary-purple text-white border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Thumbnail
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Title
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Author
                                            </th>
                                            <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider">
                                                Written On
                                            </th>
                                            <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider">
                                                Edited On
                                            </th>
                                            <th className="px-6 py-3 text-center text-xs font-medium uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {articles.map((article) => (
                                            <tr key={article.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {article.thumbnailUrl ? (
                                                        <img 
                                                            src={article.thumbnailUrl} 
                                                            alt={article.title}
                                                            className="w-32 h-16 object-cover rounded-lg"
                                                        />
                                                    ) : (
                                                        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                                                            <span className="text-gray-400 text-xs">No image</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                                    {article.title}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {article.authorName}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    {formatDate(article.writtenOn)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    {article.editedOn ? formatDate(article.editedOn) : "-"}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => window.open(`/article-preview/${article.id}`, '_blank')}
                                                            className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Preview
                                                        </button>
                                                        <button
                                                            onClick={() => navigate(`/write-article?id=${article.id}`)}
                                                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteClick(article)}
                                                            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Delete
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
                                        Showing {startIndex + 1} to {endIndex} of {totalArticles} articles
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

            {/* Delete Confirmation Modal */}
            {showDeleteModal && articleToDelete && (
                <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg border border-gray-200 shadow-2xl max-w-md w-full mx-4">
                        <div className="p-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">
                                Delete Article
                            </h2>
                            <p className="text-gray-600 mb-6">
                                Are you sure you want to delete <span className="font-medium">"{articleToDelete.title}"</span>? This action cannot be undone.
                            </p>
                            <div className="flex items-center justify-end gap-3">
                                <button
                                    onClick={handleDeleteCancel}
                                    disabled={isDeleting}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDeleteConfirm}
                                    disabled={isDeleting}
                                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isDeleting ? "Deleting..." : "Delete"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}