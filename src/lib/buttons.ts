import configuredButtons from "../config/buttons.json";

export type Button = {
    src: string;
    href: string | null;
    iframe: boolean;
    alt?: string;
};

type ConfiguredButton = {
    file?: string;
    src?: string;
    href: string | null;
    iframe?: boolean;
    alt?: string;
};

/**
 * Preserves configured button order while still exposing newly added unconfigured files.
 * The file list is captured at build time because Workers cannot read the asset directory.
 */
export function loadButtons(): Button[] {
    const available = new Set(__BUTTON_FILES__);
    const configured = (configuredButtons as ConfiguredButton[]).flatMap((button) => {
        if (button.src) {
            return [
                {
                    src: button.src,
                    href: button.href,
                    iframe: button.iframe ?? false,
                    alt: button.alt
                }
            ];
        }

        if (button.file && available.delete(button.file)) {
            return [
                {
                    src: `/88x31/${encodeURIComponent(button.file)}`,
                    href: button.href,
                    iframe: button.iframe ?? false
                }
            ];
        }

        return [];
    });
    const remaining = [...available].map((file) => ({
        src: `/88x31/${encodeURIComponent(file)}`,
        href: null,
        iframe: false
    }));

    return [...configured, ...remaining];
}
