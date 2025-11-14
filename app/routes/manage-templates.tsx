import Navbar from "../components/navbar";
import { redirect, useNavigate } from "react-router";
import { getAuthUserFromRequest } from "../lib/auth";
import type { Route } from "./+types/manage-templates";
import PlusIcon from "../assets/vectors/plus.svg?react";
import { useState, useEffect, useCallback } from "react";
import { apiClient } from "../lib/api";

interface TemplateResponse {
    id: number;
    authorName: string;
    templateName: string;
    writtenOn: string;
    editedOn?: string;
}

interface PaginatedTemplateResponse {
    templates: TemplateResponse[];
    totalTemplates: number;
}

interface TemplateDetailResponse {
    authorName: string;
    templateName: string;
    content: string;
    writtenOn: string;
    editedOn?: string;
}

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Manage Templates - MediAid Admin" },
        { name: "description", content: "Manage Templates of the MediAid Admin" },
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

export default function ManageTemplates() {
    const navigate = useNavigate();
    const [templates, setTemplates] = useState<TemplateResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalTemplates, setTotalTemplates] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [appliedSearchQuery, setAppliedSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("newest");
    const [appliedSortBy, setAppliedSortBy] = useState("newest");
    const [isManageNews, setIsManageNews] = useState(false);
    const [showPreviewModal, setShowPreviewModal] = useState(false);
    const [previewTemplate, setPreviewTemplate] = useState<TemplateDetailResponse | null>(null);
    const [loadingPreview, setLoadingPreview] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [templateToDelete, setTemplateToDelete] = useState<TemplateResponse | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const itemsPerPage = 10;

    const fetchTemplates = useCallback(async () => {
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

            const response = await apiClient.get<PaginatedTemplateResponse>(`/template?${params.toString()}`);
            setTemplates(response.data.templates || []);
            setTotalTemplates(response.data.totalTemplates || 0);
        } catch (error) {
            console.error("Error loading templates:", error);
        } finally {
            setLoading(false);
        }
    }, [currentPage, appliedSearchQuery, appliedSortBy]);

    useEffect(() => {
        fetchTemplates();
    }, [fetchTemplates]);

    const handleApply = () => {
        setAppliedSearchQuery(searchQuery);
        setAppliedSortBy(sortBy);
        setCurrentPage(1);
    };

    const handlePreviewClick = async (templateId: number) => {
        setLoadingPreview(true);
        setShowPreviewModal(true);
        try {
            const response = await apiClient.get<TemplateDetailResponse>(`/template/${templateId}`);
            setPreviewTemplate(response.data);
        } catch (error) {
            console.error("Error loading template preview:", error);
            alert("Failed to load template preview. Please try again.");
            setShowPreviewModal(false);
        } finally {
            setLoadingPreview(false);
        }
    };

    const handlePreviewClose = () => {
        setShowPreviewModal(false);
        setPreviewTemplate(null);
    };

    const handleDeleteClick = (template: TemplateResponse) => {
        setTemplateToDelete(template);
        setShowDeleteModal(true);
    };

    const handleDeleteConfirm = async () => {
        if (!templateToDelete) return;

        setIsDeleting(true);
        try {
            await apiClient.delete(`/template/${templateToDelete.id}`);
            // Refresh the templates list after successful deletion
            fetchTemplates();
            setShowDeleteModal(false);
            setTemplateToDelete(null);
        } catch (error) {
            console.error("Error deleting template:", error);
            alert("Failed to delete template. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setTemplateToDelete(null);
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

    const totalPages = Math.ceil(totalTemplates / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + templates.length;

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
                    <h1 className="text-2xl font-semibold">Manage Email Templates</h1>
                    <button 
                        onClick={() => navigate("/write-template")}
                        className="flex items-center gap-2 px-4 py-4 text-sm font-medium text-white bg-primary-purple hover:bg-secondary-purple rounded-lg transition-colors cursor-pointer"
                    >
                        <PlusIcon className="w-5 h-5" />
                        Add Template
                    </button>
                </div>
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <input
                            type="text"
                            placeholder="Search templates..."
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
                        <div className="p-8 text-center text-gray-500">Loading templates...</div>
                    ) : templates.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No templates found.</div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-primary-purple text-white border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Template Name
                                            </th>
                                            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                                                Author Name</th>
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
                                        {templates.map((template) => (
                                            <tr key={template.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                                    {template.templateName}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    {template.authorName}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    {template.writtenOn ? formatDate(template.writtenOn) : "-"}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                                                    {template.editedOn ? formatDate(template.editedOn) : "-"}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => handlePreviewClick(template.id)}
                                                            className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Preview
                                                        </button>
                                                        <button
                                                            onClick={() => navigate(`/write-template?id=${template.id}`)}
                                                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteClick(template)}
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
                                        Showing {startIndex + 1} to {endIndex} of {totalTemplates} templates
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

            {/* Preview Modal */}
            {showPreviewModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg border border-gray-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
                        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                            <h2 className="text-xl font-semibold text-gray-900">
                                {loadingPreview ? "Loading..." : previewTemplate?.templateName || "Template Preview"}
                            </h2>
                            <button
                                onClick={handlePreviewClose}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto flex-1">
                            {loadingPreview ? (
                                <div className="text-center text-gray-500 py-8">Loading template content...</div>
                            ) : previewTemplate ? (
                                <div>
                                    <div className="mb-4 text-sm text-gray-600">
                                        {previewTemplate.writtenOn && (
                                            <span>Written on {formatDate(previewTemplate.writtenOn)}</span>
                                        )}
                                        {previewTemplate.editedOn && previewTemplate.editedOn !== previewTemplate.writtenOn && (
                                            <>
                                                {previewTemplate.writtenOn && <span> • </span>}
                                                <span>Edited on {formatDate(previewTemplate.editedOn)}</span>
                                            </>
                                        )}
                                    </div>
                                    <div
                                        className="ProseMirror"
                                        dangerouslySetInnerHTML={{ __html: previewTemplate.content }}
                                    />
                                </div>
                            ) : (
                                <div className="text-center text-gray-500 py-8">No template content available.</div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && templateToDelete && (
                <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg border border-gray-200 shadow-2xl max-w-md w-full mx-4">
                        <div className="p-6">
                            <h2 className="text-xl font-semibold text-gray-900 mb-4">
                                Delete Template
                            </h2>
                            <p className="text-gray-600 mb-6">
                                Are you sure you want to delete <span className="font-medium">"{templateToDelete.templateName}"</span>? This action cannot be undone.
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