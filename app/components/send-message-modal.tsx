import { useState, useEffect, type FormEvent } from "react";
import { apiClient } from "../lib/api";

export interface Template {
    id: number;
    templateName: string;
    authorName: string;
    writtenOn: string;
    editedOn?: string;
}

interface SendMessageModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (templateId: number, subject: string) => Promise<void>;
    isSubmitting?: boolean;
    selectedUsersCount: number;
}

export default function SendMessageModal({
    isOpen,
    onClose,
    onSubmit,
    isSubmitting = false,
    selectedUsersCount,
}: SendMessageModalProps) {
    const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);
    const [subject, setSubject] = useState("");
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loadingTemplates, setLoadingTemplates] = useState(false);
    const [error, setError] = useState("");

    // Fetch templates when modal opens
    useEffect(() => {
        if (isOpen) {
            fetchTemplates();
        }
    }, [isOpen]);

    // Reset form when modal opens/closes
    useEffect(() => {
        if (isOpen) {
            setSelectedTemplateId(null);
            setSubject("");
            setError("");
        }
    }, [isOpen]);

    const fetchTemplates = async () => {
        setLoadingTemplates(true);
        try {
            const response = await apiClient.get<{ templates: Template[]; totalTemplates: number }>("/template?page=1");
            setTemplates(response.data.templates || []);
        } catch (err) {
            console.error("Error loading templates:", err);
            setError("Failed to load templates. Please try again.");
        } finally {
            setLoadingTemplates(false);
        }
    };

    if (!isOpen) return null;

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        // Validation
        if (!selectedTemplateId) {
            setError("Please select an email template");
            return;
        }

        if (!subject.trim()) {
            setError("Please enter a subject");
            return;
        }

        try {
            await onSubmit(selectedTemplateId, subject.trim());
            // Reset form on success
            setSelectedTemplateId(null);
            setSubject("");
            setError("");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to send message");
        }
    };

    const handleClose = () => {
        setSelectedTemplateId(null);
        setSubject("");
        setError("");
        onClose();
    };

    return (
        <div
            className="fixed inset-0 bg-black/20 flex items-center justify-center z-50"
            onClick={handleClose}
        >
            <div
                className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 className="text-xl font-semibold mb-4">Send Message</h2>
                <p className="text-sm text-gray-600 mb-4">
                    Sending to {selectedUsersCount} user(s)
                </p>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email Template <span className="text-red-500">*</span>
                        </label>
                        {loadingTemplates ? (
                            <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500">
                                Loading templates...
                            </div>
                        ) : (
                            <select
                                value={selectedTemplateId || ""}
                                onChange={(e) => setSelectedTemplateId(e.target.value ? Number(e.target.value) : null)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple focus:border-transparent bg-white"
                                required
                                disabled={isSubmitting}
                            >
                                <option value="">Select a template</option>
                                {templates.map((template) => (
                                    <option key={template.id} value={template.id}>
                                        {template.templateName}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Subject <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-purple"
                            required
                            autoFocus
                            placeholder="Enter message subject"
                            disabled={isSubmitting}
                        />
                    </div>
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm text-red-600">{error}</p>
                        </div>
                    )}
                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 text-sm font-medium text-white bg-primary-purple hover:bg-primary-purple/90 rounded-lg transition-colors disabled:opacity-50"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Sending..." : "Send Message"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

