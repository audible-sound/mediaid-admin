import { useState, useEffect, useCallback } from "react";
import { redirect, useSearchParams } from "react-router";
import { getAuthUserFromRequest } from "../lib/auth";
import type { Route } from "./+types/write-article";
import Navbar from "../components/navbar";
import BackIcon from "../assets/vectors/back.svg?react";
import { useNavigate } from "react-router";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { apiClient } from "../lib/api";
import { uploadImageToImgBB } from "../lib/image-uploader";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Write Article - MediAid Admin" },
        { name: "description", content: "Write Article of the MediAid Admin" },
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

interface ArticleDetailResponse {
    authorName: string;
    writtenOn: string;
    modifiedOn?: string;
    title: string;
    thumbnail?: string;
    content: string;
}

export default function WriteArticle() {
    const navigator = useNavigate();
    const [searchParams] = useSearchParams();
    const articleId = searchParams.get("id");
    const [title, setTitle] = useState("");
    const [imageThumbnail, setImageThumbnail] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [existingThumbnailUrl, setExistingThumbnailUrl] = useState<string | null>(null);
    const [isPublishing, setIsPublishing] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [1, 2, 3],
                },
            }),
            Image.configure({
                inline: true,
                allowBase64: true,
            }),
            Link.configure({
                openOnClick: false,
            }),
        ],
        content: "",
        immediatelyRender: false,
        editorProps: {
            attributes: {
                class: "focus:outline-none min-h-[400px] p-4 text-gray-900",
            },
        },
    });

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Clean up previous preview URL if it exists
            if (imagePreview) {
                URL.revokeObjectURL(imagePreview);
            }
            setImageThumbnail(file);
            // Create preview URL
            const previewUrl = URL.createObjectURL(file);
            setImagePreview(previewUrl);
        }
    };

    // Fetch article data if editing
    useEffect(() => {
        const fetchArticle = async () => {
            if (!articleId || !editor) return;

            setIsLoading(true);
            try {
                const response = await apiClient.get<ArticleDetailResponse>(`/article/${articleId}`);
                const article = response.data;
                
                setTitle(article.title);
                editor.commands.setContent(article.content);
                
                if (article.thumbnail) {
                    setExistingThumbnailUrl(article.thumbnail);
                    setImagePreview(article.thumbnail);
                }
            } catch (err: any) {
                console.error("Error loading article:", err);
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to load article. Please try again."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchArticle();
    }, [articleId, editor]);

    // Cleanup preview URL on unmount
    useEffect(() => {
        return () => {
            if (imagePreview && imagePreview.startsWith("blob:")) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    const handlePublish = async () => {
        // Validate inputs
        if (!title.trim()) {
            setError("Please enter a title for the article");
            return;
        }

        const content = editor?.getHTML() || "";
        if (!content.trim() || content === "<p></p>") {
            setError("Please enter article content");
            return;
        }

        if (!imageThumbnail && !existingThumbnailUrl) {
            setError("Please select a thumbnail image for the article");
            return;
        }

        setIsPublishing(true);
        setError(null);

        try {
            let thumbnailUrl = existingThumbnailUrl;
            
            // Upload new thumbnail image if a new one was selected
            if (imageThumbnail) {
                thumbnailUrl = await uploadImageToImgBB(imageThumbnail);
            }

            // Save to server
            if (articleId) {
                // Update existing article
                await apiClient.put(`/article/${articleId}`, {
                    title: title.trim(),
                    content: content,
                    thumbnailUrl: thumbnailUrl,
                });
            } else {
                // Create new article
                await apiClient.post("/article", {
                    title: title.trim(),
                    content: content,
                    thumbnailUrl: thumbnailUrl,
                });
            }

            navigator("/manage-news");
        } catch (err: any) {
            console.error("Failed to publish article:", err);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to publish article. Please try again."
            );
        } finally {
            setIsPublishing(false);
        }
    };

    const addImage = useCallback(() => {
        // Create a file input element
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file && editor) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64 = event.target?.result as string;
                    if (base64) {
                        editor.chain().focus().setImage({ src: base64 }).run();
                    }
                };
                reader.readAsDataURL(file);
            }
        };
        input.click();
    }, [editor]);

    const setLink = useCallback(() => {
        if (!editor) return;

        const previousUrl = editor.getAttributes("link").href;
        const url = window.prompt("Enter URL:", previousUrl);

        if (url === null) {
            return;
        }

        if (url === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
        }

        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }, [editor]);

    if (!editor) {
        return null;
    }

    if (isLoading) {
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

    return (
        <div className="flex min-h-screen overflow-x-hidden">
            <Navbar />
            <main className="flex-1 ml-16 p-8 bg-background">
                {/* Header */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 flex items-center">
                    <button onClick={() => navigator(-1)} className="p-2 hover:cursor-pointer">
                        <BackIcon className="w-8 h-8" />
                    </button>
                    <h1 className="text-2xl font-semibold">{articleId ? "Edit Article" : "Write Article"}</h1>
                </div>

                {/* Input fields */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 space-y-6">
                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    {/* Title and Image Thumbnail Fields - Side by Side */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Title Field */}
                        <div>
                            <label
                                htmlFor="title"
                                className="block text-sm font-medium text-black mb-2"
                            >
                                Title
                                <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black"
                                placeholder="Enter article title"
                            />
                        </div>

                        {/* Image Thumbnail Field */}
                        <div>
                            <label
                                htmlFor="imageThumbnail"
                                className="block text-sm font-medium text-black mb-2"
                            >
                                Image Thumbnail <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="imageThumbnail"
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-purple file:text-white hover:file:opacity-90 file:cursor-pointer"
                            />
                            {imagePreview && (
                                <div className="mt-4">
                                    <img
                                        src={imagePreview}
                                        alt="Thumbnail preview"
                                        className="w-full h-48 object-cover rounded-lg border border-gray-300"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Publish/Update Button */}
                    <div className="flex justify-end">
                        <button
                            onClick={handlePublish}
                            disabled={isPublishing}
                            className="bg-primary-purple text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary-purple focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isPublishing 
                                ? (articleId ? "Updating..." : "Publishing...") 
                                : (articleId ? "Update" : "Publish")
                            }
                        </button>
                    </div>
                </div>

                {/* Text Editor */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs">
                    <label className="block text-sm font-medium text-black mb-4">
                        Article Content
                        <span className="text-red-500">*</span>
                    </label>

                    {/* Toolbar */}
                    <div className="flex flex-wrap gap-2 p-3 border-b border-gray-200 mb-4">
                        {/* Text Formatting */}
                        <button
                            onClick={() => editor.chain().focus().toggleBold().run()}
                            disabled={!editor.can().chain().focus().toggleBold().run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("bold")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Bold"
                        >
                            <strong>B</strong>
                        </button>
                        <button
                            onClick={() => editor.chain().focus().toggleItalic().run()}
                            disabled={!editor.can().chain().focus().toggleItalic().run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("italic")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Italic"
                        >
                            <em>I</em>
                        </button>
                        <button
                            onClick={() => editor.chain().focus().toggleStrike().run()}
                            disabled={!editor.can().chain().focus().toggleStrike().run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("strike")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Strikethrough"
                        >
                            <s>S</s>
                        </button>

                        <div className="w-px h-6 bg-gray-300 mx-1" />

                        {/* Headings */}
                        <button
                            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("heading", { level: 1 })
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Heading 1"
                        >
                            H1
                        </button>
                        <button
                            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("heading", { level: 2 })
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Heading 2"
                        >
                            H2
                        </button>
                        <button
                            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("heading", { level: 3 })
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Heading 3"
                        >
                            H3
                        </button>

                        <div className="w-px h-6 bg-gray-300 mx-1" />

                        {/* Lists */}
                        <button
                            onClick={() => editor.chain().focus().toggleBulletList().run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("bulletList")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Bullet List"
                        >
                            •
                        </button>
                        <button
                            onClick={() => editor.chain().focus().toggleOrderedList().run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("orderedList")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Numbered List"
                        >
                            1.
                        </button>
                        <button
                            onClick={() => editor.chain().focus().toggleBlockquote().run()}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("blockquote")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Quote"
                        >
                            "
                        </button>

                        <div className="w-px h-6 bg-gray-300 mx-1" />

                        {/* Link and Image */}
                        <button
                            onClick={setLink}
                            className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${editor.isActive("link")
                                    ? "bg-primary-purple text-white"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                            title="Add Link"
                        >
                            🔗
                        </button>
                        <button
                            onClick={addImage}
                            className="px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all"
                            title="Add Image"
                        >
                            🖼️
                        </button>
                    </div>

                    {/* Editor Content */}
                    <div className="border border-gray-300 rounded-lg min-h-[400px] focus-within:ring-2 focus-within:ring-primary-purple focus-within:border-primary-purple transition-all">
                        <EditorContent editor={editor} />
                    </div>
                </div>
            </main>
        </div>
    );
}