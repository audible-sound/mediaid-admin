import { useState, useEffect, useCallback } from "react";
import { redirect, useSearchParams } from "react-router";
import { getAuthUserFromRequest } from "../lib/auth";
import type { Route } from "./+types/write-template";
import Navbar from "../components/navbar";
import BackIcon from "../assets/vectors/back.svg?react";
import { useNavigate } from "react-router";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { apiClient } from "../lib/api";

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Write Template - MediAid Admin" },
        { name: "description", content: "Write Email Template of the MediAid Admin" },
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

interface TemplateDetailResponse {
    templateName: string;
    content: string;
    writtenOn: string;
    editedOn?: string;
}

export default function WriteTemplate() {
    const navigator = useNavigate();
    const [searchParams] = useSearchParams();
    const templateId = searchParams.get("id");
    const [name, setName] = useState("");
    const [isSaving, setIsSaving] = useState(false);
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

    // Fetch template data if editing
    useEffect(() => {
        const fetchTemplate = async () => {
            if (!templateId || !editor) return;

            setIsLoading(true);
            try {
                const response = await apiClient.get<TemplateDetailResponse>(`/template/${templateId}`);
                const template = response.data;

                setName(template.templateName);
                editor.commands.setContent(template.content);
            } catch (err: any) {
                console.error("Error loading template:", err);
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Failed to load template. Please try again."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchTemplate();
    }, [templateId, editor]);

    const handleSave = async () => {
        // Validate inputs
        if (!name.trim()) {
            setError("Please enter a name for the template");
            return;
        }

        const content = editor?.getHTML() || "";
        if (!content.trim() || content === "<p></p>") {
            setError("Please enter template content");
            return;
        }

        setIsSaving(true);
        setError(null);

        try {
            // Save to server
            if (templateId) {
                // Update existing template
                await apiClient.put(`/template/${templateId}`, {
                    templateName: name.trim(),
                    content: content,
                });
            } else {
                // Create new template
                await apiClient.post("/template", {
                    templateName: name.trim(),
                    content: content,
                });
            }

            navigator("/manage-templates");
        } catch (err: any) {
            console.error("Failed to save template:", err);
            setError(
                err.response?.data?.message ||
                err.message ||
                "Failed to save template. Please try again."
            );
        } finally {
            setIsSaving(false);
        }
    };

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

    const insertVariable = useCallback((variable: string) => {
        if (!editor) return;
        editor.chain().focus().insertContent(variable).run();
    }, [editor]);

    const [showVariableDropdown, setShowVariableDropdown] = useState(false);

    const availableVariables = [
        { label: "Recipient Email", value: "[[Recipient_Email]]" },
        { label: "Recipient Name", value: "[[Recipient_Name]]" },
        { label: "Recipient First Name", value: "[[Recipient_FirstName]]" },
        { label: "Recipient Last Name", value: "[[Recipient_LastName]]" },
        { label: "Sender Name", value: "[[Sender_Name]]" },
        { label: "Sender Email", value: "[[Sender_Email]]" },
        { label: "Sender First Name", value: "[[Sender_FirstName]]" },
        { label: "Sender Last Name", value: "[[Sender_LastName]]" },
    ];

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (showVariableDropdown && !target.closest('.variable-dropdown-container')) {
                setShowVariableDropdown(false);
            }
        };

        if (showVariableDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => {
                document.removeEventListener('mousedown', handleClickOutside);
            };
        }
    }, [showVariableDropdown]);

    if (!editor) {
        return null;
    }

    if (isLoading) {
        return (
            <div className="flex min-h-screen overflow-x-hidden">
                <Navbar />
                <main className="flex-1 ml-16 p-8 bg-background">
                    <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs">
                        <div className="text-center text-gray-500">Loading template...</div>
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
                    <h1 className="text-2xl font-semibold">{templateId ? "Edit Template" : "Write Template"}</h1>
                </div>

                {/* Input fields */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs mb-6 space-y-6">
                    {/* Error Message */}
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    {/* Template Name Field */}
                    <div>
                        <label
                            htmlFor="name"
                            className="block text-sm font-medium text-black mb-2"
                        >
                            Template Name
                            <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full max-w-md px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-purple focus:border-primary-purple outline-none transition-all text-black"
                            placeholder="Enter template name"
                        />
                    </div>

                    {/* Save Button */}
                    <div className="flex justify-end">
                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="bg-primary-purple text-white py-3 px-6 rounded-lg font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary-purple focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving
                                ? (templateId ? "Updating..." : "Saving...")
                                : (templateId ? "Update" : "Save")
                            }
                        </button>
                    </div>
                </div>

                {/* Text Editor */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-2xs">
                    <div className="flex items-center justify-between mb-4">
                        <label className="block text-sm font-medium text-black">
                            Template Content
                            <span className="text-red-500">*</span>
                        </label>
                        <div className="text-xs text-gray-500">
                            Use variables like <code className="bg-gray-100 px-1 py-0.5 rounded">[[Recipient_Email]]</code> to personalize emails
                        </div>
                    </div>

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

                        {/* Link */}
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

                        <div className="w-px h-6 bg-gray-300 mx-1" />

                        {/* Variables */}
                        <div className="relative variable-dropdown-container">
                            <button
                                onClick={() => setShowVariableDropdown(!showVariableDropdown)}
                                className="px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all"
                                title="Insert Variable"
                            >
                                📧 Variables
                            </button>
                            {showVariableDropdown && (
                                <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[200px]">
                                    {availableVariables.map((variable) => (
                                        <button
                                            key={variable.value}
                                            onClick={() => {
                                                insertVariable(variable.value);
                                                setShowVariableDropdown(false);
                                            }}
                                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors first:rounded-t-lg last:rounded-b-lg"
                                        >
                                            <div className="font-medium">{variable.label}</div>
                                            <div className="text-xs text-gray-500 font-mono">{variable.value}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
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

