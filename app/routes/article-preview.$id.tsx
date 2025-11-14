import Navbar from "../components/navbar";
import { redirect, useParams } from "react-router";
import { getAuthUserFromRequest } from "../lib/auth";
import type { Route } from "./+types/article-preview.$id";
import { useState, useEffect } from "react";
import { apiClient } from "../lib/api";
import { useNavigate } from "react-router";

interface ArticleDetailResponse {
    authorName: string;
    writtenOn: string;
    modifiedOn?: string;
    title: string;
    thumbnail?: string;
    content: string;
}

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Article Preview - MediAid Admin" },
        { name: "description", content: "Preview article content" },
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

export default function ArticlePreview() {
    const { id } = useParams();
    const [article, setArticle] = useState<ArticleDetailResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchArticle = async () => {
            if (!id) {
                setError("Article ID is missing");
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                const response = await apiClient.get<ArticleDetailResponse>(`/article/${id}/preview`);
                setArticle(response.data);
            } catch (err: any) {
                console.error("Error loading article:", err);
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to load article. Please try again."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchArticle();
    }, [id]);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    if (loading) {
        return (
            <div className="flex min-h-screen overflow-x-hidden">
                <Navbar />
                <main className="flex-1 ml-16 p-8 bg-background">
                    <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs">
                        <div className="text-center text-gray-500">Loading article...</div>
                    </div>
                </main>
            </div>
        );
    }

    if (error || !article) {
        return (
            <div className="flex min-h-screen overflow-x-hidden">
                <Navbar />
                <main className="flex-1 ml-16 p-8 bg-background">
                    <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs">
                        <div className="text-center text-red-600">
                            {error || "Article not found"}
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen overflow-x-hidden">
            <Navbar />
            <main className="flex-1 ml-16 p-8 bg-background">
                {/* Header */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center">
                    <h1 className="text-2xl font-semibold">Article Preview</h1>
                </div>

                {/* Article Content */}
                <div className="bg-white p-8 rounded-lg border border-gray-200 shadow-2xs">
                    {/* Article Header */}
                    <div className="mb-6">
                        <h2 className="text-3xl font-bold text-gray-900 mb-4">{article.title}</h2>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                            <span>By {article.authorName}</span>
                            <span>•</span>
                            <span>Written on {formatDate(article.writtenOn)}</span>
                            {article.modifiedOn && (
                                <>
                                    <span>•</span>
                                    <span>Modified on {formatDate(article.modifiedOn)}</span>
                                </>
                            )}
                        </div>
                        {article.thumbnail && (
                            <img
                                src={article.thumbnail}
                                alt={article.title}
                                className="w-full h-96 object-cover rounded-lg mb-6"
                            />
                        )}
                    </div>

                    {/* Article Content */}
                    <div
                        className="ProseMirror"
                        dangerouslySetInnerHTML={{ __html: article.content }}
                    />
                </div>
            </main>
        </div>
    );
}

