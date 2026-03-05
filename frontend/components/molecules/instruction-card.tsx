import Link from "next/link";
import { ReactNode } from "react";

type InstructionCardProps = {
    title?: string;
    backHref?: string;
    backLabel?: string;
    description?: string;
    children: ReactNode;
};

export function InstructionCard({
    title,
    backHref,
    backLabel = "Go back",
    description,
    children,
}: InstructionCardProps) {
    const showHeader = Boolean(title || backHref || description);

    return (
        <div className="min-h-screen px-5 py-8 flex items-center justify-center">
        <div className="w-full max-w-[560px] flex flex-col gap-5 rounded-xl border border-[var(--border)] p-5">
            {showHeader ? (
            <header className="flex flex-col gap-2">
                {backHref ? (
                <Link href={backHref} className="text-sm text-gray-500 mb-2">
                    {backLabel}
                </Link>
                ) : null}
                {title ? <h1 className="text-2xl font-bold">{title}</h1> : null}
                {description ? <p className="text-[var(--text-muted)]">{description}</p> : null}
            </header>
            ) : null}

            {children}
        </div>
        </div>
    );
}