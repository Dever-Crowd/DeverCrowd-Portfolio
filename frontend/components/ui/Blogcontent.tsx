import { cn } from "@/lib/utils";
import { sanitizeRichHtml } from "@/lib/security";

interface BlogContentProps {
    html: string;
    className?: string;
}

export default function BlogContent({ html, className }: BlogContentProps) {
    const safeHtml = sanitizeRichHtml(html);
    return (
        <div
            className={cn("tiptap max-w-none text-sm leading-relaxed", className)}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
    );
}